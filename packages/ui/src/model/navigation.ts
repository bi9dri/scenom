import {
  canView,
  type Diagnostic,
  type DiagnosticTarget,
  type ScenarioIR,
  type Viewer,
} from '@scenom/ir';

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

export function buildSceneFlowGraph(
  scenario: ScenarioIR,
  viewer: Viewer = { role: 'gm' },
): SceneFlowGraph {
  const isGm = viewer.role === 'gm';
  const initialSet = new Set(scenario.investigation.initialSceneIds);
  const visibleScenes = isGm
    ? scenario.investigation.scenes
    : scenario.investigation.scenes.filter((scene) =>
        scene.blocks.some((block) => canView(block.visibility, viewer)),
      );
  const sceneById = new Map(visibleScenes.map((scene) => [scene.id, scene]));

  const nodes: SceneFlowNode[] = visibleScenes.map((scene) => ({
    sceneId: scene.id,
    title: scene.title,
    ...(scene.phaseLabel !== undefined ? { phaseLabel: scene.phaseLabel } : {}),
    trigger: scene.trigger,
    isInitial: initialSet.has(scene.id),
    checkCount: isGm ? scene.checks.length : 0,
    actionCount: isGm ? scene.actions.length : 0,
  }));

  const edges: SceneFlowEdge[] = [];
  for (const scene of visibleScenes) {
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

export function filterDiagnosticsForViewer(
  diagnostics: readonly Diagnostic[],
  viewer: Viewer,
): readonly Diagnostic[] {
  return viewer.role === 'gm' ? diagnostics : [];
}
