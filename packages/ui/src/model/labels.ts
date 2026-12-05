import type {
  CheckIntent,
  ConditionExpr,
  Diagnostic,
  DiagnosticSeverity,
  EncounterModule,
  NarrativeBlock,
  Npc,
  ScenarioIR,
  Scene,
} from '@scenom/ir';

export interface IntentDomainChoice {
  readonly id: string;
  readonly label: string;
}

export const STANDARD_INTENT_DOMAINS: readonly IntentDomainChoice[] = [
  { id: 'perception.visual', label: '観察・視覚' },
  { id: 'perception.auditory', label: '聴覚・気配察知' },
  { id: 'investigation.search', label: '探索・捜索' },
  { id: 'analysis.document', label: '文書・解読' },
  { id: 'physical.athletics', label: '身体・筋力' },
  { id: 'social.persuasion', label: '交渉・説得' },
  { id: 'knowledge.lore', label: '知識・伝承' },
  { id: 'stealth.infiltration', label: '隠密・潜入' },
];

const INTENT_DOMAIN_LABELS = new Map<string, string>(
  STANDARD_INTENT_DOMAINS.map((choice) => [choice.id, choice.label]),
);

export function formatIntentDomain(domain: string): string {
  return INTENT_DOMAIN_LABELS.get(domain) ?? '汎用判定';
}

export function formatSceneTrigger(trigger: Scene['trigger']): string {
  return trigger === 'forced' ? '強制イベント' : '任意探索';
}

export function formatDifficultyBand(band: CheckIntent['difficultyBand']): string {
  switch (band) {
    case 'routine':
      return '易';
    case 'standard':
      return '標準';
    case 'hard':
      return '難';
    case 'extreme':
      return '極難';
  }
}

export function formatEncounterKind(kind: EncounterModule['kind']): string {
  switch (kind) {
    case 'combat':
      return '戦闘';
    case 'chase':
      return '追跡・逃走';
    case 'ritual':
      return '儀式・解呪';
    case 'custom':
      return '特殊場面';
  }
}

export function formatNpcStatus(status: Npc['initialStatus']): string {
  return status === 'active' ? '登場中' : '不在・退場';
}

export function formatKnowledgeState(state: Npc['knowledge'][number]['knowledge']): string {
  switch (state) {
    case 'knows_truth':
      return '真相を把握';
    case 'believes_false':
      return '誤認している';
    case 'unaware':
      return '知らない';
  }
}

export function formatDisclosurePolicy(policy: Npc['knowledge'][number]['disclosure']): string {
  switch (policy) {
    case 'open':
      return '正直に話す';
    case 'withholds':
      return '伏せている';
    case 'lies':
      return '嘘をつく';
  }
}

export function formatDiagnosticSeverity(severity: DiagnosticSeverity): string {
  switch (severity) {
    case 'error':
      return 'エラー';
    case 'warning':
      return '警告';
    case 'info':
      return '情報';
  }
}

export function formatDiagnosticCategory(category: Diagnostic['category']): string {
  switch (category) {
    case 'reachability':
      return '到達性';
    case 'consistency':
      return '整合性';
    case 'spotlight':
      return '活躍配分';
    case 'binding':
      return '能力割当';
    case 'unused':
      return '未使用要素';
  }
}

export function formatBlockKind(kind: NarrativeBlock['kind']): string {
  switch (kind) {
    case 'read_aloud':
      return '描写（読み上げ）';
    case 'gm_note':
      return 'GMメモ';
    case 'dialogue':
      return 'NPC発言';
    case 'outcome':
      return '結果描写';
    case 'secret_handout':
      return '追加秘匿';
  }
}

export function formatFactTitle(scenario: ScenarioIR, factId: string): string {
  return scenario.investigation.facts.find((fact) => fact.id === factId)?.title ?? '未登録の事実';
}

export function formatFlagDescription(scenario: ScenarioIR, flagId: string): string {
  return (
    scenario.investigation.flags.find((flag) => flag.id === flagId)?.description ?? '未登録の条件'
  );
}

export function formatItemName(scenario: ScenarioIR, itemId: string): string {
  return (
    scenario.investigation.items.find((item) => item.id === itemId)?.name ?? '未登録のアイテム'
  );
}

export function formatSceneTitle(scenario: ScenarioIR, sceneId: string): string {
  return (
    scenario.investigation.scenes.find((scene) => scene.id === sceneId)?.title ?? '未登録のシーン'
  );
}

export function formatNpcName(scenario: ScenarioIR, npcId: string): string {
  return scenario.investigation.npcs.find((npc) => npc.id === npcId)?.name ?? '未登録のNPC';
}

export function formatHandoutTitle(scenario: ScenarioIR, handoutId: string): string {
  return (
    scenario.investigation.handouts.find((handout) => handout.id === handoutId)?.title ?? '対象HO'
  );
}

export function formatBlockLabel(scenario: ScenarioIR, blockId: string): string {
  for (const scene of scenario.investigation.scenes) {
    const index = scene.blocks.findIndex((block) => block.blockId === blockId);
    if (index !== -1) {
      const block = scene.blocks[index];
      if (block) {
        return `${formatBlockKind(block.kind)} #${index + 1}`;
      }
    }
  }
  return '選択ブロック';
}

export function formatConditionHuman(expr: ConditionExpr, scenario: ScenarioIR): string {
  switch (expr.kind) {
    case 'always':
      return '常時';
    case 'hasFact':
      return `事実「${formatFactTitle(scenario, expr.factId)}」を入手済み`;
    case 'hasFlag':
      return `「${formatFlagDescription(scenario, expr.flagId)}」`;
    case 'hasItem':
      return `アイテム「${formatItemName(scenario, expr.itemId)}」を所持`;
    case 'visitedScene':
      return `シーン「${formatSceneTitle(scenario, expr.sceneId)}」を訪問済み`;
    case 'npcStatusIs':
      return `${formatNpcName(scenario, expr.npcId)}が${formatNpcStatus(expr.status)}`;
    case 'allOf':
      return expr.conditions.map((child) => formatConditionHuman(child, scenario)).join(' かつ ');
    case 'anyOf':
      return expr.conditions.map((child) => formatConditionHuman(child, scenario)).join(' または ');
    case 'not':
      return `${formatConditionHuman(expr.condition, scenario)}ではない`;
  }
}
