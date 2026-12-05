import type {
  Capability,
  CapabilityProfile,
  CheckIntent,
  ProfileBinding,
  ScenarioIR,
} from '@scenom/ir';

export type ResolvedCheckDisplay =
  | {
      readonly status: 'bound';
      readonly label: string;
      readonly domain: string;
      readonly capabilityId: string;
      readonly note?: string;
    }
  | {
      readonly status: 'unbound';
      readonly label: string;
      readonly domain: string;
      readonly capabilityId: null;
    }
  | {
      readonly status: 'invalid';
      readonly label: string;
      readonly domain: string;
      readonly capabilityId: string;
    };

export function resolveCheckDisplay(
  check: CheckIntent,
  profile?: CapabilityProfile,
  binding?: ProfileBinding,
): ResolvedCheckDisplay {
  if (!profile || !binding) {
    return {
      status: 'unbound',
      label: check.intentDomain,
      domain: check.intentDomain,
      capabilityId: null,
    };
  }

  const mapping = binding.mappings.find((item) => item.checkIntentId === check.id);
  if (!mapping || mapping.capabilityId === null) {
    return {
      status: 'unbound',
      label: check.intentDomain,
      domain: check.intentDomain,
      capabilityId: null,
    };
  }

  const capability = profile.capabilities.find((item) => item.id === mapping.capabilityId);
  if (!capability) {
    return {
      status: 'invalid',
      label: check.intentDomain,
      domain: check.intentDomain,
      capabilityId: mapping.capabilityId,
    };
  }

  return mapping.note !== undefined
    ? {
        status: 'bound',
        label: capability.name,
        domain: check.intentDomain,
        capabilityId: capability.id,
        note: mapping.note,
      }
    : {
        status: 'bound',
        label: capability.name,
        domain: check.intentDomain,
        capabilityId: capability.id,
      };
}

export function upsertBindingMapping(
  binding: ProfileBinding,
  checkIntentId: string,
  capabilityId: string | null,
): ProfileBinding {
  const exists = binding.mappings.some((item) => item.checkIntentId === checkIntentId);
  const mappings = exists
    ? binding.mappings.map((item) =>
        item.checkIntentId === checkIntentId
          ? { ...item, capabilityId, confidence: 'manual' as const }
          : item,
      )
    : [
        ...binding.mappings,
        {
          checkIntentId,
          capabilityId,
          confidence: 'manual' as const,
        },
      ];

  return {
    ...binding,
    mappings,
  };
}

export type AddCapabilityResult =
  | { readonly ok: true; readonly profile: CapabilityProfile }
  | { readonly ok: false; readonly reason: string };

export function addCapabilityToProfile(
  profile: CapabilityProfile,
  input: Capability,
): AddCapabilityResult {
  const trimmedId = input.id.trim();
  const trimmedName = input.name.trim();
  const normalizedDomains = input.coversDomains
    .map((domain) => domain.trim())
    .filter((domain) => domain.length > 0);

  if (trimmedId.length === 0 || trimmedName.length === 0) {
    return { ok: false, reason: 'Capability id and name must not be empty' };
  }
  if (normalizedDomains.length === 0) {
    return { ok: false, reason: 'Capability must cover at least one intent domain' };
  }
  if (profile.capabilities.some((cap) => cap.id === trimmedId)) {
    return { ok: false, reason: `Duplicate capability id: ${trimmedId}` };
  }

  return {
    ok: true,
    profile: {
      ...profile,
      capabilities: [
        ...profile.capabilities,
        {
          id: trimmedId,
          name: trimmedName,
          description: input.description.trim(),
          coversDomains: normalizedDomains,
        },
      ],
    },
  };
}

export interface IntentDomainSummary {
  readonly domain: string;
  readonly count: number;
  readonly checkIntentIds: string[];
}

export function summarizeIntentDomains(scenario: ScenarioIR): IntentDomainSummary[] {
  const grouped = new Map<string, string[]>();
  for (const scene of scenario.investigation.scenes) {
    for (const check of scene.checks) {
      const existing = grouped.get(check.intentDomain);
      if (existing) {
        existing.push(check.id);
      } else {
        grouped.set(check.intentDomain, [check.id]);
      }
    }
  }

  return Array.from(grouped.entries())
    .map(([domain, checkIntentIds]) => ({
      domain,
      count: checkIntentIds.length,
      checkIntentIds,
    }))
    .toSorted((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));
}
