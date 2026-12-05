import type { ScenarioIR } from '@scenom/ir';
import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import { checkSpotlightBalance } from './spotlight.js';

function cloneScenario(scenario: ScenarioIR): ScenarioIR {
  return JSON.parse(JSON.stringify(scenario)) as ScenarioIR;
}

describe('checkSpotlightBalance', () => {
  it('reports no warnings and accurate opportunity counts on balanced golden fixtures', () => {
    expect(checkSpotlightBalance(minimalOpenInvestigation).diagnostics).toEqual([]);

    const hoResult = checkSpotlightBalance(handoutSecretsInvestigation);
    expect(hoResult.diagnostics).toEqual([]);
    expect(hoResult.handoutMetrics).toEqual([
      { handoutId: 'ho_1', initialAssetCount: 2, activeOpportunityCount: 2 },
      { handoutId: 'ho_2', initialAssetCount: 2, activeOpportunityCount: 1 },
    ]);
  });

  it('warns when a handout has zero active spotlight opportunities', () => {
    const scenario = cloneScenario(handoutSecretsInvestigation);
    scenario.investigation.handouts.push({
      id: 'ho_3',
      title: 'HO3: Left Out',
      publicSummary: 'Tagging along.',
      secretMarkdown: 'No hooks.',
      initialFacts: [],
      initialFlags: [],
      initialItems: [],
    });

    const result = checkSpotlightBalance(scenario);
    const zeroDiag = result.diagnostics.find((d) => d.code === 'handout_zero_spotlight');

    expect(zeroDiag?.severity).toBe('warning');
    expect(zeroDiag?.target).toEqual({ kind: 'handout', handoutId: 'ho_3' });
  });

  it('warns when spotlight opportunities are severely imbalanced across handouts', () => {
    const scenario = cloneScenario(handoutSecretsInvestigation);
    const room = scenario.investigation.scenes[0];
    if (!room) {
      throw new Error('expected scene');
    }
    room.actions.push(
      {
        id: 'act_ho1_extra_1',
        label: 'HO1 extra 1',
        spotlightHandoutIds: ['ho_1'],
        effect: {},
      },
      {
        id: 'act_ho1_extra_2',
        label: 'HO1 extra 2',
        spotlightHandoutIds: ['ho_1'],
        effect: {},
      },
    );

    const result = checkSpotlightBalance(scenario);
    const imbalance = result.diagnostics.find((d) => d.code === 'handout_spotlight_imbalance');

    expect(imbalance?.severity).toBe('warning');
  });

  it('warns when a single intentDomain dominates checks in a scenario', () => {
    const scenario = cloneScenario(minimalOpenInvestigation);
    const courtyard = scenario.investigation.scenes[0];
    if (!courtyard) {
      throw new Error('expected courtyard');
    }
    courtyard.checks.push(
      {
        id: 'chk_visual_2',
        intentDomain: 'perception.visual',
        purpose: 'Look at ceiling beam',
        difficultyBand: 'standard',
        spotlightHandoutIds: [],
        onSuccess: {},
        onFailure: { kind: 'no_progress' },
      },
      {
        id: 'chk_visual_3',
        intentDomain: 'perception.visual',
        purpose: 'Look at floor tiles',
        difficultyBand: 'standard',
        spotlightHandoutIds: [],
        onSuccess: {},
        onFailure: { kind: 'no_progress' },
      },
    );

    const result = checkSpotlightBalance(scenario);
    const concentration = result.diagnostics.find((d) => d.code === 'intent_domain_concentration');

    expect(concentration?.severity).toBe('warning');
  });
});
