import { describe, expect, it } from 'vite-plus/test';
import { handoutSecretsInvestigation, minimalOpenInvestigation } from '../../fixtures/index.js';
import { ScenarioIRSchema, createInitialWorldState, type ScenarioIR } from './scenario.js';

function cloneScenario(scenario: ScenarioIR): ScenarioIR {
  return JSON.parse(JSON.stringify(scenario)) as ScenarioIR;
}

describe('ScenarioIRSchema', () => {
  it('validates both open (no-handout) and handout-secret golden fixtures', () => {
    expect(ScenarioIRSchema.safeParse(minimalOpenInvestigation).success).toBe(true);
    expect(ScenarioIRSchema.safeParse(handoutSecretsInvestigation).success).toBe(true);
  });

  it('rejects lying npc knowledge without a distinct coverFactId', () => {
    const invalidMissingCover = cloneScenario(handoutSecretsInvestigation);
    const npc = invalidMissingCover.investigation.npcs[0];
    if (!npc) throw new Error('expected npc in fixture');
    npc.knowledge = [
      {
        factId: 'fact_stolen_ledger',
        knowledge: 'knows_truth',
        disclosure: 'lies',
      },
    ];
    expect(ScenarioIRSchema.safeParse(invalidMissingCover).success).toBe(false);

    const invalidSelfCover = cloneScenario(handoutSecretsInvestigation);
    const npc2 = invalidSelfCover.investigation.npcs[0];
    if (!npc2) throw new Error('expected npc in fixture');
    npc2.knowledge = [
      {
        factId: 'fact_stolen_ledger',
        knowledge: 'knows_truth',
        disclosure: 'lies',
        coverFactId: 'fact_stolen_ledger',
      },
    ];
    expect(ScenarioIRSchema.safeParse(invalidSelfCover).success).toBe(false);
  });

  it('rejects unaware npc configured with deliberate lying disclosure', () => {
    const invalid = cloneScenario(handoutSecretsInvestigation);
    const npc = invalid.investigation.npcs[0];
    if (!npc) throw new Error('expected npc in fixture');
    npc.knowledge = [
      {
        factId: 'fact_stolen_ledger',
        knowledge: 'unaware',
        disclosure: 'lies',
        coverFactId: 'fact_decoy_alibi',
      },
    ];
    expect(ScenarioIRSchema.safeParse(invalid).success).toBe(false);
  });

  it('rejects duplicate ids across entities, scenes, checks, and narrative blocks', () => {
    const duplicateFact = cloneScenario(minimalOpenInvestigation);
    const firstFact = duplicateFact.investigation.facts[0];
    if (!firstFact) throw new Error('expected fact in fixture');
    duplicateFact.investigation.facts.push({ ...firstFact });
    expect(ScenarioIRSchema.safeParse(duplicateFact).success).toBe(false);

    const duplicateFlag = cloneScenario(minimalOpenInvestigation);
    const firstFlag = duplicateFlag.investigation.flags[0];
    if (!firstFlag) throw new Error('expected flag in fixture');
    duplicateFlag.investigation.flags.push({ ...firstFlag });
    expect(ScenarioIRSchema.safeParse(duplicateFlag).success).toBe(false);

    const duplicateItem = cloneScenario(minimalOpenInvestigation);
    const firstItem = duplicateItem.investigation.items[0];
    if (!firstItem) throw new Error('expected item in fixture');
    duplicateItem.investigation.items.push({ ...firstItem });
    expect(ScenarioIRSchema.safeParse(duplicateItem).success).toBe(false);

    const duplicateHandout = cloneScenario(handoutSecretsInvestigation);
    const firstHandout = duplicateHandout.investigation.handouts[0];
    if (!firstHandout) throw new Error('expected handout in fixture');
    duplicateHandout.investigation.handouts.push({ ...firstHandout });
    expect(ScenarioIRSchema.safeParse(duplicateHandout).success).toBe(false);

    const duplicateNpc = cloneScenario(minimalOpenInvestigation);
    const firstNpc = duplicateNpc.investigation.npcs[0];
    if (!firstNpc) throw new Error('expected npc in fixture');
    duplicateNpc.investigation.npcs.push({ ...firstNpc });
    expect(ScenarioIRSchema.safeParse(duplicateNpc).success).toBe(false);

    const duplicateScene = cloneScenario(minimalOpenInvestigation);
    const firstSceneForDup = duplicateScene.investigation.scenes[0];
    if (!firstSceneForDup) throw new Error('expected scene in fixture');
    duplicateScene.investigation.scenes.push({
      ...firstSceneForDup,
      blocks: [],
      checks: [],
    });
    expect(ScenarioIRSchema.safeParse(duplicateScene).success).toBe(false);

    const duplicateEnding = cloneScenario(minimalOpenInvestigation);
    const firstEnding = duplicateEnding.investigation.endings[0];
    if (!firstEnding) throw new Error('expected ending in fixture');
    duplicateEnding.investigation.endings.push({ ...firstEnding });
    expect(ScenarioIRSchema.safeParse(duplicateEnding).success).toBe(false);

    const duplicateBlock = cloneScenario(minimalOpenInvestigation);
    const firstScene = duplicateBlock.investigation.scenes[0];
    const firstBlock = firstScene?.blocks[0];
    if (!firstScene || !firstBlock) throw new Error('expected scene and block in fixture');
    firstScene.blocks.push({ ...firstBlock });
    expect(ScenarioIRSchema.safeParse(duplicateBlock).success).toBe(false);

    const duplicateCheck = cloneScenario(minimalOpenInvestigation);
    const sceneWithCheck = duplicateCheck.investigation.scenes[0];
    const firstCheck = sceneWithCheck?.checks[0];
    if (!sceneWithCheck || !firstCheck) throw new Error('expected check in fixture');
    sceneWithCheck.checks.push({ ...firstCheck });
    expect(ScenarioIRSchema.safeParse(duplicateCheck).success).toBe(false);
  });

  it('enforces min <= max for preplay playerCountRange', () => {
    const equalRange = cloneScenario(minimalOpenInvestigation);
    equalRange.preplay.playerCountRange = { min: 2, max: 2 };
    expect(ScenarioIRSchema.safeParse(equalRange).success).toBe(true);

    const invertedRange = cloneScenario(minimalOpenInvestigation);
    invertedRange.preplay.playerCountRange = { min: 4, max: 2 };
    expect(ScenarioIRSchema.safeParse(invertedRange).success).toBe(false);
  });
});

describe('createInitialWorldState', () => {
  it('initializes npc statuses even when scenario has no handouts', () => {
    const state = createInitialWorldState(minimalOpenInvestigation);

    expect(state.facts.size).toBe(0);
    expect(state.flags.size).toBe(0);
    expect(state.items.size).toBe(0);
    expect(state.visitedScenes.size).toBe(0);
    expect(state.npcStatuses.get('npc_caretaker')).toBe('active');
  });

  it('merges initial facts, flags, and items across all handouts', () => {
    const state = createInitialWorldState(handoutSecretsInvestigation);

    expect(state.facts.has('fact_ho1_invitation')).toBe(true);
    expect(state.facts.has('fact_ho2_missing_key')).toBe(true);
    expect(state.items.has('item_brass_badge')).toBe(true);
    expect(state.flags.has('flag_ho2_suspicious')).toBe(true);
    expect(state.npcStatuses.get('npc_archivist')).toBe('active');
  });
});
