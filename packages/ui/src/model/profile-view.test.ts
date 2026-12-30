import type { CapabilityProfile, CheckIntent, ProfileBinding } from '@scenom/ir';
import { minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import {
  addCapabilityToProfile,
  resolveCheckDisplay,
  summarizeIntentDomains,
  upsertBindingMapping,
} from './profile-view.js';

const sampleProfile: CapabilityProfile = {
  id: 'prof_1',
  ownerUserId: 'user_1',
  label: 'Personal Table Profile',
  visibility: 'private',
  capabilities: [
    {
      id: 'cap_observe',
      name: 'Keen Sight',
      description: 'Spot subtle physical details',
      coversDomains: ['perception.visual'],
    },
  ],
};

const sampleCheck: CheckIntent = {
  id: 'chk_1',
  intentDomain: 'perception.visual',
  purpose: 'Notice the scratch marks near the workbench',
  difficultyBand: 'standard',
  spotlightHandoutIds: [],
  onSuccess: {},
  onFailure: { kind: 'no_progress' },
};

describe('resolveCheckDisplay', () => {
  it('returns bound capability name for the matching check among multiple mappings', () => {
    const binding: ProfileBinding = {
      scenarioId: 'sc_1',
      profileId: 'prof_1',
      mappings: [
        {
          checkIntentId: 'chk_other',
          capabilityId: null,
          confidence: 'suggested',
        },
        {
          checkIntentId: 'chk_1',
          capabilityId: 'cap_observe',
          confidence: 'manual',
          note: 'Standard visual check',
        },
      ],
      npcStatNotes: {},
      itemRuleNotes: {},
    };

    expect(resolveCheckDisplay(sampleCheck, sampleProfile, binding)).toEqual({
      status: 'bound',
      label: 'Keen Sight',
      domain: 'perception.visual',
      capabilityId: 'cap_observe',
      note: 'Standard visual check',
    });
  });

  it('returns unbound when profile or binding is absent or mapped to null', () => {
    expect(resolveCheckDisplay(sampleCheck)).toEqual({
      status: 'unbound',
      label: 'perception.visual',
      domain: 'perception.visual',
      capabilityId: null,
    });

    const nullBinding: ProfileBinding = {
      scenarioId: 'sc_1',
      profileId: 'prof_1',
      mappings: [{ checkIntentId: 'chk_1', capabilityId: null, confidence: 'suggested' }],
      npcStatNotes: {},
      itemRuleNotes: {},
    };
    expect(resolveCheckDisplay(sampleCheck, sampleProfile, nullBinding)).toEqual({
      status: 'unbound',
      label: 'perception.visual',
      domain: 'perception.visual',
      capabilityId: null,
    });
  });

  it('returns invalid when binding references a missing capability id', () => {
    const brokenBinding: ProfileBinding = {
      scenarioId: 'sc_1',
      profileId: 'prof_1',
      mappings: [{ checkIntentId: 'chk_1', capabilityId: 'cap_missing', confidence: 'manual' }],
      npcStatNotes: {},
      itemRuleNotes: {},
    };

    expect(resolveCheckDisplay(sampleCheck, sampleProfile, brokenBinding)).toEqual({
      status: 'invalid',
      label: 'perception.visual',
      domain: 'perception.visual',
      capabilityId: 'cap_missing',
    });
  });

  it('uses the last mapping when duplicate checkIntentId entries exist', () => {
    const duplicateBinding: ProfileBinding = {
      scenarioId: 'sc_1',
      profileId: 'prof_1',
      mappings: [
        { checkIntentId: 'chk_1', capabilityId: 'cap_missing', confidence: 'manual' },
        { checkIntentId: 'chk_1', capabilityId: 'cap_observe', confidence: 'manual' },
      ],
      npcStatNotes: {},
      itemRuleNotes: {},
    };

    expect(resolveCheckDisplay(sampleCheck, sampleProfile, duplicateBinding)).toEqual({
      status: 'bound',
      label: 'Keen Sight',
      domain: 'perception.visual',
      capabilityId: 'cap_observe',
    });
  });
});

describe('upsertBindingMapping', () => {
  it('updates only the targeted mapping immutably and appends when absent', () => {
    const initial: ProfileBinding = {
      scenarioId: 'sc_1',
      profileId: 'prof_1',
      mappings: [
        { checkIntentId: 'chk_other', capabilityId: 'cap_keep', confidence: 'manual' },
        { checkIntentId: 'chk_1', capabilityId: null, confidence: 'suggested' },
      ],
      npcStatNotes: {},
      itemRuleNotes: {},
    };

    const updated = upsertBindingMapping(initial, 'chk_1', 'cap_observe');
    expect(updated.mappings).toEqual([
      { checkIntentId: 'chk_other', capabilityId: 'cap_keep', confidence: 'manual' },
      { checkIntentId: 'chk_1', capabilityId: 'cap_observe', confidence: 'manual' },
    ]);
    expect(initial.mappings[1]?.capabilityId).toBeNull();

    const appended = upsertBindingMapping(updated, 'chk_2', 'cap_observe');
    expect(appended.mappings).toHaveLength(3);
    expect(appended.mappings[2]).toEqual({
      checkIntentId: 'chk_2',
      capabilityId: 'cap_observe',
      confidence: 'manual',
    });
  });
});

describe('addCapabilityToProfile', () => {
  it('normalizes trimmed inputs and rejects blank ids, blank names, empty domains, or duplicates', () => {
    const added = addCapabilityToProfile(sampleProfile, {
      id: '  cap_force  ',
      name: '  Strength  ',
      description: '  Pry heavy doors  ',
      coversDomains: ['  physical.athletics  ', '   '],
    });

    expect(added.ok).toBe(true);
    if (!added.ok) {
      throw new Error('expected capability addition to succeed');
    }
    expect(added.profile.capabilities).toHaveLength(2);
    expect(added.profile.capabilities[1]).toEqual({
      id: 'cap_force',
      name: 'Strength',
      description: 'Pry heavy doors',
      coversDomains: ['physical.athletics'],
    });
    expect(sampleProfile.capabilities).toHaveLength(1);

    const dup = addCapabilityToProfile(sampleProfile, {
      id: 'cap_observe',
      name: 'Duplicate',
      description: '',
      coversDomains: ['perception.visual'],
    });
    expect(dup.ok).toBe(false);

    const blankId = addCapabilityToProfile(sampleProfile, {
      id: '   ',
      name: 'Valid Name',
      description: '',
      coversDomains: ['perception.visual'],
    });
    expect(blankId.ok).toBe(false);

    const blankName = addCapabilityToProfile(sampleProfile, {
      id: 'cap_blank',
      name: '   ',
      description: '',
      coversDomains: ['perception.visual'],
    });
    expect(blankName.ok).toBe(false);

    const emptyDomains = addCapabilityToProfile(sampleProfile, {
      id: 'cap_nodomain',
      name: 'No Domain',
      description: '',
      coversDomains: ['   '],
    });
    expect(emptyDomains.ok).toBe(false);
  });
});

describe('summarizeIntentDomains', () => {
  it('aggregates repeated domains and sorts by descending count then alphabetically', () => {
    const scenario = JSON.parse(
      JSON.stringify(minimalOpenInvestigation),
    ) as typeof minimalOpenInvestigation;
    scenario.investigation.scenes[1]?.checks.push({
      id: 'chk_second_athletics',
      intentDomain: 'physical.athletics',
      purpose: 'Hold the belfry chain steady',
      difficultyBand: 'standard',
      spotlightHandoutIds: [],
      onSuccess: {},
      onFailure: { kind: 'no_progress' },
    });

    const summary = summarizeIntentDomains(scenario);

    expect(summary).toEqual([
      {
        domain: 'physical.athletics',
        count: 2,
        checkIntentIds: ['chk_force_wedge', 'chk_second_athletics'],
      },
      {
        domain: 'perception.visual',
        count: 1,
        checkIntentIds: ['chk_inspect_workshop'],
      },
    ]);
  });
});
