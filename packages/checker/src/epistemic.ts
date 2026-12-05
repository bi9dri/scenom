import { evaluateCondition, type Diagnostic, type ScenarioIR } from '@scenom/ir';
import type { ReachabilityResult } from './reachability.js';

export function checkEpistemicConsistency(
  scenario: ScenarioIR,
  reachability: ReachabilityResult,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const npcById = new Map(scenario.investigation.npcs.map((npc) => [npc.id, npc]));
  const factTitleById = new Map(scenario.investigation.facts.map((fact) => [fact.id, fact.title]));

  for (const scene of scenario.investigation.scenes) {
    const statesInScene = reachability.statesAtScene.get(scene.id) ?? [];

    for (const [blockIndex, block] of scene.blocks.entries()) {
      if (block.kind !== 'dialogue' || !block.speakerNpcId) {
        continue;
      }

      const npc = npcById.get(block.speakerNpcId);
      if (!npc) {
        continue;
      }

      const blockPos = `「${scene.title}」段落 #${blockIndex + 1}`;
      const isAlwaysUnavailable =
        statesInScene.length > 0
          ? statesInScene.every((state) => state.npcStatuses.get(npc.id) === 'unavailable')
          : npc.initialStatus === 'unavailable';

      if (isAlwaysUnavailable) {
        diagnostics.push({
          id: `epistemic_unavailable_${block.blockId}`,
          code: 'speaker_unavailable',
          category: 'consistency',
          severity: 'error',
          message: `不在・退場状態の NPC「${npc.name}」が${blockPos}で発言しています。`,
          fixHint: `発言段落を「${npc.name}」の退場前シーンへ移動するか、話者を別 NPC または記録媒体へ変更してください。`,
          target: { kind: 'block', sceneId: scene.id, blockId: block.blockId },
        });
      }

      const knowledgeByFactId = new Map(npc.knowledge.map((entry) => [entry.factId, entry]));

      for (const factId of block.referencedFactIds) {
        const entry = knowledgeByFactId.get(factId);
        if (!entry) {
          continue;
        }
        const factTitle = factTitleById.get(factId) ?? '対象情報';

        if (entry.knowledge === 'unaware') {
          diagnostics.push({
            id: `epistemic_unaware_${block.blockId}_${factId}`,
            code: 'unaware_fact_spoken',
            category: 'consistency',
            severity: 'warning',
            message: `NPC「${npc.name}」は「${factTitle}」を知らない設定ですが、${blockPos}で言及しています。`,
            fixHint: `意図的な推測描写でなければ、「${npc.name}」の把握情報を更新するか本文から言及を外してください。`,
            target: { kind: 'block', sceneId: scene.id, blockId: block.blockId },
          });
          continue;
        }

        if (entry.knowledge === 'believes_false') {
          diagnostics.push({
            id: `epistemic_false_belief_${block.blockId}_${factId}`,
            code: 'believes_false_speaks_truth',
            category: 'consistency',
            severity: 'warning',
            message: `NPC「${npc.name}」は「${factTitle}」を誤認している設定ですが、${blockPos}で言及しています。`,
            fixHint: '誤認している前提と発言内容が矛盾しないか確認してください。',
            target: { kind: 'block', sceneId: scene.id, blockId: block.blockId },
          });
          continue;
        }

        const revealRequires = entry.revealRequires;
        const revealSatisfiable =
          revealRequires !== undefined &&
          statesInScene.some(
            (state) =>
              state.npcStatuses.get(npc.id) === 'active' &&
              evaluateCondition(revealRequires, state),
          );

        if (entry.disclosure === 'withholds' && !revealSatisfiable) {
          diagnostics.push({
            id: `epistemic_withheld_${block.blockId}_${factId}`,
            code: 'withheld_fact_leaked',
            category: 'consistency',
            severity: 'warning',
            message: `NPC「${npc.name}」は「${factTitle}」を伏せている設定ですが、開示条件を満たせない場面（${blockPos}）で言及しています。`,
            fixHint:
              '開示条件を満たした後のシーンへ発言を移すか、意図的な漏洩演出なら承認理由を記録してください。',
            target: { kind: 'block', sceneId: scene.id, blockId: block.blockId },
          });
        } else if (entry.disclosure === 'lies' && !revealSatisfiable) {
          const coverTitle = entry.coverFactId
            ? (factTitleById.get(entry.coverFactId) ?? '偽情報')
            : '未設定';
          diagnostics.push({
            id: `epistemic_lying_${block.blockId}_${factId}`,
            code: 'lying_truth_leaked',
            category: 'consistency',
            severity: 'warning',
            message: `NPC「${npc.name}」は「${factTitle}」に対し偽情報「${coverTitle}」を語る設定ですが、開示条件未達の場面（${blockPos}）で真相に言及しています。`,
            fixHint:
              '本文の参照を偽情報へ切り替えるか、追及後の開示シーンへ発言を移動してください。',
            target: { kind: 'block', sceneId: scene.id, blockId: block.blockId },
          });
        }
      }
    }
  }

  return diagnostics;
}
