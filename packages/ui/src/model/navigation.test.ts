import { minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import { buildSceneFlowGraph, resolveDiagnosticLocation } from './navigation.js';

describe('resolveDiagnosticLocation', () => {
  it('resolves scene, block, check, npc, and ending targets accurately', () => {
    expect(
      resolveDiagnosticLocation(minimalOpenInvestigation, {
        kind: 'block',
        sceneId: 'scene_courtyard',
        blockId: 'blk_courtyard_intro',
      }),
    ).toEqual({
      tab: 'handbook',
      sceneId: 'scene_courtyard',
      blockId: 'blk_courtyard_intro',
    });

    expect(
      resolveDiagnosticLocation(minimalOpenInvestigation, {
        kind: 'check',
        sceneId: 'scene_belfry',
        checkIntentId: 'chk_force_wedge',
      }),
    ).toEqual({
      tab: 'handbook',
      sceneId: 'scene_belfry',
      blockId: 'blk_belfry_gm',
      checkIntentId: 'chk_force_wedge',
    });

    expect(
      resolveDiagnosticLocation(minimalOpenInvestigation, {
        kind: 'scene',
        sceneId: 'scene_courtyard',
      }),
    ).toEqual({
      tab: 'handbook',
      sceneId: 'scene_courtyard',
    });

    expect(
      resolveDiagnosticLocation(minimalOpenInvestigation, {
        kind: 'npc',
        npcId: 'npc_caretaker',
      }),
    ).toEqual({
      tab: 'reference',
      npcId: 'npc_caretaker',
    });

    expect(
      resolveDiagnosticLocation(minimalOpenInvestigation, {
        kind: 'ending',
        endingId: 'end_dawn_chime',
      }),
    ).toEqual({
      tab: 'flow',
      endingId: 'end_dawn_chime',
    });

    expect(
      resolveDiagnosticLocation(minimalOpenInvestigation, {
        kind: 'scenario',
      }),
    ).toEqual({
      tab: 'handbook',
    });
  });
});

describe('buildSceneFlowGraph', () => {
  it('marks initial scenes, forced triggers, and directed scene edges', () => {
    const graph = buildSceneFlowGraph(minimalOpenInvestigation);

    expect(graph.nodes).toEqual([
      {
        sceneId: 'scene_courtyard',
        title: 'Clocktower Courtyard',
        phaseLabel: 'Phase 1: Arrival',
        trigger: 'optional',
        isInitial: true,
        checkCount: 1,
        actionCount: 2,
      },
      {
        sceneId: 'scene_belfry',
        title: 'Upper Belfry',
        phaseLabel: 'Phase 2: Climax',
        trigger: 'forced',
        isInitial: false,
        checkCount: 1,
        actionCount: 0,
      },
    ]);

    expect(graph.edges).toEqual([
      {
        fromSceneId: 'scene_courtyard',
        toSceneId: 'scene_belfry',
        trigger: 'forced',
      },
    ]);
  });
});
