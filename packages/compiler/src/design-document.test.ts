import type { Diagnostic } from '@scenom/ir';
import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import { compileDesignDocument } from './index.js';

describe('compileDesignDocument', () => {
  it('compiles rationale from decision gates, structure summary, checklist, and open comments in Japanese', () => {
    const diagnostics: Diagnostic[] = [
      {
        id: 'd_1',
        code: 'unbound_check_intent',
        category: 'binding',
        severity: 'warning',
        message:
          '判定「音圧に抗いながら銀のくさびを力ずくで引き抜く」が能力プロファイルに未割当です。',
        fixHint: '能力プロファイルタブで対応する能力を割り当ててください。',
        target: { kind: 'check', sceneId: 'scene_belfry', checkIntentId: 'chk_force_wedge' },
      },
      {
        id: 'd_2',
        code: 'single_check_failure_locks_ending',
        category: 'reachability',
        severity: 'warning',
        message: '単一判定の失敗でエンディングが到達不能になります。',
        target: { kind: 'ending', endingId: 'end_dawn_chime' },
        suppression: {
          reason: 'クライマックスの意図的な分岐として承認済み。',
          acceptedAt: '2026-12-05T00:00:00.000Z',
        },
      },
    ];

    const doc = compileDesignDocument(minimalOpenInvestigation, diagnostics);

    expect(doc.title).toBe('鳴らない鐘楼');
    expect(doc.counts).toEqual({ error: 0, warning: 2, info: 0 });
    expect(doc.markdown).toContain('# 鳴らない鐘楼 — 設計書・検証チェックシート');
    expect(doc.markdown).toContain('共鳴障壁と音叉による解除ギミック');
    expect(doc.markdown).toContain(
      '探索で手に入れたアイテムが終盤の展開へ直接つながる手触りを重視した。',
    );
    expect(doc.markdown).toContain('- [ ] **【警告・能力割当】**');
    expect(doc.markdown).toContain('能力プロファイルタブで対応する能力を割り当ててください。');
    expect(doc.markdown).toContain('- [x] **【警告・到達性】**');
    expect(doc.markdown).toContain('クライマックスの意図的な分岐として承認済み。');
    expect(doc.markdown).toContain('雪の夜の不気味な静けさがもう少し際立つ描写にしたい。');
    expect(doc.markdown).not.toMatch(/Scenario ID|Revision:|Archetype:|Error |Warning |Info /);
  });

  it('includes handout, NPC deception, customDirection fallback, and clean pass checklist when diagnostics are empty', () => {
    const scenario = JSON.parse(
      JSON.stringify(handoutSecretsInvestigation),
    ) as typeof handoutSecretsInvestigation;
    scenario.decisionGates.push({
      id: 'gate_custom',
      stage: 'tone',
      prompt: '全体のテンポを選ぶ',
      options: [
        {
          id: 'opt_fast',
          label: '高速サスペンス',
          summary: '矢継ぎ早に展開する構成。',
          tradeoffs: ['心理戦の余白が減る'],
        },
      ],
      selectedOptionId: null,
      customDirection: '静かな疑心暗鬼の密室劇',
      rationale: '秘匿二人の対立構造に合致する。',
      decidedAt: '2026-12-05T00:00:00.000Z',
    });
    scenario.reviewThreads.push({
      id: 'th_done',
      sceneId: 'scene_reading_room',
      blockId: 'blk_reading_public',
      revisionId: 'rev_0001',
      status: 'resolved',
      comments: [
        {
          id: 'c_done',
          author: 'human',
          body: '解決済みコメント。',
          createdAt: '2026-12-05T00:00:00.000Z',
        },
      ],
    });

    const doc = compileDesignDocument(scenario, []);

    expect(doc.counts).toEqual({ error: 0, warning: 0, info: 0 });
    expect(doc.markdown).toContain('HO1：外部監査人');
    expect(doc.markdown).toContain('司書・黒澤');
    expect(doc.markdown).toContain('漏電火災という弁明');
    expect(doc.markdown).toContain('静かな疑心暗鬼の密室劇');
    expect(doc.markdown).toContain('- [x] 検出された構造エラー・警告はありません。');
    expect(doc.markdown).toContain('未解決の差し戻しコメントはありません。');
    expect(doc.markdown).not.toContain('解決済みコメント。');
  });

  it('omits GM-only rationale, NPC knowledge, endings, diagnostics, and comments for PL and HO viewers', () => {
    const diagnostics: Diagnostic[] = [
      {
        id: 'd_check',
        code: 'unbound_check_intent',
        category: 'binding',
        severity: 'warning',
        message: '判定「焦げた余白メモに書かれた監査用略号を読み解く」が未割当です。',
        target: {
          kind: 'check',
          sceneId: 'scene_reading_room',
          checkIntentId: 'chk_read_margin_note',
        },
      },
      {
        id: 'd_ending',
        code: 'single_check_failure_locks_ending',
        category: 'reachability',
        severity: 'warning',
        message: 'エンディング「監査人の極秘追伸」が到達不能になる可能性があります。',
        target: { kind: 'ending', endingId: 'end_ho1_quiet_report' },
      },
    ];

    const openDocPl = compileDesignDocument(minimalOpenInvestigation, diagnostics, {
      role: 'player',
    });
    expect(openDocPl.counts).toEqual({ error: 0, warning: 0, info: 0 });
    expect(openDocPl.markdown).toContain(minimalOpenInvestigation.preplay.trailer);
    expect(openDocPl.markdown).toContain('GM 視点に切り替えると表示されます');
    expect(openDocPl.markdown).not.toContain('共鳴障壁と音叉による解除ギミック');
    expect(openDocPl.markdown).not.toContain('NPC 知識・開示マトリクス');
    expect(openDocPl.markdown).not.toContain('夜明けの鐘が鳴る');
    expect(openDocPl.markdown).not.toContain('焦げた余白メモに書かれた監査用略号を読み解く');
    expect(openDocPl.markdown).not.toContain(
      '雪の夜の不気味な静けさがもう少し際立つ描写にしたい。',
    );

    for (const viewer of [
      { role: 'player' as const },
      { role: 'player' as const, handoutId: 'ho_1' },
      { role: 'player' as const, handoutId: 'ho_2' },
    ]) {
      const hoDoc = compileDesignDocument(handoutSecretsInvestigation, diagnostics, viewer);
      expect(hoDoc.counts).toEqual({ error: 0, warning: 0, info: 0 });
      expect(hoDoc.markdown).toContain('HO1：外部監査人');
      expect(hoDoc.markdown).toContain('HO2：夜間警備担当');
      expect(hoDoc.markdown).toContain('GM 視点に切り替えると表示されます');
      expect(hoDoc.markdown).not.toContain('NPC 知識・開示マトリクス');
      expect(hoDoc.markdown).not.toContain('司書・黒澤');
      expect(hoDoc.markdown).not.toContain('司書が隠した台帳');
      expect(hoDoc.markdown).not.toContain('漏電火災という弁明');
      expect(hoDoc.markdown).not.toContain('台帳の回収');
      expect(hoDoc.markdown).not.toContain('監査人の極秘追伸');
      expect(hoDoc.markdown).not.toContain('焦げた余白メモに書かれた監査用略号を読み解く');
    }
  });
});
