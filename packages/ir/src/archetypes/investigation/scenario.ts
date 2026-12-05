import { z } from 'zod';
import {
  NonEmptyIdSchema,
  type NpcLifecycleStatus,
  type WorldState,
} from '../../core/condition.js';
import { DecisionGateRecordSchema } from '../../core/decision.js';
import { ReviewThreadSchema } from '../../core/review.js';
import { FactSchema, FlagSchema, HandoutSchema, NpcSchema, SpecialItemSchema } from './entities.js';
import { PreplayMetaSchema } from './preplay.js';
import { EndingSchema, SceneSchema } from './scene.js';

function assertUniqueIds(
  items: ReadonlyArray<{ id: string }>,
  basePath: (string | number)[],
  ctx: z.RefinementCtx,
  label: string,
): void {
  const seen = new Set<string>();
  items.forEach((item, index) => {
    if (seen.has(item.id)) {
      ctx.addIssue({
        code: 'custom',
        path: [...basePath, index, 'id'],
        message: `Duplicate ${label} id: ${item.id}`,
      });
    }
    seen.add(item.id);
  });
}

export const InvestigationPayloadSchema = z
  .object({
    facts: z.array(FactSchema),
    flags: z.array(FlagSchema),
    items: z.array(SpecialItemSchema),
    handouts: z.array(HandoutSchema),
    npcs: z.array(NpcSchema),
    initialSceneIds: z.array(NonEmptyIdSchema).min(1),
    scenes: z.array(SceneSchema).min(1),
    endings: z.array(EndingSchema).min(1),
  })
  .superRefine((payload, ctx) => {
    assertUniqueIds(payload.facts, ['facts'], ctx, 'fact');
    assertUniqueIds(payload.flags, ['flags'], ctx, 'flag');
    assertUniqueIds(payload.items, ['items'], ctx, 'item');
    assertUniqueIds(payload.handouts, ['handouts'], ctx, 'handout');
    assertUniqueIds(payload.npcs, ['npcs'], ctx, 'npc');
    assertUniqueIds(payload.scenes, ['scenes'], ctx, 'scene');
    assertUniqueIds(payload.endings, ['endings'], ctx, 'ending');

    const seenBlocks = new Set<string>();
    const seenChecks = new Set<string>();
    payload.scenes.forEach((scene, sceneIndex) => {
      scene.blocks.forEach((block, blockIndex) => {
        if (seenBlocks.has(block.blockId)) {
          ctx.addIssue({
            code: 'custom',
            path: ['scenes', sceneIndex, 'blocks', blockIndex, 'blockId'],
            message: `Duplicate blockId: ${block.blockId}`,
          });
        }
        seenBlocks.add(block.blockId);
      });
      scene.checks.forEach((check, checkIndex) => {
        if (seenChecks.has(check.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['scenes', sceneIndex, 'checks', checkIndex, 'id'],
            message: `Duplicate checkIntent id: ${check.id}`,
          });
        }
        seenChecks.add(check.id);
      });
    });
  });
export type InvestigationPayload = z.infer<typeof InvestigationPayloadSchema>;

export const ScenarioIRSchema = z.object({
  schemaVersion: z.literal(1),
  id: NonEmptyIdSchema,
  revisionId: NonEmptyIdSchema,
  parentRevisionId: NonEmptyIdSchema.optional(),
  title: z.string().trim().min(1),
  archetype: z.literal('investigation'),
  preplay: PreplayMetaSchema,
  decisionGates: z.array(DecisionGateRecordSchema),
  investigation: InvestigationPayloadSchema,
  reviewThreads: z.array(ReviewThreadSchema),
});
export type ScenarioIR = z.infer<typeof ScenarioIRSchema>;

export function createInitialWorldState(scenario: ScenarioIR): WorldState {
  const facts = new Set<string>();
  const flags = new Set<string>();
  const items = new Set<string>();
  const npcStatuses = new Map<string, NpcLifecycleStatus>();

  for (const handout of scenario.investigation.handouts) {
    for (const factId of handout.initialFacts) {
      facts.add(factId);
    }
    for (const flagId of handout.initialFlags) {
      flags.add(flagId);
    }
    for (const itemId of handout.initialItems) {
      items.add(itemId);
    }
  }

  for (const npc of scenario.investigation.npcs) {
    npcStatuses.set(npc.id, npc.initialStatus);
  }

  return {
    facts,
    flags,
    items,
    visitedScenes: new Set<string>(),
    npcStatuses,
  };
}
