import type { ConditionExpr, Diagnostic, Effect, ScenarioIR } from '@scenom/ir';

interface ReferenceCollector {
  readonly facts: Set<string>;
  readonly flags: Set<string>;
  readonly items: Set<string>;
}

function collectCondition(expr: ConditionExpr | undefined, refs: ReferenceCollector): void {
  if (!expr) {
    return;
  }
  switch (expr.kind) {
    case 'hasFact':
      refs.facts.add(expr.factId);
      return;
    case 'hasFlag':
      refs.flags.add(expr.flagId);
      return;
    case 'hasItem':
      refs.items.add(expr.itemId);
      return;
    case 'allOf':
    case 'anyOf':
      for (const child of expr.conditions) {
        collectCondition(child, refs);
      }
      return;
    case 'not':
      collectCondition(expr.condition, refs);
      return;
    case 'always':
    case 'visitedScene':
    case 'npcStatusIs':
      return;
  }
}

function collectEffect(effect: Effect | undefined, refs: ReferenceCollector): void {
  if (!effect) {
    return;
  }
  for (const id of effect.grantFacts ?? []) refs.facts.add(id);
  for (const id of effect.revokeFacts ?? []) refs.facts.add(id);
  for (const id of effect.setFlags ?? []) refs.flags.add(id);
  for (const id of effect.clearFlags ?? []) refs.flags.add(id);
  for (const id of effect.grantItems ?? []) refs.items.add(id);
  for (const id of effect.removeItems ?? []) refs.items.add(id);
}

export function checkUnusedEntities(scenario: ScenarioIR): Diagnostic[] {
  const refs: ReferenceCollector = {
    facts: new Set<string>(),
    flags: new Set<string>(),
    items: new Set<string>(),
  };

  for (const handout of scenario.investigation.handouts) {
    for (const id of handout.initialFacts) refs.facts.add(id);
    for (const id of handout.initialFlags) refs.flags.add(id);
    for (const id of handout.initialItems) refs.items.add(id);
  }

  for (const npc of scenario.investigation.npcs) {
    for (const entry of npc.knowledge) {
      refs.facts.add(entry.factId);
      if (entry.coverFactId) refs.facts.add(entry.coverFactId);
      collectCondition(entry.revealRequires, refs);
    }
  }

  for (const scene of scenario.investigation.scenes) {
    collectCondition(scene.entryRequires, refs);
    collectEffect(scene.onEnter, refs);
    for (const action of scene.actions) {
      collectCondition(action.requires, refs);
      collectEffect(action.effect, refs);
    }
    for (const check of scene.checks) {
      collectCondition(check.requires, refs);
      collectEffect(check.onSuccess, refs);
      if (check.onFailure.kind === 'effect') {
        collectEffect(check.onFailure.effect, refs);
      }
    }
    for (const block of scene.blocks) {
      for (const id of block.referencedFactIds) refs.facts.add(id);
      for (const id of block.referencedItemIds) refs.items.add(id);
    }
    for (const encounter of scene.encounterModules ?? []) {
      for (const gimmick of encounter.gimmicks) {
        collectCondition(gimmick.triggerRequires, refs);
        collectEffect(gimmick.effect, refs);
      }
      for (const outcome of encounter.resolutionOutcomes) {
        collectCondition(outcome.requires, refs);
        collectEffect(outcome.effect, refs);
      }
    }
  }

  for (const ending of scenario.investigation.endings) {
    collectCondition(ending.requires, refs);
  }

  const diagnostics: Diagnostic[] = [];

  for (const fact of scenario.investigation.facts) {
    if (!refs.facts.has(fact.id) && !fact.tags.includes('flavor')) {
      diagnostics.push({
        id: `unused_fact_${fact.id}`,
        code: 'unused_fact',
        category: 'unused',
        severity: 'info',
        message: `事実「${fact.title}」(${fact.id}) がシナリオ内のどこからも参照されていません。`,
        fixHint:
          '不要なら削除するか、意図的なフレーバー情報なら tags に "flavor" を付与してください。',
        target: { kind: 'fact', factId: fact.id },
      });
    }
  }

  for (const flag of scenario.investigation.flags) {
    if (!refs.flags.has(flag.id) && !flag.tags.includes('flavor')) {
      diagnostics.push({
        id: `unused_flag_${flag.id}`,
        code: 'unused_flag',
        category: 'unused',
        severity: 'info',
        message: `フラグ ${flag.id} がシナリオ内のどこからも参照されていません。`,
        fixHint:
          '不要なら削除するか、意図的な記録用フラグなら tags に "flavor" を付与してください。',
        target: { kind: 'flag', flagId: flag.id },
      });
    }
  }

  for (const item of scenario.investigation.items) {
    if (!refs.items.has(item.id) && !item.tags.includes('flavor')) {
      diagnostics.push({
        id: `unused_item_${item.id}`,
        code: 'unused_item',
        category: 'unused',
        severity: 'info',
        message: `アイテム「${item.name}」(${item.id}) がシナリオ内のどこからも参照されていません。`,
        fixHint:
          '入手または使用経路を設定するか、フレーバー小物なら tags に "flavor" を付与してください。',
        target: { kind: 'item', itemId: item.id },
      });
    }
  }

  return diagnostics;
}
