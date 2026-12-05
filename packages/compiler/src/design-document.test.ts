import type { Diagnostic } from '@scenom/ir';
import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import { compileDesignDocument } from './index.js';

describe('compileDesignDocument', () => {
  it('compiles rationale from decision gates, structure summary, checklist, and open comments', () => {
    const diagnostics: Diagnostic[] = [
      {
        id: 'd_1',
        code: 'unbound_check_intent',
        category: 'binding',
        severity: 'warning',
        message: 'chk_force_wedge is not bound.',
        fixHint: 'Assign a capability in the private profile.',
        target: { kind: 'check', sceneId: 'scene_belfry', checkIntentId: 'chk_force_wedge' },
      },
      {
        id: 'd_2',
        code: 'single_check_failure_locks_ending',
        category: 'reachability',
        severity: 'warning',
        message: 'Failure locks ending.',
        target: { kind: 'ending', endingId: 'end_dawn_chime' },
        suppression: {
          reason: 'Intentional dramatic climax branch.',
          acceptedAt: '2026-12-05T00:00:00.000Z',
        },
      },
    ];

    const doc = compileDesignDocument(minimalOpenInvestigation, diagnostics);

    expect(doc.title).toBe('Silent Belfry');
    expect(doc.counts).toEqual({ error: 0, warning: 2, info: 0 });
    expect(doc.markdown).toContain('# Silent Belfry — 設計書・検証チェックシート');
    expect(doc.markdown).toContain('Resonant counterweight seal');
    expect(doc.markdown).toContain(
      'Connects exploration items directly to climax encounter options.',
    );
    expect(doc.markdown).toContain('- [ ] **[WARNING]** `binding/unbound_check_intent`');
    expect(doc.markdown).toContain('Assign a capability in the private profile.');
    expect(doc.markdown).toContain(
      '- [x] **[WARNING]** `reachability/single_check_failure_locks_ending`',
    );
    expect(doc.markdown).toContain('Intentional dramatic climax branch.');
    expect(doc.markdown).toContain('Make the eerie stillness of the snow stand out a bit more.');
  });

  it('includes handout, NPC deception, customDirection fallback, and clean pass checklist when diagnostics are empty', () => {
    const scenario = JSON.parse(
      JSON.stringify(handoutSecretsInvestigation),
    ) as typeof handoutSecretsInvestigation;
    scenario.decisionGates.push({
      id: 'gate_custom',
      stage: 'tone',
      prompt: 'Choose the pacing rhythm.',
      options: [
        {
          id: 'opt_fast',
          label: 'Fast thriller',
          summary: 'High tempo confrontation.',
          tradeoffs: ['Less breathing room for intrigue'],
        },
      ],
      selectedOptionId: null,
      customDirection: 'Slow-burn paranoid chamber piece',
      rationale: 'Fits the two-handout secret premise.',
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
          body: 'Already resolved note.',
          createdAt: '2026-12-05T00:00:00.000Z',
        },
      ],
    });

    const doc = compileDesignDocument(scenario, []);

    expect(doc.counts).toEqual({ error: 0, warning: 0, info: 0 });
    expect(doc.markdown).toContain('HO1: External Auditor');
    expect(doc.markdown).toContain('Archivist Kurosawa');
    expect(doc.markdown).toContain('fact_decoy_alibi');
    expect(doc.markdown).toContain('Slow-burn paranoid chamber piece');
    expect(doc.markdown).toContain('- [x] 検出された構造エラー・警告はありません。');
    expect(doc.markdown).toContain('未解決の差し戻しコメントはありません。');
    expect(doc.markdown).not.toContain('Already resolved note.');
  });
});
