import { z } from 'zod';
import { ConditionExprSchema, NonEmptyIdSchema } from '../../core/condition.js';
import { EffectSchema } from '../../core/effect.js';
import { VisibilitySchema } from '../../core/visibility.js';

export const DifficultyBandSchema = z.enum(['routine', 'standard', 'hard', 'extreme']);
export type DifficultyBand = z.infer<typeof DifficultyBandSchema>;

export const CheckFailureOutcomeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('no_progress') }),
  z.object({
    kind: z.literal('effect'),
    effect: EffectSchema,
    costNote: z.string().optional(),
  }),
]);
export type CheckFailureOutcome = z.infer<typeof CheckFailureOutcomeSchema>;

export const CheckIntentSchema = z.object({
  id: NonEmptyIdSchema,
  intentDomain: NonEmptyIdSchema,
  purpose: z.string().trim().min(1),
  difficultyBand: DifficultyBandSchema,
  requires: ConditionExprSchema.optional(),
  spotlightHandoutIds: z.array(NonEmptyIdSchema),
  onSuccess: EffectSchema,
  onFailure: CheckFailureOutcomeSchema,
});
export type CheckIntent = z.infer<typeof CheckIntentSchema>;

export const ApproachActionSchema = z.object({
  id: NonEmptyIdSchema,
  label: z.string().trim().min(1),
  requires: ConditionExprSchema.optional(),
  spotlightHandoutIds: z.array(NonEmptyIdSchema),
  effect: EffectSchema,
});
export type ApproachAction = z.infer<typeof ApproachActionSchema>;

export const NarrativeBlockSchema = z.object({
  blockId: NonEmptyIdSchema,
  kind: z.enum(['read_aloud', 'gm_note', 'dialogue', 'outcome', 'secret_handout']),
  visibility: VisibilitySchema,
  markdown: z.string(),
  speakerNpcId: NonEmptyIdSchema.optional(),
  referencedFactIds: z.array(NonEmptyIdSchema),
  referencedCheckIntentIds: z.array(NonEmptyIdSchema),
  referencedItemIds: z.array(NonEmptyIdSchema),
  referencedDecisionGateIds: z.array(NonEmptyIdSchema),
  staleReason: z.string().optional(),
});
export type NarrativeBlock = z.infer<typeof NarrativeBlockSchema>;

export const EncounterGimmickSchema = z.object({
  id: NonEmptyIdSchema,
  label: z.string().trim().min(1),
  triggerRequires: ConditionExprSchema,
  effect: EffectSchema,
});
export type EncounterGimmick = z.infer<typeof EncounterGimmickSchema>;

export const EncounterResolutionSchema = z.object({
  id: NonEmptyIdSchema,
  label: z.string().trim().min(1),
  requires: ConditionExprSchema.optional(),
  effect: EffectSchema,
});
export type EncounterResolution = z.infer<typeof EncounterResolutionSchema>;

export const EncounterModuleSchema = z.object({
  id: NonEmptyIdSchema,
  title: z.string().trim().min(1),
  kind: z.enum(['combat', 'chase', 'ritual', 'custom']),
  description: z.string(),
  gimmicks: z.array(EncounterGimmickSchema),
  resolutionOutcomes: z.array(EncounterResolutionSchema).min(1),
});
export type EncounterModule = z.infer<typeof EncounterModuleSchema>;

export const SceneSchema = z.object({
  id: NonEmptyIdSchema,
  title: z.string().trim().min(1),
  phaseLabel: z.string().trim().min(1).optional(),
  trigger: z.enum(['optional', 'forced']),
  entryRequires: ConditionExprSchema.optional(),
  onEnter: EffectSchema.optional(),
  actions: z.array(ApproachActionSchema),
  checks: z.array(CheckIntentSchema),
  blocks: z.array(NarrativeBlockSchema),
  nextSceneIds: z.array(NonEmptyIdSchema),
  encounterModules: z.array(EncounterModuleSchema).optional(),
});
export type Scene = z.infer<typeof SceneSchema>;

export const EndingScopeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('global') }),
  z.object({ kind: z.literal('handout'), handoutId: NonEmptyIdSchema }),
]);
export type EndingScope = z.infer<typeof EndingScopeSchema>;

export const EndingSchema = z.object({
  id: NonEmptyIdSchema,
  title: z.string().trim().min(1),
  scope: EndingScopeSchema,
  requires: ConditionExprSchema,
  summaryMarkdown: z.string(),
});
export type Ending = z.infer<typeof EndingSchema>;
