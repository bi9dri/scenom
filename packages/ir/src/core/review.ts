import { z } from 'zod';
import { NonEmptyIdSchema } from './condition.js';

export const ReviewCommentSchema = z.object({
  id: NonEmptyIdSchema,
  author: z.enum(['human', 'factory']),
  body: z.string().trim().min(1),
  createdAt: z.string().datetime(),
});
export type ReviewComment = z.infer<typeof ReviewCommentSchema>;

export const ReviewThreadSchema = z.object({
  id: NonEmptyIdSchema,
  sceneId: NonEmptyIdSchema,
  blockId: NonEmptyIdSchema,
  revisionId: NonEmptyIdSchema,
  status: z.enum(['open', 'resolved']),
  comments: z.array(ReviewCommentSchema).min(1),
});
export type ReviewThread = z.infer<typeof ReviewThreadSchema>;
