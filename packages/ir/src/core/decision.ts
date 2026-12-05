import { z } from 'zod';
import { NonEmptyIdSchema } from './condition.js';

export const DecisionOptionSchema = z.object({
  id: NonEmptyIdSchema,
  label: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  tradeoffs: z.array(z.string().trim().min(1)),
});
export type DecisionOption = z.infer<typeof DecisionOptionSchema>;

export const DecisionGateRecordSchema = z.object({
  id: NonEmptyIdSchema,
  stage: z.string().trim().min(1),
  prompt: z.string().trim().min(1),
  options: z.array(DecisionOptionSchema).min(1),
  selectedOptionId: NonEmptyIdSchema.nullable(),
  customDirection: z.string().optional(),
  rationale: z.string(),
  decidedAt: z.string().datetime(),
});
export type DecisionGateRecord = z.infer<typeof DecisionGateRecordSchema>;
