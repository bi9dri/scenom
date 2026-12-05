import { describe, expect, it } from 'vite-plus/test';
import {
  ConditionExprSchema,
  evaluateCondition,
  type ConditionExpr,
  type WorldState,
} from './condition.js';

function createState(partial?: Partial<WorldState>): WorldState {
  return {
    facts: partial?.facts ?? new Set<string>(),
    flags: partial?.flags ?? new Set<string>(),
    items: partial?.items ?? new Set<string>(),
    visitedScenes: partial?.visitedScenes ?? new Set<string>(),
    npcStatuses: partial?.npcStatuses ?? new Map(),
  };
}

describe('ConditionExprSchema', () => {
  it('rejects empty allOf and anyOf lists', () => {
    expect(ConditionExprSchema.safeParse({ kind: 'allOf', conditions: [] }).success).toBe(false);
    expect(ConditionExprSchema.safeParse({ kind: 'anyOf', conditions: [] }).success).toBe(false);
  });

  it('rejects empty and whitespace-only identifier strings', () => {
    expect(ConditionExprSchema.safeParse({ kind: 'hasFact', factId: '' }).success).toBe(false);
    expect(ConditionExprSchema.safeParse({ kind: 'hasFact', factId: '   ' }).success).toBe(false);
    expect(ConditionExprSchema.safeParse({ kind: 'hasFlag', flagId: '' }).success).toBe(false);
    expect(ConditionExprSchema.safeParse({ kind: 'hasItem', itemId: '' }).success).toBe(false);
    expect(ConditionExprSchema.safeParse({ kind: 'visitedScene', sceneId: '' }).success).toBe(
      false,
    );
  });
});

describe('evaluateCondition', () => {
  it('evaluates always as true regardless of state', () => {
    expect(evaluateCondition({ kind: 'always' }, createState())).toBe(true);
  });

  it('checks membership for facts, flags, items, and visited scenes', () => {
    const state = createState({
      facts: new Set(['fact_a']),
      flags: new Set(['flag_b']),
      items: new Set(['item_c']),
      visitedScenes: new Set(['scene_d']),
    });

    expect(evaluateCondition({ kind: 'hasFact', factId: 'fact_a' }, state)).toBe(true);
    expect(evaluateCondition({ kind: 'hasFact', factId: 'fact_missing' }, state)).toBe(false);
    expect(evaluateCondition({ kind: 'hasFlag', flagId: 'flag_b' }, state)).toBe(true);
    expect(evaluateCondition({ kind: 'hasFlag', flagId: 'flag_missing' }, state)).toBe(false);
    expect(evaluateCondition({ kind: 'hasItem', itemId: 'item_c' }, state)).toBe(true);
    expect(evaluateCondition({ kind: 'hasItem', itemId: 'item_missing' }, state)).toBe(false);
    expect(evaluateCondition({ kind: 'visitedScene', sceneId: 'scene_d' }, state)).toBe(true);
    expect(evaluateCondition({ kind: 'visitedScene', sceneId: 'scene_missing' }, state)).toBe(
      false,
    );
  });

  it('checks npc lifecycle status and returns false for unknown npcs', () => {
    const state = createState({
      npcStatuses: new Map([
        ['npc_guide', 'active'],
        ['npc_suspect', 'unavailable'],
      ]),
    });

    expect(
      evaluateCondition({ kind: 'npcStatusIs', npcId: 'npc_guide', status: 'active' }, state),
    ).toBe(true);
    expect(
      evaluateCondition({ kind: 'npcStatusIs', npcId: 'npc_guide', status: 'unavailable' }, state),
    ).toBe(false);
    expect(
      evaluateCondition(
        { kind: 'npcStatusIs', npcId: 'npc_suspect', status: 'unavailable' },
        state,
      ),
    ).toBe(true);
    expect(
      evaluateCondition({ kind: 'npcStatusIs', npcId: 'npc_unknown', status: 'active' }, state),
    ).toBe(false);
  });

  it('evaluates nested allOf, anyOf, and not expressions', () => {
    const expr: ConditionExpr = {
      kind: 'allOf',
      conditions: [
        {
          kind: 'anyOf',
          conditions: [
            { kind: 'hasFact', factId: 'fact_clue_1' },
            { kind: 'hasItem', itemId: 'item_master_key' },
          ],
        },
        {
          kind: 'not',
          condition: { kind: 'hasFlag', flagId: 'flag_alarm_triggered' },
        },
      ],
    };

    expect(
      evaluateCondition(
        expr,
        createState({
          facts: new Set(['fact_clue_1']),
        }),
      ),
    ).toBe(true);

    expect(
      evaluateCondition(
        expr,
        createState({
          items: new Set(['item_master_key']),
        }),
      ),
    ).toBe(true);

    expect(
      evaluateCondition(
        expr,
        createState({
          facts: new Set(['fact_clue_1']),
          flags: new Set(['flag_alarm_triggered']),
        }),
      ),
    ).toBe(false);

    expect(evaluateCondition(expr, createState())).toBe(false);
  });
});
