import type { Diagnostic } from '@scenom/ir';
import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import {
  buildSceneFlowGraph,
  filterDiagnosticsForViewer,
  resolveDiagnosticLocation,
} from './navigation.js';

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
        title: '時計塔の中庭と作業場',
        phaseLabel: '導入・探索',
        trigger: 'optional',
        isInitial: true,
        checkCount: 1,
        actionCount: 2,
      },
      {
        sceneId: 'scene_belfry',
        title: '上層鐘楼',
        phaseLabel: '終盤・クライマックス',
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

  it('hides GM-only scenes, hidden edges, and check/action counts for non-GM viewers', () => {
    const plGraph = buildSceneFlowGraph(minimalOpenInvestigation, { role: 'player' });

    expect(plGraph.nodes).toEqual([
      {
        sceneId: 'scene_courtyard',
        title: '時計塔の中庭と作業場',
        phaseLabel: '導入・探索',
        trigger: 'optional',
        isInitial: true,
        checkCount: 0,
        actionCount: 0,
      },
    ]);
    expect(plGraph.edges).toEqual([]);
  });

  it('isolates HO-exclusive scenes between PL, HO1, and HO2 viewpoints', () => {
    const scenario = structuredClone(handoutSecretsInvestigation);
    scenario.investigation.scenes[0]?.nextSceneIds.push('scene_ho1_secret');
    scenario.investigation.scenes.push({
      id: 'scene_ho1_secret',
      title: '監査人だけの密室',
      trigger: 'optional',
      actions: [],
      checks: [],
      blocks: [
        {
          blockId: 'blk_ho1_only',
          kind: 'secret_handout',
          visibility: { scope: 'handouts', handoutIds: ['ho_1'] },
          markdown: 'HO1 だけが読む密室メモ。',
          referencedFactIds: [],
          referencedCheckIntentIds: [],
          referencedItemIds: [],
          referencedDecisionGateIds: [],
        },
      ],
      nextSceneIds: [],
    });

    const plGraph = buildSceneFlowGraph(scenario, { role: 'player' });
    expect(plGraph.nodes.map((node) => node.sceneId)).toEqual(['scene_reading_room']);
    expect(plGraph.edges).toEqual([]);

    const ho2Graph = buildSceneFlowGraph(scenario, { role: 'player', handoutId: 'ho_2' });
    expect(ho2Graph.nodes.map((node) => node.sceneId)).toEqual(['scene_reading_room']);
    expect(ho2Graph.edges).toEqual([]);

    const ho1Graph = buildSceneFlowGraph(scenario, { role: 'player', handoutId: 'ho_1' });
    expect(ho1Graph.nodes.map((node) => node.sceneId)).toEqual([
      'scene_reading_room',
      'scene_ho1_secret',
    ]);
    expect(ho1Graph.edges).toEqual([
      {
        fromSceneId: 'scene_reading_room',
        toSceneId: 'scene_ho1_secret',
        trigger: 'optional',
      },
    ]);
  });
});

describe('filterDiagnosticsForViewer', () => {
  const sampleDiagnostics: Diagnostic[] = [
    {
      id: 'd_1',
      code: 'unbound_check_intent',
      category: 'binding',
      severity: 'warning',
      message: '判定「焦げた余白メモに書かれた監査用略号を読み解く」が未割当です。',
      target: {
        kind: 'check',
        sceneId: 'scene_reading_room',
        checkIntentId: 'chk_read_margin_note',
      },
    },
    {
      id: 'd_2',
      code: 'single_check_failure_locks_ending',
      category: 'reachability',
      severity: 'warning',
      message: 'エンディング「監査人の極秘追伸」が到達不能になります。',
      target: { kind: 'ending', endingId: 'end_ho1_quiet_report' },
    },
  ];

  it('returns all diagnostics for GM and hides all diagnostics for PL and HO viewers', () => {
    expect(filterDiagnosticsForViewer(sampleDiagnostics, { role: 'gm' })).toEqual(
      sampleDiagnostics,
    );
    expect(filterDiagnosticsForViewer(sampleDiagnostics, { role: 'player' })).toEqual([]);
    expect(
      filterDiagnosticsForViewer(sampleDiagnostics, { role: 'player', handoutId: 'ho_1' }),
    ).toEqual([]);
    expect(
      filterDiagnosticsForViewer(sampleDiagnostics, { role: 'player', handoutId: 'ho_2' }),
    ).toEqual([]);
  });
});
