import { z } from 'zod';

export const NonEmptyIdSchema = z.string().trim().min(1);

export const NpcLifecycleStatusSchema = z.enum(['active', 'unavailable']);
export type NpcLifecycleStatus = z.infer<typeof NpcLifecycleStatusSchema>;

export interface WorldState {
  readonly facts: ReadonlySet<string>;
  readonly flags: ReadonlySet<string>;
  readonly items: ReadonlySet<string>;
  readonly visitedScenes: ReadonlySet<string>;
  readonly npcStatuses: ReadonlyMap<string, NpcLifecycleStatus>;
}

export type ConditionExpr =
  | { kind: 'always' }
  | { kind: 'hasFact'; factId: string }
  | { kind: 'hasFlag'; flagId: string }
  | { kind: 'hasItem'; itemId: string }
  | { kind: 'visitedScene'; sceneId: string }
  | { kind: 'npcStatusIs'; npcId: string; status: NpcLifecycleStatus }
  | { kind: 'allOf'; conditions: ConditionExpr[] }
  | { kind: 'anyOf'; conditions: ConditionExpr[] }
  | { kind: 'not'; condition: ConditionExpr };

export const ConditionExprSchema: z.ZodType<ConditionExpr> = z.lazy(() =>
  z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('always') }),
    z.object({ kind: z.literal('hasFact'), factId: NonEmptyIdSchema }),
    z.object({ kind: z.literal('hasFlag'), flagId: NonEmptyIdSchema }),
    z.object({ kind: z.literal('hasItem'), itemId: NonEmptyIdSchema }),
    z.object({ kind: z.literal('visitedScene'), sceneId: NonEmptyIdSchema }),
    z.object({
      kind: z.literal('npcStatusIs'),
      npcId: NonEmptyIdSchema,
      status: NpcLifecycleStatusSchema,
    }),
    z.object({
      kind: z.literal('allOf'),
      conditions: z.array(ConditionExprSchema).min(1),
    }),
    z.object({
      kind: z.literal('anyOf'),
      conditions: z.array(ConditionExprSchema).min(1),
    }),
    z.object({
      kind: z.literal('not'),
      condition: ConditionExprSchema,
    }),
  ]),
);

export function evaluateCondition(expr: ConditionExpr, state: WorldState): boolean {
  switch (expr.kind) {
    case 'always':
      return true;
    case 'hasFact':
      return state.facts.has(expr.factId);
    case 'hasFlag':
      return state.flags.has(expr.flagId);
    case 'hasItem':
      return state.items.has(expr.itemId);
    case 'visitedScene':
      return state.visitedScenes.has(expr.sceneId);
    case 'npcStatusIs':
      return state.npcStatuses.get(expr.npcId) === expr.status;
    case 'allOf':
      return expr.conditions.every((child) => evaluateCondition(child, state));
    case 'anyOf':
      return expr.conditions.some((child) => evaluateCondition(child, state));
    case 'not':
      return !evaluateCondition(expr.condition, state);
  }
}
