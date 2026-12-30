import type { CapabilityProfile, ProfileBinding, ScenarioIR } from '@scenom/ir';
import { minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import { checkScenario, formatAgentReport } from './index.js';

function cloneScenario(scenario: ScenarioIR): ScenarioIR {
  return JSON.parse(JSON.stringify(scenario)) as ScenarioIR;
}

const sampleProfile: CapabilityProfile = {
  id: 'prof_1',
  ownerUserId: 'u_1',
  label: 'Private Profile',
  visibility: 'private',
  capabilities: [
    {
      id: 'cap_visual',
      name: 'Visual Observation',
      description: 'Notice details',
      coversDomains: ['perception.visual'],
    },
    {
      id: 'cap_athletics',
      name: 'Athletics',
      description: 'Physical exertion',
      coversDomains: ['physical.athletics'],
    },
  ],
};

describe('checkScenario binding, unused elements, and agent report', () => {
  it('flags unbound checks as warning and missing capability references as error', () => {
    const binding: ProfileBinding = {
      scenarioId: minimalOpenInvestigation.id,
      profileId: sampleProfile.id,
      mappings: [
        {
          checkIntentId: 'chk_inspect_workshop',
          capabilityId: 'cap_deleted',
          confidence: 'manual',
        },
        { checkIntentId: 'chk_force_wedge', capabilityId: null, confidence: 'suggested' },
      ],
      npcStatNotes: {},
      itemRuleNotes: {},
    };

    const report = checkScenario(minimalOpenInvestigation, { profile: sampleProfile, binding });
    const invalid = report.diagnostics.find((d) => d.code === 'invalid_capability_mapping');
    const unbound = report.diagnostics.find((d) => d.code === 'unbound_check_intent');

    expect(invalid?.severity).toBe('error');
    expect(unbound?.severity).toBe('warning');
  });

  it('warns when 70% or more of 3+ bound checks concentrate on a single capability', () => {
    const scenario = cloneScenario(minimalOpenInvestigation);
    const courtyard = scenario.investigation.scenes[0];
    if (!courtyard) {
      throw new Error('expected courtyard scene');
    }
    courtyard.checks.push({
      id: 'chk_third_visual',
      intentDomain: 'perception.visual',
      purpose: 'Spot hairline cracks along the stone arch.',
      difficultyBand: 'routine',
      onSuccess: { grantFacts: ['fact_dusty_receipt'] },
      onFailure: { kind: 'no_progress' },
      spotlightHandoutIds: [],
    });

    const binding: ProfileBinding = {
      scenarioId: scenario.id,
      profileId: sampleProfile.id,
      mappings: [
        { checkIntentId: 'chk_inspect_workshop', capabilityId: 'cap_visual', confidence: 'manual' },
        { checkIntentId: 'chk_force_wedge', capabilityId: 'cap_visual', confidence: 'manual' },
        { checkIntentId: 'chk_third_visual', capabilityId: 'cap_visual', confidence: 'manual' },
        { checkIntentId: 'chk_nonexistent', capabilityId: 'cap_athletics', confidence: 'manual' },
      ],
      npcStatNotes: {},
      itemRuleNotes: {},
    };

    const report = checkScenario(scenario, { profile: sampleProfile, binding });
    const concentration = report.diagnostics.find((d) => d.code === 'capability_concentration');

    expect(concentration?.severity).toBe('warning');
    expect(concentration?.category).toBe('binding');
    expect(concentration?.target).toEqual({ kind: 'scenario' });
    expect(concentration?.message).toContain('100%');

    const invalidAndDuplicateBinding: ProfileBinding = {
      scenarioId: scenario.id,
      profileId: sampleProfile.id,
      mappings: [
        {
          checkIntentId: 'chk_inspect_workshop',
          capabilityId: 'cap_deleted',
          confidence: 'manual',
        },
        { checkIntentId: 'chk_force_wedge', capabilityId: 'cap_deleted', confidence: 'manual' },
        { checkIntentId: 'chk_force_wedge', capabilityId: 'cap_deleted', confidence: 'manual' },
        { checkIntentId: 'chk_third_visual', capabilityId: 'cap_deleted', confidence: 'manual' },
      ],
      npcStatNotes: {},
      itemRuleNotes: {},
    };
    const invalidReport = checkScenario(scenario, {
      profile: sampleProfile,
      binding: invalidAndDuplicateBinding,
    });
    expect(invalidReport.diagnostics.some((d) => d.code === 'capability_concentration')).toBe(
      false,
    );
    const invalidIds = invalidReport.diagnostics
      .filter((d) => d.code === 'invalid_capability_mapping')
      .map((d) => d.id);
    expect(new Set(invalidIds).size).toBe(invalidIds.length);
  });

  it('reports truly unused entities as info while respecting flavor tags and nested condition/effect references', () => {
    const scenario = cloneScenario(minimalOpenInvestigation);
    const courtyard = scenario.investigation.scenes[0];
    if (!courtyard) {
      throw new Error('expected courtyard scene');
    }

    scenario.investigation.facts.push(
      {
        id: 'fact_orphan',
        title: 'Orphan Fact',
        detail: 'Never referenced anywhere.',
        truthStatus: 'true',
        tags: ['mystery'],
      },
      {
        id: 'fact_flavor_only',
        title: 'Flavor Note',
        detail: 'Intentional flavor.',
        truthStatus: 'true',
        tags: ['flavor'],
      },
      {
        id: 'fact_used_in_not',
        title: 'Negated Fact',
        detail: 'Referenced inside a not() condition.',
        truthStatus: 'true',
        tags: [],
      },
      {
        id: 'fact_revoked_in_effect',
        title: 'Revoked Fact',
        detail: 'Referenced only via revokeFacts.',
        truthStatus: 'true',
        tags: [],
      },
    );
    scenario.investigation.flags.push(
      {
        id: 'flag_orphan',
        description: 'Unused flag.',
        tags: [],
      },
      {
        id: 'flag_flavor_only',
        description: 'Flavor flag.',
        tags: ['flavor'],
      },
      {
        id: 'flag_cleared_in_effect',
        description: 'Referenced via clearFlags.',
        tags: [],
      },
      {
        id: 'flag_in_anyof',
        description: 'Referenced via anyOf.',
        tags: [],
      },
    );
    scenario.investigation.items.push(
      {
        id: 'item_orphan',
        name: 'Unused Relic',
        description: 'Never used.',
        tags: [],
      },
      {
        id: 'item_flavor_only',
        name: 'Flavor Trinket',
        description: 'Flavor item.',
        tags: ['flavor'],
      },
      {
        id: 'item_removed_in_effect',
        name: 'Consumed Token',
        description: 'Referenced via removeItems and hasItem.',
        tags: [],
      },
    );

    courtyard.actions.push({
      id: 'act_complex_refs',
      label: 'Complex reference action',
      requires: {
        kind: 'allOf',
        conditions: [
          { kind: 'not', condition: { kind: 'hasFact', factId: 'fact_used_in_not' } },
          {
            kind: 'anyOf',
            conditions: [
              { kind: 'hasFlag', flagId: 'flag_in_anyof' },
              { kind: 'hasItem', itemId: 'item_removed_in_effect' },
            ],
          },
        ],
      },
      effect: {
        revokeFacts: ['fact_revoked_in_effect'],
        clearFlags: ['flag_cleared_in_effect'],
        removeItems: ['item_removed_in_effect'],
      },
      spotlightHandoutIds: [],
    });

    const report = checkScenario(scenario);
    const unusedCodes = report.diagnostics
      .filter((d) => d.category === 'unused')
      .map((d) => ({ code: d.code, target: d.target, severity: d.severity }));

    expect(unusedCodes).toEqual([
      { code: 'unused_fact', target: { kind: 'fact', factId: 'fact_orphan' }, severity: 'info' },
      { code: 'unused_flag', target: { kind: 'flag', flagId: 'flag_orphan' }, severity: 'info' },
      { code: 'unused_item', target: { kind: 'item', itemId: 'item_orphan' }, severity: 'info' },
    ]);
  });

  it('formats a structured JSON report for both passing and failing scenarios', () => {
    const passReport = checkScenario(minimalOpenInvestigation);
    const parsedPass = JSON.parse(formatAgentReport(passReport)) as {
      scenarioId: string;
      passed: boolean;
      counts: { error: number; warning: number; info: number };
      diagnostics: unknown[];
    };

    expect(parsedPass.scenarioId).toBe(minimalOpenInvestigation.id);
    expect(parsedPass.passed).toBe(true);
    expect(parsedPass.counts).toEqual({ error: 0, warning: 0, info: 0 });
    expect(parsedPass.diagnostics).toEqual([]);

    const invalidBinding: ProfileBinding = {
      scenarioId: minimalOpenInvestigation.id,
      profileId: sampleProfile.id,
      mappings: [
        {
          checkIntentId: 'chk_inspect_workshop',
          capabilityId: 'cap_missing',
          confidence: 'manual',
        },
      ],
      npcStatNotes: {},
      itemRuleNotes: {},
    };
    const failReport = checkScenario(minimalOpenInvestigation, {
      profile: sampleProfile,
      binding: invalidBinding,
    });
    const parsedFail = JSON.parse(formatAgentReport(failReport)) as {
      passed: boolean;
      counts: { error: number; warning: number; info: number };
      diagnostics: Array<{ code: string; fixHint?: string }>;
    };

    expect(parsedFail.passed).toBe(false);
    expect(parsedFail.counts.error).toBe(1);
    expect(parsedFail.counts.warning).toBe(1);
    expect(parsedFail.diagnostics.some((d) => d.code === 'invalid_capability_mapping')).toBe(true);
    expect(parsedFail.diagnostics.every((d) => typeof d.fixHint === 'string')).toBe(true);
  });
});
