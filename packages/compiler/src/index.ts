import type { Diagnostic, ScenarioIR } from '@scenom/ir';

export interface DesignDocumentArtifact {
  readonly title: string;
  readonly counts: {
    readonly error: number;
    readonly warning: number;
    readonly info: number;
  };
  readonly markdown: string;
}

export function compileDesignDocument(
  scenario: ScenarioIR,
  diagnostics: readonly Diagnostic[] = [],
): DesignDocumentArtifact {
  const counts = { error: 0, warning: 0, info: 0 };
  for (const diag of diagnostics) {
    counts[diag.severity] += 1;
  }

  const lines: string[] = [
    `# ${scenario.title} — 設計書・検証チェックシート`,
    '',
    `- Scenario ID: \`${scenario.id}\``,
    `- Revision: \`${scenario.revisionId}\``,
    `- Archetype: \`${scenario.archetype}\``,
    `- 検証サマリ: Error ${counts.error} / Warning ${counts.warning} / Info ${counts.info}`,
    '',
    '## 1. 概要・プリプレイ前提',
    '',
    `> ${scenario.preplay.trailer}`,
    '',
    scenario.preplay.summary,
    '',
  ];

  if (scenario.preplay.characterCreationNotes.length > 0) {
    lines.push('### キャラクター作成の前提・注意事項', '');
    for (const note of scenario.preplay.characterCreationNotes) {
      lines.push(`- ${note}`);
    }
    lines.push('');
  }

  lines.push('## 2. 上流の設計判断履歴（なぜそうしたか）', '');
  if (scenario.decisionGates.length === 0) {
    lines.push('記録された選択ゲートはまだありません。', '');
  } else {
    for (const gate of scenario.decisionGates) {
      const selected = gate.options.find((opt) => opt.id === gate.selectedOptionId);
      lines.push(`### [${gate.stage}] ${gate.prompt}`, '');
      lines.push(`- 採用案: ${selected ? selected.label : (gate.customDirection ?? '未選択')}`);
      lines.push(`- 決定理由: ${gate.rationale}`);
      if (selected && selected.tradeoffs.length > 0) {
        lines.push(`- トレードオフ: ${selected.tradeoffs.join(' / ')}`);
      }
      lines.push('');
    }
  }

  lines.push('## 3. 構造サマリ', '');
  lines.push(
    `- シーン数: ${scenario.investigation.scenes.length} / エンディング数: ${scenario.investigation.endings.length} / HO数: ${scenario.investigation.handouts.length} / NPC数: ${scenario.investigation.npcs.length}`,
    '',
  );

  if (scenario.investigation.handouts.length > 0) {
    lines.push('### ハンドアウト構成', '');
    for (const handout of scenario.investigation.handouts) {
      lines.push(`- **${handout.title}** (\`${handout.id}\`): ${handout.publicSummary}`);
    }
    lines.push('');
  }

  if (scenario.investigation.npcs.length > 0) {
    lines.push('### NPC 知識・開示マトリクス', '');
    for (const npc of scenario.investigation.npcs) {
      lines.push(`- **${npc.name}** (\`${npc.id}\`, 初期状態: \`${npc.initialStatus}\`)`);
      for (const entry of npc.knowledge) {
        const cover = entry.coverFactId ? ` → 偽事実 \`${entry.coverFactId}\`` : '';
        lines.push(
          `  - \`${entry.factId}\`: 知識=\`${entry.knowledge}\` / 開示=\`${entry.disclosure}\`${cover}`,
        );
      }
    }
    lines.push('');
  }

  lines.push('### エンディング分岐', '');
  for (const ending of scenario.investigation.endings) {
    const scopeLabel = ending.scope.kind === 'global' ? '全体' : `個別 (${ending.scope.handoutId})`;
    lines.push(
      `- **${ending.title}** (\`${ending.id}\`, ${scopeLabel}): ${ending.summaryMarkdown}`,
    );
  }
  lines.push('');

  lines.push('## 4. 決定論的検証チェックシート（何をどう確認したか）', '');
  if (diagnostics.length === 0) {
    lines.push('- [x] 検出された構造エラー・警告はありません。', '');
  } else {
    for (const diag of diagnostics) {
      const box = diag.suppression ? '[x]' : '[ ]';
      lines.push(
        `- ${box} **[${diag.severity.toUpperCase()}]** \`${diag.category}/${diag.code}\`: ${diag.message}`,
      );
      if (diag.fixHint) {
        lines.push(`  - 修正ヒント: ${diag.fixHint}`);
      }
      if (diag.suppression) {
        lines.push(`  - 人間承認理由: ${diag.suppression.reason}`);
      }
    }
    lines.push('');
  }

  const openThreads = scenario.reviewThreads.filter((thread) => thread.status === 'open');
  lines.push('## 5. 未解決の差し戻しコメント', '');
  if (openThreads.length === 0) {
    lines.push('未解決の差し戻しコメントはありません。');
  } else {
    for (const thread of openThreads) {
      const latest = thread.comments[thread.comments.length - 1];
      lines.push(`- \`${thread.sceneId}/${thread.blockId}\`: ${latest ? latest.body : ''}`);
    }
  }

  return {
    title: scenario.title,
    counts,
    markdown: lines.join('\n'),
  };
}
