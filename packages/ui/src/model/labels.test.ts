import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import {
  formatBlockLabel,
  formatConditionHuman,
  formatDiagnosticCategory,
  formatDiagnosticSeverity,
  formatDifficultyBand,
  formatDisclosurePolicy,
  formatEncounterKind,
  formatIntentDomain,
  formatKnowledgeState,
  formatNpcStatus,
  formatSceneTrigger,
} from './labels.js';

describe('Japanese UI label formatters', () => {
  it('translates all IR enums and standard intent domains into natural Japanese without raw tokens', () => {
    expect(formatSceneTrigger('optional')).toBe('任意探索');
    expect(formatSceneTrigger('forced')).toBe('強制イベント');

    expect(formatDifficultyBand('routine')).toBe('易');
    expect(formatDifficultyBand('standard')).toBe('標準');
    expect(formatDifficultyBand('hard')).toBe('難');
    expect(formatDifficultyBand('extreme')).toBe('極難');

    expect(formatEncounterKind('combat')).toBe('戦闘');
    expect(formatEncounterKind('chase')).toBe('追跡・逃走');
    expect(formatEncounterKind('ritual')).toBe('儀式・解呪');
    expect(formatEncounterKind('custom')).toBe('特殊場面');

    expect(formatIntentDomain('perception.visual')).toBe('観察・視覚');
    expect(formatIntentDomain('physical.athletics')).toBe('身体・筋力');
    expect(formatIntentDomain('analysis.document')).toBe('文書・解読');
    expect(formatIntentDomain('custom.unknown')).toBe('汎用判定');

    expect(formatNpcStatus('active')).toBe('登場中');
    expect(formatNpcStatus('unavailable')).toBe('不在・退場');

    expect(formatKnowledgeState('knows_truth')).toBe('真相を把握');
    expect(formatKnowledgeState('believes_false')).toBe('誤認している');
    expect(formatKnowledgeState('unaware')).toBe('知らない');

    expect(formatDisclosurePolicy('open')).toBe('正直に話す');
    expect(formatDisclosurePolicy('withholds')).toBe('伏せている');
    expect(formatDisclosurePolicy('lies')).toBe('嘘をつく');

    expect(formatDiagnosticSeverity('error')).toBe('エラー');
    expect(formatDiagnosticSeverity('warning')).toBe('警告');
    expect(formatDiagnosticSeverity('info')).toBe('情報');

    expect(formatDiagnosticCategory('reachability')).toBe('到達性');
    expect(formatDiagnosticCategory('consistency')).toBe('整合性');
    expect(formatDiagnosticCategory('spotlight')).toBe('活躍配分');
    expect(formatDiagnosticCategory('binding')).toBe('能力割当');
    expect(formatDiagnosticCategory('unused')).toBe('未使用要素');
  });

  it('formats conditions and entity lookups using exact resolved Japanese names instead of raw IDs', () => {
    expect(formatConditionHuman({ kind: 'always' }, minimalOpenInvestigation)).toBe('常時');

    const conditionText = formatConditionHuman(
      {
        kind: 'allOf',
        conditions: [
          { kind: 'hasItem', itemId: 'item_tuning_fork' },
          { kind: 'hasFact', factId: 'fact_resonance_weakness' },
          { kind: 'not', condition: { kind: 'hasFlag', flagId: 'flag_ward_broken' } },
        ],
      },
      minimalOpenInvestigation,
    );

    expect(conditionText).toBe(
      'アイテム「青銅の音叉」を所持 かつ 事実「共鳴障壁の弱点周波数」を入手済み かつ 「鐘楼の共鳴障壁が解除された」ではない',
    );

    const anyOfCondition = formatConditionHuman(
      {
        kind: 'anyOf',
        conditions: [
          { kind: 'visitedScene', sceneId: 'scene_belfry' },
          { kind: 'npcStatusIs', npcId: 'npc_archivist', status: 'unavailable' },
        ],
      },
      handoutSecretsInvestigation,
    );
    expect(anyOfCondition).toContain('未登録のシーン');
    expect(anyOfCondition).toContain('または');
    expect(anyOfCondition).toContain('司書・黒澤が不在・退場');

    expect(
      formatConditionHuman(
        { kind: 'visitedScene', sceneId: 'scene_belfry' },
        minimalOpenInvestigation,
      ),
    ).toBe('シーン「上層鐘楼」を訪問済み');

    expect(formatBlockLabel(minimalOpenInvestigation, 'blk_belfry_gm')).toBe('GMメモ #1');
    expect(formatBlockLabel(minimalOpenInvestigation, 'blk_caretaker_dialogue')).toBe('NPC発言 #2');
    expect(formatBlockLabel(minimalOpenInvestigation, 'blk_unknown')).toBe('選択ブロック');
  });
});
