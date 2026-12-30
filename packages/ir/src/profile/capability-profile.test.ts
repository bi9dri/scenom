import { describe, expect, it } from 'vite-plus/test';
import {
  CapabilityProfileSchema,
  ProfileBindingSchema,
  findInvalidCapabilityMappings,
  findUnboundIntentIds,
  type CapabilityProfile,
  type ProfileBinding,
} from './capability-profile.js';

const sampleProfile: CapabilityProfile = {
  id: 'profile_personal_1',
  ownerUserId: 'user_1',
  label: 'My Investigation Profile',
  visibility: 'private',
  capabilities: [
    {
      id: 'cap_visual',
      name: 'Observation',
      description: 'Notice physical traces and subtle visual anomalies',
      coversDomains: ['perception.visual', 'investigation.search'],
    },
    {
      id: 'cap_social',
      name: 'Persuasion',
      description: 'Convince witnesses or read hesitation',
      coversDomains: ['social.persuasion', 'social.insight'],
    },
  ],
};

describe('CapabilityProfileSchema', () => {
  it('enforces private visibility to protect external rulebook copyright boundaries', () => {
    expect(CapabilityProfileSchema.safeParse(sampleProfile).success).toBe(true);
    expect(
      CapabilityProfileSchema.safeParse({ ...sampleProfile, visibility: 'public' }).success,
    ).toBe(false);
  });

  it('rejects duplicate capability ids within the same profile', () => {
    const duplicate = {
      ...sampleProfile,
      capabilities: [sampleProfile.capabilities[0], sampleProfile.capabilities[0]],
    };
    expect(CapabilityProfileSchema.safeParse(duplicate).success).toBe(false);
  });
});

describe('ProfileBindingSchema and helpers', () => {
  const binding: ProfileBinding = {
    scenarioId: 'scenario_1',
    profileId: 'profile_personal_1',
    mappings: [
      { checkIntentId: 'chk_1', capabilityId: 'cap_visual', confidence: 'manual' },
      { checkIntentId: 'chk_2', capabilityId: null, confidence: 'suggested' },
      { checkIntentId: 'chk_3', capabilityId: 'cap_deleted', confidence: 'manual' },
    ],
    npcStatNotes: {},
    itemRuleNotes: {},
  };

  it('validates valid bindings and rejects invalid confidence values', () => {
    expect(ProfileBindingSchema.safeParse(binding).success).toBe(true);
    expect(
      ProfileBindingSchema.safeParse({
        ...binding,
        mappings: [{ checkIntentId: 'chk_1', capabilityId: null, confidence: 'guessed' }],
      }).success,
    ).toBe(false);
  });

  it('finds check intents that are missing or mapped to null', () => {
    expect(findUnboundIntentIds(['chk_1', 'chk_2', 'chk_3', 'chk_4'], binding)).toEqual([
      'chk_2',
      'chk_4',
    ]);
  });

  it('finds mappings pointing to capability ids absent from the profile', () => {
    expect(findInvalidCapabilityMappings(sampleProfile, binding)).toEqual(['chk_3']);
  });

  it('rejects duplicate checkIntentId entries within the same profile binding', () => {
    const duplicateBinding: ProfileBinding = {
      ...binding,
      mappings: [
        { checkIntentId: 'chk_1', capabilityId: 'cap_visual', confidence: 'manual' },
        { checkIntentId: 'chk_1', capabilityId: 'cap_social', confidence: 'manual' },
      ],
    };
    const parsed = ProfileBindingSchema.safeParse(duplicateBinding);
    expect(parsed.success).toBe(false);
    if (parsed.success) {
      throw new Error('expected duplicate checkIntentId to fail validation');
    }
    expect(parsed.error.issues[0]?.path).toEqual(['mappings', 1, 'checkIntentId']);
  });

  it('deduplicates and applies last-wins semantics in findInvalidCapabilityMappings', () => {
    const duplicatedInvalid: ProfileBinding = {
      ...binding,
      mappings: [
        { checkIntentId: 'chk_1', capabilityId: 'cap_deleted', confidence: 'manual' },
        { checkIntentId: 'chk_1', capabilityId: 'cap_deleted', confidence: 'manual' },
        { checkIntentId: 'chk_2', capabilityId: 'cap_deleted', confidence: 'manual' },
        { checkIntentId: 'chk_2', capabilityId: 'cap_visual', confidence: 'manual' },
      ],
    };
    expect(findInvalidCapabilityMappings(sampleProfile, duplicatedInvalid)).toEqual(['chk_1']);
  });
});
