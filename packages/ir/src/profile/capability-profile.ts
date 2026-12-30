import { z } from 'zod';
import { NonEmptyIdSchema } from '../core/condition.js';

export const CapabilitySchema = z.object({
  id: NonEmptyIdSchema,
  name: z.string().trim().min(1),
  description: z.string(),
  coversDomains: z.array(NonEmptyIdSchema).min(1),
});
export type Capability = z.infer<typeof CapabilitySchema>;

export const CapabilityProfileSchema = z
  .object({
    id: NonEmptyIdSchema,
    ownerUserId: NonEmptyIdSchema,
    label: z.string().trim().min(1),
    visibility: z.literal('private'),
    capabilities: z.array(CapabilitySchema),
  })
  .superRefine((profile, ctx) => {
    const seen = new Set<string>();
    profile.capabilities.forEach((cap, index) => {
      if (seen.has(cap.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['capabilities', index, 'id'],
          message: `Duplicate capability id: ${cap.id}`,
        });
      }
      seen.add(cap.id);
    });
  });
export type CapabilityProfile = z.infer<typeof CapabilityProfileSchema>;

export const CheckBindingMappingSchema = z.object({
  checkIntentId: NonEmptyIdSchema,
  capabilityId: NonEmptyIdSchema.nullable(),
  confidence: z.enum(['manual', 'suggested']),
  note: z.string().optional(),
});
export type CheckBindingMapping = z.infer<typeof CheckBindingMappingSchema>;

export const ProfileBindingSchema = z
  .object({
    scenarioId: NonEmptyIdSchema,
    profileId: NonEmptyIdSchema,
    mappings: z.array(CheckBindingMappingSchema),
    npcStatNotes: z.record(NonEmptyIdSchema, z.string()),
    itemRuleNotes: z.record(NonEmptyIdSchema, z.string()),
  })
  .superRefine((binding, ctx) => {
    const seen = new Set<string>();
    binding.mappings.forEach((mapping, index) => {
      if (seen.has(mapping.checkIntentId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['mappings', index, 'checkIntentId'],
          message: `重複する判定の割当があります: ${mapping.checkIntentId}`,
        });
      }
      seen.add(mapping.checkIntentId);
    });
  });
export type ProfileBinding = z.infer<typeof ProfileBindingSchema>;

export function findUnboundIntentIds(
  intentIds: readonly string[],
  binding: ProfileBinding,
): string[] {
  const mapped = new Map<string, string | null>();
  for (const mapping of binding.mappings) {
    mapped.set(mapping.checkIntentId, mapping.capabilityId);
  }
  return intentIds.filter((id) => {
    const target = mapped.get(id);
    return target === undefined || target === null;
  });
}

export function findInvalidCapabilityMappings(
  profile: CapabilityProfile,
  binding: ProfileBinding,
): string[] {
  const validCapabilityIds = new Set(profile.capabilities.map((cap) => cap.id));
  const effective = new Map<string, string | null>();
  for (const mapping of binding.mappings) {
    effective.set(mapping.checkIntentId, mapping.capabilityId);
  }
  const invalid: string[] = [];
  for (const [checkIntentId, capabilityId] of effective.entries()) {
    if (capabilityId !== null && !validCapabilityIds.has(capabilityId)) {
      invalid.push(checkIntentId);
    }
  }
  return invalid;
}
