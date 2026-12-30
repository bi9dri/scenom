import type { Diagnostic, DiagnosticSeverity, Npc, ScenarioIR, Viewer } from '@scenom/ir';

export interface DesignDocumentArtifact {
  readonly title: string;
  readonly counts: {
    readonly error: number;
    readonly warning: number;
    readonly info: number;
  };
  readonly markdown: string;
}

function severityLabel(severity: DiagnosticSeverity): string {
  switch (severity) {
    case 'error':
      return 'エラー';
    case 'warning':
      return '警告';
    case 'info':
      return '情報';
  }
}

function categoryLabel(category: Diagnostic['category']): string {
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

function stageLabel(stage: string): string {
  switch (stage) {
    case 'premise':
      return '前提・構造';
    case 'tone':
      return '雰囲気・テンポ';
    case 'structure':
      return '展開構成';
    case 'handouts':
      return 'ハンドアウト';
    case 'climax':
      return '終盤設計';
    case 'revision':
      return '改訂判断';
    default:
      return stage;
  }
}

function npcStatusLabel(status: Npc['initialStatus']): string {
  return status === 'active' ? '登場中' : '不在・退場';
}

function knowledgeLabel(state: Npc['knowledge'][number]['knowledge']): string {
  switch (state) {
    case 'knows_truth':
      return '真相を把握';
    case 'believes_false':
      return '誤認している';
    case 'unaware':
      return '知らない';
  }
}

function disclosureLabel(policy: Npc['knowledge'][number]['disclosure']): string {
  switch (policy) {
    case 'open':
      return '正直に話す';
    case 'withholds':
      return '伏せている';
    case 'lies':
      return '嘘をつく';
  }
}

export function compileDesignDocument(
  scenario: ScenarioIR,
  diagnostics: readonly Diagnostic[] = [],
  viewer: Viewer = { role: 'gm' },
): DesignDocumentArtifact {
  const revisionNumber = scenario.revisionId.replace(/^rev_0*/, '') || '1';

  if (viewer.role !== 'gm') {
    const publicLines: string[] = [
      `# ${scenario.title} — 設計書・検証チェックシート`,
      '',
      `- 版数：第 ${revisionNumber} 版`,
      '',
      '## 1. 概要・事前案内',
      '',
      `> ${scenario.preplay.trailer}`,
      '',
      scenario.preplay.summary,
      '',
    ];

    if (scenario.preplay.characterCreationNotes.length > 0) {
      publicLines.push('### キャラクター作成の前提・注意事項', '');
      for (const note of scenario.preplay.characterCreationNotes) {
        publicLines.push(`- ${note}`);
      }
      publicLines.push('');
    }

    if (scenario.investigation.handouts.length > 0) {
      publicLines.push('### ハンドアウト構成', '');
      for (const handout of scenario.investigation.handouts) {
        publicLines.push(`- **${handout.title}**：${handout.publicSummary}`);
      }
      publicLines.push('');
    }

    publicLines.push(
      '設計判断履歴・NPC 知識マトリクス・エンディング分岐・検証チェックシート・差し戻しコメントは GM 視点に切り替えると表示されます。',
    );

    return {
      title: scenario.title,
      counts: { error: 0, warning: 0, info: 0 },
      markdown: publicLines.join('\n'),
    };
  }

  const counts = { error: 0, warning: 0, info: 0 };
  for (const diag of diagnostics) {
    counts[diag.severity] += 1;
  }

  const factTitleById = new Map(scenario.investigation.facts.map((fact) => [fact.id, fact.title]));
  const handoutTitleById = new Map(
    scenario.investigation.handouts.map((handout) => [handout.id, handout.title]),
  );
  const sceneTitleById = new Map(
    scenario.investigation.scenes.map((scene) => [scene.id, scene.title]),
  );
  const blockNumberById = new Map<string, number>();
  for (const scene of scenario.investigation.scenes) {
    scene.blocks.forEach((block, index) => {
      blockNumberById.set(block.blockId, index + 1);
    });
  }

  const lines: string[] = [
    `# ${scenario.title} — 設計書・検証チェックシート`,
    '',
    `- 版数：第 ${revisionNumber} 版`,
    `- 検証サマリ：エラー ${counts.error} 件 / 警告 ${counts.warning} 件 / 情報 ${counts.info} 件`,
    '',
    '## 1. 概要・事前案内',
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
    lines.push('記録された設計判断はまだありません。', '');
  } else {
    for (const gate of scenario.decisionGates) {
      const selected = gate.options.find((opt) => opt.id === gate.selectedOptionId);
      lines.push(`### 【${stageLabel(gate.stage)}】${gate.prompt}`, '');
      lines.push(`- 採用案：${selected ? selected.label : (gate.customDirection ?? '未選択')}`);
      lines.push(`- 決定理由：${gate.rationale}`);
      if (selected && selected.tradeoffs.length > 0) {
        lines.push(`- トレードオフ：${selected.tradeoffs.join(' / ')}`);
      }
      lines.push('');
    }
  }

  lines.push('## 3. 構造サマリ', '');
  lines.push(
    `- シーン数：${scenario.investigation.scenes.length} / エンディング数：${scenario.investigation.endings.length} / HO数：${scenario.investigation.handouts.length} / NPC数：${scenario.investigation.npcs.length}`,
    '',
  );

  if (scenario.investigation.handouts.length > 0) {
    lines.push('### ハンドアウト構成', '');
    for (const handout of scenario.investigation.handouts) {
      lines.push(`- **${handout.title}**：${handout.publicSummary}`);
    }
    lines.push('');
  }

  if (scenario.investigation.npcs.length > 0) {
    lines.push('### NPC 知識・開示マトリクス', '');
    for (const npc of scenario.investigation.npcs) {
      lines.push(`- **${npc.name}**（初期状態：${npcStatusLabel(npc.initialStatus)}）`);
      for (const entry of npc.knowledge) {
        const factTitle = factTitleById.get(entry.factId) ?? '未登録の事実';
        const coverTitle = entry.coverFactId
          ? ` → 偽情報「${factTitleById.get(entry.coverFactId) ?? '未登録の事実'}」`
          : '';
        lines.push(
          `  - ${factTitle}：把握＝${knowledgeLabel(entry.knowledge)} / 開示＝${disclosureLabel(entry.disclosure)}${coverTitle}`,
        );
      }
    }
    lines.push('');
  }

  lines.push('### エンディング分岐', '');
  for (const ending of scenario.investigation.endings) {
    const scopeLabel =
      ending.scope.kind === 'global'
        ? '全体'
        : `個別（${handoutTitleById.get(ending.scope.handoutId) ?? '対象HO'}）`;
    lines.push(`- **${ending.title}**（${scopeLabel}）：${ending.summaryMarkdown}`);
  }
  lines.push('');

  lines.push('## 4. 決定論的検証チェックシート（何をどう確認したか）', '');
  if (diagnostics.length === 0) {
    lines.push('- [x] 検出された構造エラー・警告はありません。', '');
  } else {
    for (const diag of diagnostics) {
      const box = diag.suppression ? '[x]' : '[ ]';
      lines.push(
        `- ${box} **【${severityLabel(diag.severity)}・${categoryLabel(diag.category)}】** ${diag.message}`,
      );
      if (diag.fixHint) {
        lines.push(`  - 修正ヒント：${diag.fixHint}`);
      }
      if (diag.suppression) {
        lines.push(`  - 人間承認理由：${diag.suppression.reason}`);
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
      const sceneTitle = sceneTitleById.get(thread.sceneId) ?? '対象シーン';
      const blockNumber = blockNumberById.get(thread.blockId);
      const locationLabel = blockNumber ? `${sceneTitle}・段落 #${blockNumber}` : sceneTitle;
      lines.push(`- ${locationLabel}：${latest ? latest.body : ''}`);
    }
  }

  return {
    title: scenario.title,
    counts,
    markdown: lines.join('\n'),
  };
}
