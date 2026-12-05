import { z } from 'zod';
import {
  ConditionExprSchema,
  NonEmptyIdSchema,
  NpcLifecycleStatusSchema,
} from '../../core/condition.js';

export const FactSchema = z.object({
  id: NonEmptyIdSchema,
  title: z.string().trim().min(1),
  detail: z.string(),
  truthStatus: z.enum(['true', 'false', 'unverified']),
  tags: z.array(NonEmptyIdSchema),
});
export type Fact = z.infer<typeof FactSchema>;

export const FlagSchema = z.object({
  id: NonEmptyIdSchema,
  description: z.string(),
  tags: z.array(NonEmptyIdSchema),
});
export type Flag = z.infer<typeof FlagSchema>;

export const SpecialItemSchema = z.object({
  id: NonEmptyIdSchema,
  name: z.string().trim().min(1),
  description: z.string(),
  abstractEffect: z.string().optional(),
  tags: z.array(NonEmptyIdSchema),
});
export type SpecialItem = z.infer<typeof SpecialItemSchema>;

export const HandoutSchema = z.object({
  id: NonEmptyIdSchema,
  title: z.string().trim().min(1),
  publicSummary: z.string(),
  secretMarkdown: z.string(),
  initialFacts: z.array(NonEmptyIdSchema),
  initialFlags: z.array(NonEmptyIdSchema),
  initialItems: z.array(NonEmptyIdSchema),
});
export type Handout = z.infer<typeof HandoutSchema>;

export const NpcKnowledgeEntrySchema = z
  .object({
    factId: NonEmptyIdSchema,
    knowledge: z.enum(['knows_truth', 'unaware', 'believes_false']),
    disclosure: z.enum(['open', 'withholds', 'lies']),
    coverFactId: NonEmptyIdSchema.optional(),
    revealRequires: ConditionExprSchema.optional(),
  })
  .superRefine((entry, ctx) => {
    if (entry.knowledge === 'unaware' && entry.disclosure === 'lies') {
      ctx.addIssue({
        code: 'custom',
        path: ['disclosure'],
        message: 'An unaware NPC cannot deliberately lie about a fact',
      });
    }
    if (entry.disclosure === 'lies') {
      if (!entry.coverFactId) {
        ctx.addIssue({
          code: 'custom',
          path: ['coverFactId'],
          message: 'coverFactId is required when disclosure is lies',
        });
      } else if (entry.coverFactId === entry.factId) {
        ctx.addIssue({
          code: 'custom',
          path: ['coverFactId'],
          message: 'coverFactId must differ from factId',
        });
      }
    }
  });
export type NpcKnowledgeEntry = z.infer<typeof NpcKnowledgeEntrySchema>;

export const NpcRelationSchema = z.object({
  targetNpcId: NonEmptyIdSchema,
  label: z.string().trim().min(1),
  secret: z.boolean().optional(),
});
export type NpcRelation = z.infer<typeof NpcRelationSchema>;

export const NpcSchema = z.object({
  id: NonEmptyIdSchema,
  name: z.string().trim().min(1),
  roleplayGuide: z.string(),
  initialStatus: NpcLifecycleStatusSchema,
  tags: z.array(NonEmptyIdSchema),
  knowledge: z.array(NpcKnowledgeEntrySchema),
  relations: z.array(NpcRelationSchema),
});
export type Npc = z.infer<typeof NpcSchema>;
