import type { DiagnosticTarget, ScenarioIR } from '@scenom/ir';

export type WorkspaceTab = 'handbook' | 'reference' | 'flow' | 'designDoc';

export interface DiagnosticLocation {
  readonly tab: WorkspaceTab;
  readonly sceneId?: string;
  readonly blockId?: string;
  readonly checkIntentId?: string;
  readonly npcId?: string;
  readonly handoutId?: string;
  readonly endingId?: string;
}

export function resolveDiagnosticLocation(
  scenario: ScenarioIR,
  target: DiagnosticTarget,
): DiagnosticLocation {
  switch (target.kind) {
    case 'block':
      return {
        tab: 'handbook',
        sceneId: target.sceneId,
        blockId: target.blockId,
      };
    case 'check': {
      const scene = scenario.investigation.scenes.find((item) => item.id === target.sceneId);
      const matchingBlock = scene?.blocks.find((block) =>
        block.referencedCheckIntentIds.includes(target.checkIntentId),
      );
      return matchingBlock
        ? {
            tab: 'handbook',
            sceneId: target.sceneId,
            blockId: matchingBlock.blockId,
            checkIntentId: target.checkIntentId,
          }
        : {
            tab: 'handbook',
            sceneId: target.sceneId,
            checkIntentId: target.checkIntentId,
          };
    }
    case 'scene':
      return {
        tab: 'handbook',
        sceneId: target.sceneId,
      };
    case 'npc':
      return {
        tab: 'reference',
        npcId: target.npcId,
      };
    case 'handout':
      return {
        tab: 'reference',
        handoutId: target.handoutId,
      };
    case 'ending':
      return {
        tab: 'flow',
        endingId: target.endingId,
      };
    case 'scenario':
    case 'fact':
    case 'flag':
    case 'item':
      return {
        tab: 'handbook',
      };
  }
}

export interface SceneFlowNode {
  readonly sceneId: string;
  readonly title: string;
  readonly phaseLabel?: string;
  readonly trigger: 'optional' | 'forced';
  readonly isInitial: boolean;
  readonly checkCount: number;
  readonly actionCount: number;
}

export interface SceneFlowEdge {
  readonly fromSceneId: string;
  readonly toSceneId: string;
  readonly trigger: 'optional' | 'forced';
}

export interface SceneFlowGraph {
  readonly nodes: SceneFlowNode[];
  readonly edges: SceneFlowEdge[];
}

export function buildSceneFlowGraph(scenario: ScenarioIR): SceneFlowGraph {
  const initialSet = new Set(scenario.investigation.initialSceneIds);
  const sceneById = new Map(scenario.investigation.scenes.map((scene) => [scene.id, scene]));

  const nodes: SceneFlowNode[] = scenario.investigation.scenes.map((scene) =>
    scene.phaseLabel !== undefined
      ? {
          sceneId: scene.id,
          title: scene.title,
          phaseLabel: scene.phaseLabel,
          trigger: scene.trigger,
          isInitial: initialSet.has(scene.id),
          checkCount: scene.checks.length,
          actionCount: scene.actions.length,
        }
      : {
          sceneId: scene.id,
          title: scene.title,
          trigger: scene.trigger,
          isInitial: initialSet.has(scene.id),
          checkCount: scene.checks.length,
          actionCount: scene.actions.length,
        },
  );

  const edges: SceneFlowEdge[] = [];
  for (const scene of scenario.investigation.scenes) {
    for (const nextId of scene.nextSceneIds) {
      const target = sceneById.get(nextId);
      if (!target) {
        continue;
      }
      edges.push({
        fromSceneId: scene.id,
        toSceneId: target.id,
        trigger: target.trigger,
      });
    }
  }

  return { nodes, edges };
}
