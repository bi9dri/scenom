import { describe, expect, it } from 'vite-plus/test';
import type { WorldState } from './condition.js';
import { applyEffect } from './effect.js';

function createBaseState(): WorldState {
  return {
    facts: new Set(['fact_initial']),
    flags: new Set(['flag_open']),
    items: new Set(['item_notebook']),
    visitedScenes: new Set(['scene_intro']),
    npcStatuses: new Map([['npc_witness', 'active']]),
  };
}

describe('applyEffect', () => {
  it('grants and revokes facts, flags, items, and transitions npc status without mutating input', () => {
    const before = createBaseState();

    const after = applyEffect(
      {
        grantFacts: ['fact_new'],
        revokeFacts: ['fact_initial'],
        setFlags: ['flag_locked'],
        clearFlags: ['flag_open'],
        grantItems: ['item_key'],
        removeItems: ['item_notebook'],
        npcStatusTransitions: [{ npcId: 'npc_witness', to: 'unavailable' }],
      },
      before,
    );

    expect(after.facts).toEqual(new Set(['fact_new']));
    expect(after.flags).toEqual(new Set(['flag_locked']));
    expect(after.items).toEqual(new Set(['item_key']));
    expect(after.visitedScenes).toEqual(new Set(['scene_intro']));
    expect(after.npcStatuses.get('npc_witness')).toBe('unavailable');

    expect(before.facts).toEqual(new Set(['fact_initial']));
    expect(before.flags).toEqual(new Set(['flag_open']));
    expect(before.items).toEqual(new Set(['item_notebook']));
    expect(before.npcStatuses.get('npc_witness')).toBe('active');
  });

  it('applies removals after additions deterministically when the same id appears in both', () => {
    const after = applyEffect(
      {
        grantFacts: ['fact_temp'],
        revokeFacts: ['fact_temp'],
        setFlags: ['flag_temp'],
        clearFlags: ['flag_temp'],
        grantItems: ['item_temp'],
        removeItems: ['item_temp'],
      },
      createBaseState(),
    );

    expect(after.facts.has('fact_temp')).toBe(false);
    expect(after.flags.has('flag_temp')).toBe(false);
    expect(after.items.has('item_temp')).toBe(false);
  });

  it('returns an equivalent cloned state for an empty effect', () => {
    const before = createBaseState();
    const after = applyEffect({}, before);

    expect(after).not.toBe(before);
    expect(after.facts).toEqual(before.facts);
    expect(after.flags).toEqual(before.flags);
    expect(after.items).toEqual(before.items);
    expect(after.visitedScenes).toEqual(before.visitedScenes);
    expect(after.npcStatuses).toEqual(before.npcStatuses);
  });
});
