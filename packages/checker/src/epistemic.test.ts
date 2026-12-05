import type { ScenarioIR } from '@scenom/ir';
import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import { checkEpistemicConsistency } from './epistemic.js';
import { analyzeReachability } from './reachability.js';

function cloneScenario(scenario: ScenarioIR): ScenarioIR {
  return JSON.parse(JSON.stringify(scenario)) as ScenarioIR;
}

describe('checkEpistemicConsistency', () => {
  it('accepts consistent dialogue including a lying NPC speaking its coverFactId', () => {
    const openReach = analyzeReachability(minimalOpenInvestigation);
    expect(checkEpistemicConsistency(minimalOpenInvestigation, openReach)).toEqual([]);

    const hoReach = analyzeReachability(handoutSecretsInvestigation);
    expect(checkEpistemicConsistency(handoutSecretsInvestigation, hoReach)).toEqual([]);
  });

  it('reports speaker_unavailable as error when an unavailable NPC speaks', () => {
    const scenario = cloneScenario(handoutSecretsInvestigation);
    const room = scenario.investigation.scenes[0];
    if (!room) {
      throw new Error('expected scene');
    }
    room.nextSceneIds.push('scene_epilogue');
    scenario.investigation.scenes.push({
      id: 'scene_epilogue',
      title: 'After Departure',
      trigger: 'optional',
      entryRequires: { kind: 'hasFlag', flagId: 'flag_archivist_confronted' },
      actions: [],
      checks: [],
      blocks: [
        {
          blockId: 'blk_ghost_archivist',
          kind: 'dialogue',
          visibility: { scope: 'public' },
          speakerNpcId: 'npc_archivist',
          markdown: '"I am still talking even though I already departed."',
          referencedFactIds: ['fact_decoy_alibi'],
          referencedCheckIntentIds: [],
          referencedItemIds: [],
          referencedDecisionGateIds: [],
        },
      ],
      nextSceneIds: [],
    });

    const reach = analyzeReachability(scenario);
    const diagnostics = checkEpistemicConsistency(scenario, reach);
    const unavailable = diagnostics.find((d) => d.code === 'speaker_unavailable');

    expect(unavailable?.severity).toBe('error');
    expect(unavailable?.target).toEqual({
      kind: 'block',
      sceneId: 'scene_epilogue',
      blockId: 'blk_ghost_archivist',
    });
  });

  it('reports unaware, believes_false, withheld, and lying truth leaks as warnings', () => {
    const scenario = cloneScenario(minimalOpenInvestigation);
    const caretaker = scenario.investigation.npcs[0];
    const courtyard = scenario.investigation.scenes[0];
    if (!caretaker || !courtyard) {
      throw new Error('expected caretaker and courtyard');
    }
    caretaker.knowledge.push(
      {
        factId: 'fact_false_belief',
        knowledge: 'believes_false',
        disclosure: 'open',
      },
      {
        factId: 'fact_withheld',
        knowledge: 'knows_truth',
        disclosure: 'withholds',
        revealRequires: { kind: 'hasFlag', flagId: 'flag_never_met' },
      },
      {
        factId: 'fact_lied_secret',
        knowledge: 'knows_truth',
        disclosure: 'lies',
        coverFactId: 'fact_dusty_receipt',
        revealRequires: { kind: 'hasFlag', flagId: 'flag_never_met' },
      },
    );
    courtyard.blocks.push({
      blockId: 'blk_all_leaks',
      kind: 'dialogue',
      visibility: { scope: 'public' },
      speakerNpcId: 'npc_caretaker',
      markdown: '"Leaking everything at once."',
      referencedFactIds: [
        'fact_resonance_weakness',
        'fact_false_belief',
        'fact_withheld',
        'fact_lied_secret',
      ],
      referencedCheckIntentIds: [],
      referencedItemIds: [],
      referencedDecisionGateIds: [],
    });

    const reach = analyzeReachability(scenario);
    const diagnostics = checkEpistemicConsistency(scenario, reach);
    const codes = diagnostics.map((d) => d.code);

    expect(codes).toContain('unaware_fact_spoken');
    expect(codes).toContain('believes_false_speaks_truth');
    expect(codes).toContain('withheld_fact_leaked');
    expect(codes).toContain('lying_truth_leaked');
    expect(diagnostics.every((d) => d.severity === 'warning')).toBe(true);
  });

  it('requires revealRequires to hold in a state where the speaker is still active', () => {
    const departedAtReveal = cloneScenario(handoutSecretsInvestigation);
    const departedRoom = departedAtReveal.investigation.scenes[0];
    if (!departedRoom) {
      throw new Error('expected scene');
    }
    departedRoom.blocks.push({
      blockId: 'blk_archivist_confession',
      kind: 'dialogue',
      visibility: { scope: 'public' },
      speakerNpcId: 'npc_archivist',
      markdown: '"Fine, I hid the ledger inside the chimney."',
      referencedFactIds: ['fact_stolen_ledger'],
      referencedCheckIntentIds: [],
      referencedItemIds: [],
      referencedDecisionGateIds: [],
    });

    const departedDiagnostics = checkEpistemicConsistency(
      departedAtReveal,
      analyzeReachability(departedAtReveal),
    );
    expect(departedDiagnostics.find((d) => d.code === 'lying_truth_leaked')?.severity).toBe(
      'warning',
    );

    const activeAtReveal = cloneScenario(departedAtReveal);
    const activeRoom = activeAtReveal.investigation.scenes[0];
    if (!activeRoom) {
      throw new Error('expected scene');
    }
    activeRoom.actions.push({
      id: 'act_confront_without_departure',
      label: 'Corner archivist before departure',
      requires: { kind: 'hasFact', factId: 'fact_ho2_missing_key' },
      spotlightHandoutIds: [],
      effect: {
        setFlags: ['flag_archivist_confronted'],
      },
    });

    const activeDiagnostics = checkEpistemicConsistency(
      activeAtReveal,
      analyzeReachability(activeAtReveal),
    );
    expect(activeDiagnostics.find((d) => d.code === 'lying_truth_leaked')).toBeUndefined();
  });

  it('falls back to initialStatus on unreachable scenes and ignores non-dialogue blocks', () => {
    const scenario = cloneScenario(minimalOpenInvestigation);
    scenario.investigation.npcs.push({
      id: 'npc_missing_scribe',
      name: 'Missing Scribe',
      roleplayGuide: 'Already departed before the scenario starts.',
      initialStatus: 'unavailable',
      tags: [],
      knowledge: [],
      relations: [],
    });
    scenario.investigation.scenes.push({
      id: 'scene_unreachable_crypt',
      title: 'Unreachable Crypt',
      trigger: 'optional',
      entryRequires: { kind: 'hasFlag', flagId: 'flag_impossible' },
      actions: [],
      checks: [],
      blocks: [
        {
          blockId: 'blk_unavailable_in_unreachable',
          kind: 'dialogue',
          visibility: { scope: 'public' },
          speakerNpcId: 'npc_missing_scribe',
          markdown: '"A line from an initially unavailable NPC."',
          referencedFactIds: [],
          referencedCheckIntentIds: [],
          referencedItemIds: [],
          referencedDecisionGateIds: [],
        },
        {
          blockId: 'blk_gm_note_about_unavailable',
          kind: 'gm_note',
          visibility: { scope: 'gm_only' },
          speakerNpcId: 'npc_missing_scribe',
          markdown: 'GM note mentioning the unavailable scribe.',
          referencedFactIds: [],
          referencedCheckIntentIds: [],
          referencedItemIds: [],
          referencedDecisionGateIds: [],
        },
      ],
      nextSceneIds: [],
    });

    const reach = analyzeReachability(scenario);
    const diagnostics = checkEpistemicConsistency(scenario, reach);

    expect(diagnostics.map((d) => d.target)).toEqual([
      {
        kind: 'block',
        sceneId: 'scene_unreachable_crypt',
        blockId: 'blk_unavailable_in_unreachable',
      },
    ]);
    expect(diagnostics[0]?.code).toBe('speaker_unavailable');
    expect(diagnostics[0]?.severity).toBe('error');
  });
});
