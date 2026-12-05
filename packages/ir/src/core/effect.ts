import { z } from 'zod';
import {
  NonEmptyIdSchema,
  NpcLifecycleStatusSchema,
  type NpcLifecycleStatus,
  type WorldState,
} from './condition.js';

export const NpcStatusTransitionSchema = z.object({
  npcId: NonEmptyIdSchema,
  to: NpcLifecycleStatusSchema,
});
export type NpcStatusTransition = z.infer<typeof NpcStatusTransitionSchema>;

export const EffectSchema = z.object({
  grantFacts: z.array(NonEmptyIdSchema).optional(),
  revokeFacts: z.array(NonEmptyIdSchema).optional(),
  setFlags: z.array(NonEmptyIdSchema).optional(),
  clearFlags: z.array(NonEmptyIdSchema).optional(),
  grantItems: z.array(NonEmptyIdSchema).optional(),
  removeItems: z.array(NonEmptyIdSchema).optional(),
  npcStatusTransitions: z.array(NpcStatusTransitionSchema).optional(),
});
export type Effect = z.infer<typeof EffectSchema>;

function updateSet(
  source: ReadonlySet<string>,
  additions: readonly string[] | undefined,
  removals: readonly string[] | undefined,
): Set<string> {
  const next = new Set(source);
  if (additions) {
    for (const id of additions) {
      next.add(id);
    }
  }
  if (removals) {
    for (const id of removals) {
      next.delete(id);
    }
  }
  return next;
}

export function applyEffect(effect: Effect, state: WorldState): WorldState {
  const npcStatuses = new Map<string, NpcLifecycleStatus>(state.npcStatuses);
  if (effect.npcStatusTransitions) {
    for (const transition of effect.npcStatusTransitions) {
      npcStatuses.set(transition.npcId, transition.to);
    }
  }

  return {
    facts: updateSet(state.facts, effect.grantFacts, effect.revokeFacts),
    flags: updateSet(state.flags, effect.setFlags, effect.clearFlags),
    items: updateSet(state.items, effect.grantItems, effect.removeItems),
    visitedScenes: new Set(state.visitedScenes),
    npcStatuses,
  };
}
