import { z } from 'zod';
import { NonEmptyIdSchema } from './condition.js';

export const DiagnosticSeveritySchema = z.enum(['error', 'warning', 'info']);
export type DiagnosticSeverity = z.infer<typeof DiagnosticSeveritySchema>;

export const DiagnosticTargetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('scenario') }),
  z.object({ kind: z.literal('scene'), sceneId: NonEmptyIdSchema }),
  z.object({ kind: z.literal('block'), sceneId: NonEmptyIdSchema, blockId: NonEmptyIdSchema }),
  z.object({
    kind: z.literal('check'),
    sceneId: NonEmptyIdSchema,
    checkIntentId: NonEmptyIdSchema,
  }),
  z.object({ kind: z.literal('npc'), npcId: NonEmptyIdSchema }),
  z.object({ kind: z.literal('handout'), handoutId: NonEmptyIdSchema }),
  z.object({ kind: z.literal('ending'), endingId: NonEmptyIdSchema }),
  z.object({ kind: z.literal('fact'), factId: NonEmptyIdSchema }),
  z.object({ kind: z.literal('flag'), flagId: NonEmptyIdSchema }),
  z.object({ kind: z.literal('item'), itemId: NonEmptyIdSchema }),
]);
export type DiagnosticTarget = z.infer<typeof DiagnosticTargetSchema>;

export const DiagnosticSuppressionSchema = z.object({
  reason: z.string().trim().min(1),
  acceptedAt: z.string().datetime(),
});
export type DiagnosticSuppression = z.infer<typeof DiagnosticSuppressionSchema>;

export const DiagnosticSchema = z.object({
  id: NonEmptyIdSchema,
  code: NonEmptyIdSchema,
  category: z.enum(['reachability', 'spotlight', 'consistency', 'binding', 'unused']),
  severity: DiagnosticSeveritySchema,
  message: z.string().trim().min(1),
  fixHint: z.string().trim().min(1).optional(),
  target: DiagnosticTargetSchema,
  suppression: DiagnosticSuppressionSchema.optional(),
});
export type Diagnostic = z.infer<typeof DiagnosticSchema>;
