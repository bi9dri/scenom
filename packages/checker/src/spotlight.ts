import type { Diagnostic, ScenarioIR } from '@scenom/ir';

export interface HandoutSpotlightMetrics {
  readonly handoutId: string;
  readonly initialAssetCount: number;
  readonly activeOpportunityCount: number;
}

export interface SpotlightResult {
  readonly handoutMetrics: HandoutSpotlightMetrics[];
  readonly diagnostics: Diagnostic[];
}

export function checkSpotlightBalance(scenario: ScenarioIR): SpotlightResult {
  const diagnostics: Diagnostic[] = [];
  const opportunityCount = new Map<string, number>();

  for (const handout of scenario.investigation.handouts) {
    opportunityCount.set(handout.id, 0);
  }

  const domainCounts = new Map<string, number>();
  let totalChecks = 0;

  for (const scene of scenario.investigation.scenes) {
    for (const action of scene.actions) {
      for (const handoutId of action.spotlightHandoutIds) {
        if (opportunityCount.has(handoutId)) {
          opportunityCount.set(handoutId, (opportunityCount.get(handoutId) ?? 0) + 1);
        }
      }
    }

    for (const check of scene.checks) {
      totalChecks += 1;
      domainCounts.set(check.intentDomain, (domainCounts.get(check.intentDomain) ?? 0) + 1);
      for (const handoutId of check.spotlightHandoutIds) {
        if (opportunityCount.has(handoutId)) {
          opportunityCount.set(handoutId, (opportunityCount.get(handoutId) ?? 0) + 1);
        }
      }
    }

    for (const block of scene.blocks) {
      if (block.visibility.scope === 'handouts') {
        for (const handoutId of block.visibility.handoutIds) {
          if (opportunityCount.has(handoutId)) {
            opportunityCount.set(handoutId, (opportunityCount.get(handoutId) ?? 0) + 1);
          }
        }
      }
    }
  }

  const handoutMetrics: HandoutSpotlightMetrics[] = scenario.investigation.handouts.map(
    (handout) => ({
      handoutId: handout.id,
      initialAssetCount:
        handout.initialFacts.length + handout.initialFlags.length + handout.initialItems.length,
      activeOpportunityCount: opportunityCount.get(handout.id) ?? 0,
    }),
  );

  const handoutTitleById = new Map(
    scenario.investigation.handouts.map((handout) => [handout.id, handout.title]),
  );

  if (handoutMetrics.length >= 2) {
    let minCount = Number.POSITIVE_INFINITY;
    let maxCount = 0;

    for (const metric of handoutMetrics) {
      if (metric.activeOpportunityCount === 0) {
        const handoutTitle = handoutTitleById.get(metric.handoutId) ?? '対象HO';
        diagnostics.push({
          id: `spotlight_zero_${metric.handoutId}`,
          code: 'handout_zero_spotlight',
          category: 'spotlight',
          severity: 'warning',
          message: `ハンドアウト「${handoutTitle}」に専用の活躍機会（判定・行動・追加秘匿）が設定されていません。`,
          fixHint: `「${handoutTitle}」向けの専用フックや追加秘匿を少なくとも 1 箇所追加してください。`,
          target: { kind: 'handout', handoutId: metric.handoutId },
        });
      }
      if (metric.activeOpportunityCount < minCount) {
        minCount = metric.activeOpportunityCount;
      }
      if (metric.activeOpportunityCount > maxCount) {
        maxCount = metric.activeOpportunityCount;
      }
    }

    if (minCount > 0 && maxCount >= 3 && maxCount >= minCount * 3) {
      diagnostics.push({
        id: 'spotlight_imbalance',
        code: 'handout_spotlight_imbalance',
        category: 'spotlight',
        severity: 'warning',
        message: `HO 間の活躍機会に大きな偏りがあります（最少 ${minCount} 件 / 最多 ${maxCount} 件）。`,
        fixHint: '機会の少ない HO にも専用行動または追加秘匿イベントを配分してください。',
        target: { kind: 'scenario' },
      });
    }
  }

  if (totalChecks >= 3) {
    for (const [domain, count] of domainCounts.entries()) {
      if (count / totalChecks >= 0.7) {
        diagnostics.push({
          id: `spotlight_domain_${domain}`,
          code: 'intent_domain_concentration',
          category: 'spotlight',
          severity: 'warning',
          message: `特定の判定領域が全判定の ${Math.round((count / totalChecks) * 100)}%（${count}/${totalChecks}）を占めています。`,
          fixHint:
            '複数タイプの探索者が活躍できるよう、別系統の判定または代替行動を検討してください。',
          target: { kind: 'scenario' },
        });
      }
    }
  }

  return {
    handoutMetrics,
    diagnostics,
  };
}
