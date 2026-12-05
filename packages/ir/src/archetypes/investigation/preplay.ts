import { z } from 'zod';

export const PlayerCountRangeSchema = z
  .object({
    min: z.number().int().min(1),
    max: z.number().int().min(1),
  })
  .refine((range) => range.min <= range.max, {
    message: 'min must be less than or equal to max',
    path: ['max'],
  });
export type PlayerCountRange = z.infer<typeof PlayerCountRangeSchema>;

export const PreplayMetaSchema = z.object({
  trailer: z.string(),
  summary: z.string(),
  playerCountRange: PlayerCountRangeSchema.optional(),
  estimatedMinutes: z.number().int().positive().optional(),
  characterCreationNotes: z.array(z.string().trim().min(1)),
  contentWarnings: z.array(z.string().trim().min(1)),
});
export type PreplayMeta = z.infer<typeof PreplayMetaSchema>;
