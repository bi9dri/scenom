import {
  applyEffect,
  createInitialWorldState,
  evaluateCondition,
  type Diagnostic,
  type Scene,
  type ScenarioIR,
  type WorldState,
} from '@scenom/ir';

interface ExplorationState {
  readonly world: WorldState;
  readonly currentSceneId: string;
  readonly attemptedChecks: ReadonlySet<string>;
  readonly firedForcedScenes: ReadonlySet<string>;
}

interface BfsOptions {
  readonly maxStates: number;
  readonly failAllChecks: boolean;
  readonly forcedFailCheckId?: string;
}

interface BfsOutcome {
  readonly reachableSceneIds: ReadonlySet<string>;
  readonly reachableEndingIds: ReadonlySet<string>;
  readonly statesAtScene: ReadonlyMap<string, WorldState[]>;
  readonly truncated: boolean;
}

export interface ReachabilityResult {
  readonly reachableSceneIds: ReadonlySet<string>;
  readonly reachableEndingIds: ReadonlySet<string>;
  readonly statesAtScene: ReadonlyMap<string, WorldState[]>;
  readonly truncated: boolean;
  readonly diagnostics: Diagnostic[];
}

function serializeSet(set: ReadonlySet<string>): string {
  return Array.from(set).toSorted().join(',');
}

function serializeState(state: ExplorationState): string {
  const npcPart = Array.from(state.world.npcStatuses.entries())
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([id, status]) => `${id}:${status}`)
    .join(',');

  return [
    state.currentSceneId,
    serializeSet(state.world.facts),
    serializeSet(state.world.flags),
    serializeSet(state.world.items),
    serializeSet(state.world.visitedScenes),
    npcPart,
    serializeSet(state.attemptedChecks),
    serializeSet(state.firedForcedScenes),
  ].join('|');
}

function enterScene(world: WorldState, scene: Scene): WorldState {
  const visitedScenes = new Set(world.visitedScenes);
  visitedScenes.add(scene.id);
  const withVisit: WorldState = {
    ...world,
    visitedScenes,
  };
  return scene.onEnter ? applyEffect(scene.onEnter, withVisit) : withVisit;
}

function pendingForcedScenes(
  scenes: readonly Scene[],
  world: WorldState,
  firedForcedScenes: ReadonlySet<string>,
): Scene[] {
  return scenes.filter(
    (scene) =>
      scene.trigger === 'forced' &&
      !firedForcedScenes.has(scene.id) &&
      (scene.entryRequires === undefined || evaluateCondition(scene.entryRequires, world)),
  );
}

function exploreStateSpace(scenario: ScenarioIR, options: BfsOptions): BfsOutcome {
  const scenes = scenario.investigation.scenes;
  const sceneById = new Map(scenes.map((scene) => [scene.id, scene]));
  const initialWorld = createInitialWorldState(scenario);

  const queue: ExplorationState[] = [];
  const seen = new Set<string>();
  const reachableSceneIds = new Set<string>();
  const reachableEndingIds = new Set<string>();
  const statesAtScene = new Map<string, WorldState[]>();

  const enqueue = (next: ExplorationState): void => {
    const key = serializeState(next);
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    queue.push(next);
  };

  for (const initialSceneId of scenario.investigation.initialSceneIds) {
    const scene = sceneById.get(initialSceneId);
    if (!scene) {
      continue;
    }
    if (scene.entryRequires && !evaluateCondition(scene.entryRequires, initialWorld)) {
      continue;
    }
    const worldAfterEnter = enterScene(initialWorld, scene);
    const fired = new Set<string>();
    if (scene.trigger === 'forced') {
      fired.add(scene.id);
    }
    enqueue({
      world: worldAfterEnter,
      currentSceneId: scene.id,
      attemptedChecks: new Set<string>(),
      firedForcedScenes: fired,
    });
  }

  let processed = 0;
  let truncated = false;

  while (queue.length > 0) {
    if (processed >= options.maxStates) {
      truncated = true;
      break;
    }
    const current = queue.shift();
    if (!current) {
      break;
    }
    processed += 1;

    reachableSceneIds.add(current.currentSceneId);
    const recorded = statesAtScene.get(current.currentSceneId);
    if (recorded) {
      recorded.push(current.world);
    } else {
      statesAtScene.set(current.currentSceneId, [current.world]);
    }

    const pendingForced = pendingForcedScenes(scenes, current.world, current.firedForcedScenes);
    if (pendingForced.length > 0) {
      for (const forcedScene of pendingForced) {
        const nextFired = new Set(current.firedForcedScenes);
        nextFired.add(forcedScene.id);
        enqueue({
          world: enterScene(current.world, forcedScene),
          currentSceneId: forcedScene.id,
          attemptedChecks: current.attemptedChecks,
          firedForcedScenes: nextFired,
        });
      }
      continue;
    }

    for (const ending of scenario.investigation.endings) {
      if (evaluateCondition(ending.requires, current.world)) {
        reachableEndingIds.add(ending.id);
      }
    }

    const currentScene = sceneById.get(current.currentSceneId);
    if (!currentScene) {
      continue;
    }

    for (const action of currentScene.actions) {
      if (action.requires && !evaluateCondition(action.requires, current.world)) {
        continue;
      }
      enqueue({
        ...current,
        world: applyEffect(action.effect, current.world),
      });
    }

    for (const check of currentScene.checks) {
      if (current.attemptedChecks.has(check.id)) {
        continue;
      }
      if (check.requires && !evaluateCondition(check.requires, current.world)) {
        continue;
      }

      const nextAttempted = new Set(current.attemptedChecks);
      nextAttempted.add(check.id);

      const allowSuccess = !options.failAllChecks && options.forcedFailCheckId !== check.id;
      if (allowSuccess) {
        enqueue({
          ...current,
          world: applyEffect(check.onSuccess, current.world),
          attemptedChecks: nextAttempted,
        });
      }

      const worldOnFailure =
        check.onFailure.kind === 'effect'
          ? applyEffect(check.onFailure.effect, current.world)
          : current.world;
      enqueue({
        ...current,
        world: worldOnFailure,
        attemptedChecks: nextAttempted,
      });
    }

    if (currentScene.encounterModules) {
      for (const encounter of currentScene.encounterModules) {
        for (const gimmick of encounter.gimmicks) {
          if (evaluateCondition(gimmick.triggerRequires, current.world)) {
            enqueue({
              ...current,
              world: applyEffect(gimmick.effect, current.world),
            });
          }
        }
        for (const resolution of encounter.resolutionOutcomes) {
          if (resolution.requires && !evaluateCondition(resolution.requires, current.world)) {
            continue;
          }
          enqueue({
            ...current,
            world: applyEffect(resolution.effect, current.world),
          });
        }
      }
    }

    for (const nextSceneId of currentScene.nextSceneIds) {
      const nextScene = sceneById.get(nextSceneId);
      if (!nextScene || nextScene.trigger !== 'optional') {
        continue;
      }
      if (nextScene.entryRequires && !evaluateCondition(nextScene.entryRequires, current.world)) {
        continue;
      }
      enqueue({
        ...current,
        world: enterScene(current.world, nextScene),
        currentSceneId: nextScene.id,
      });
    }
  }

  return {
    reachableSceneIds,
    reachableEndingIds,
    statesAtScene,
    truncated,
  };
}

export function analyzeReachability(scenario: ScenarioIR, maxStates = 4096): ReachabilityResult {
  const diagnostics: Diagnostic[] = [];

  const fullRun = exploreStateSpace(scenario, {
    maxStates,
    failAllChecks: false,
  });

  if (fullRun.truncated) {
    diagnostics.push({
      id: 'reach_state_space_truncated',
      code: 'state_space_truncated',
      category: 'reachability',
      severity: 'warning',
      message: `状態空間の探索が上限（${maxStates} 状態）に達したため、到達性解析を打ち切りました。`,
      fixHint:
        'maxStates を増やすか、独立したフラグ・判定の組み合わせをフェーズ単位で整理してください。',
      target: { kind: 'scenario' },
    });

    return {
      reachableSceneIds: fullRun.reachableSceneIds,
      reachableEndingIds: fullRun.reachableEndingIds,
      statesAtScene: fullRun.statesAtScene,
      truncated: true,
      diagnostics,
    };
  }

  for (const scene of scenario.investigation.scenes) {
    if (!fullRun.reachableSceneIds.has(scene.id)) {
      diagnostics.push({
        id: `reach_scene_${scene.id}`,
        code: 'unreachable_scene',
        category: 'reachability',
        severity: 'error',
        message: `シーン「${scene.title}」(${scene.id}) へ到達する経路が存在しません。`,
        fixHint: `前段シーンの nextSceneIds へ ${scene.id} を追加するか、entryRequires の前提条件を満たすアクション/効果を追加してください。`,
        target: { kind: 'scene', sceneId: scene.id },
      });
    }
  }

  for (const ending of scenario.investigation.endings) {
    if (!fullRun.reachableEndingIds.has(ending.id)) {
      diagnostics.push({
        id: `reach_ending_${ending.id}`,
        code: 'unreachable_ending',
        category: 'reachability',
        severity: 'error',
        message: `エンディング「${ending.title}」(${ending.id}) の達成条件を満たす経路が存在しません。`,
        fixHint: `${ending.id} の requires 条件で参照する Fact / Flag / Item を付与するアクションまたは判定を追加してください。`,
        target: { kind: 'ending', endingId: ending.id },
      });
    }
  }

  const allFailRun = exploreStateSpace(scenario, {
    maxStates,
    failAllChecks: true,
  });

  if (
    !allFailRun.truncated &&
    fullRun.reachableEndingIds.size > 0 &&
    allFailRun.reachableEndingIds.size === 0
  ) {
    diagnostics.push({
      id: 'reach_all_fail_deadlock',
      code: 'deadlock_on_all_checks_failed',
      category: 'reachability',
      severity: 'warning',
      message: '全判定に失敗した場合、いずれのエンディングにも到達できなくなります。',
      fixHint:
        '意図的な詰み・途中終了でなければ、判定なしの救済アプローチや失敗時エンディングを追加してください。',
      target: { kind: 'scenario' },
    });
  }

  for (const scene of scenario.investigation.scenes) {
    for (const check of scene.checks) {
      const spofRun = exploreStateSpace(scenario, {
        maxStates,
        failAllChecks: false,
        forcedFailCheckId: check.id,
      });
      if (spofRun.truncated) {
        continue;
      }

      const lockedEndings = Array.from(fullRun.reachableEndingIds).filter(
        (endingId) => !spofRun.reachableEndingIds.has(endingId),
      );
      if (lockedEndings.length > 0) {
        diagnostics.push({
          id: `reach_spof_ending_${check.id}`,
          code: 'single_check_failure_locks_ending',
          category: 'reachability',
          severity: 'warning',
          message: `判定 ${check.id} の失敗だけでエンディング [${lockedEndings.join(', ')}] が到達不能になります。`,
          fixHint: `単一障害点を避ける場合は ${check.id} に代替ルート・代償付き失敗（onFailure.kind = "effect"）または別アプローチを追加してください。`,
          target: { kind: 'check', sceneId: scene.id, checkIntentId: check.id },
        });
      }

      const lockedScenes = Array.from(fullRun.reachableSceneIds).filter(
        (sceneId) => !spofRun.reachableSceneIds.has(sceneId),
      );
      if (lockedScenes.length > 0) {
        diagnostics.push({
          id: `reach_spof_scene_${check.id}`,
          code: 'single_check_failure_locks_scene',
          category: 'reachability',
          severity: 'warning',
          message: `判定 ${check.id} の失敗だけでシーン [${lockedScenes.join(', ')}] が到達不能になります。`,
          fixHint: `シーン [${lockedScenes.join(', ')}] へ入るための代替手がかりや別アプローチを用意するか、意図的分岐なら承認理由を記録してください。`,
          target: { kind: 'check', sceneId: scene.id, checkIntentId: check.id },
        });
      }
    }
  }

  return {
    reachableSceneIds: fullRun.reachableSceneIds,
    reachableEndingIds: fullRun.reachableEndingIds,
    statesAtScene: fullRun.statesAtScene,
    truncated: false,
    diagnostics,
  };
}
