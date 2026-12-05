import {
  findInvalidCapabilityMappings,
  findUnboundIntentIds,
  type CapabilityProfile,
  type Diagnostic,
  type ProfileBinding,
  type ScenarioIR,
} from '@scenom/ir';

export function checkProfileBinding(
  scenario: ScenarioIR,
  profile?: CapabilityProfile,
  binding?: ProfileBinding,
): Diagnostic[] {
  if (!binding) {
    return [];
  }

  const diagnostics: Diagnostic[] = [];
  const checkToScene = new Map<string, string>();
  const allCheckIds: string[] = [];

  for (const scene of scenario.investigation.scenes) {
    for (const check of scene.checks) {
      allCheckIds.push(check.id);
      checkToScene.set(check.id, scene.id);
    }
  }

  for (const unboundId of findUnboundIntentIds(allCheckIds, binding)) {
    const sceneId = checkToScene.get(unboundId);
    if (!sceneId) {
      continue;
    }
    diagnostics.push({
      id: `binding_unbound_${unboundId}`,
      code: 'unbound_check_intent',
      category: 'binding',
      severity: 'warning',
      message: `判定 ${unboundId} が能力プロファイルに未割当です（目的表記のまま表示中）。`,
      fixHint: '能力プロファイルタブで対応する能力を割り当ててください。',
      target: { kind: 'check', sceneId, checkIntentId: unboundId },
    });
  }

  if (profile) {
    for (const invalidId of findInvalidCapabilityMappings(profile, binding)) {
      const sceneId = checkToScene.get(invalidId);
      if (!sceneId) {
        continue;
      }
      diagnostics.push({
        id: `binding_invalid_${invalidId}`,
        code: 'invalid_capability_mapping',
        category: 'binding',
        severity: 'error',
        message: `判定 ${invalidId} のバインド先能力がプロファイル内に存在しません。`,
        fixHint: '存在する能力へ再割当するか、未割当に戻してください。',
        target: { kind: 'check', sceneId, checkIntentId: invalidId },
      });
    }
  }

  const validCapabilityIds = profile
    ? new Set(profile.capabilities.map((cap) => cap.id))
    : undefined;
  const effectiveMappingByCheck = new Map<string, string | null>();
  for (const mapping of binding.mappings) {
    if (!checkToScene.has(mapping.checkIntentId)) {
      continue;
    }
    effectiveMappingByCheck.set(mapping.checkIntentId, mapping.capabilityId);
  }

  const validBoundCounts = new Map<string, number>();
  let totalBound = 0;
  for (const capabilityId of effectiveMappingByCheck.values()) {
    if (capabilityId === null) {
      continue;
    }
    if (validCapabilityIds && !validCapabilityIds.has(capabilityId)) {
      continue;
    }
    totalBound += 1;
    validBoundCounts.set(capabilityId, (validBoundCounts.get(capabilityId) ?? 0) + 1);
  }

  if (totalBound >= 3) {
    for (const [capabilityId, count] of validBoundCounts.entries()) {
      if (count / totalBound >= 0.7) {
        diagnostics.push({
          id: `binding_concentration_${capabilityId}`,
          code: 'capability_concentration',
          category: 'binding',
          severity: 'warning',
          message: `能力 ${capabilityId} に全バインド判定の ${Math.round((count / totalBound) * 100)}%（${count}/${totalBound}）が集中しています。`,
          fixHint: '別の能力へ分散するか、別アプローチの判定を追加してください。',
          target: { kind: 'scenario' },
        });
      }
    }
  }

  return diagnostics;
}
