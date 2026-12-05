import { evaluateCondition, type Diagnostic, type ScenarioIR } from '@scenom/ir';
import type { ReachabilityResult } from './reachability.js';

export function checkEpistemicConsistency(
  scenario: ScenarioIR,
  reachability: ReachabilityResult,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const npcById = new Map(scenario.investigation.npcs.map((npc) => [npc.id, npc]));

  for (const scene of scenario.investigation.scenes) {
    const statesInScene = reachability.statesAtScene.get(scene.id) ?? [];

    for (const block of scene.blocks) {
      if (block.kind !== 'dialogue' || !block.speakerNpcId) {
        continue;
      }

      const npc = npcById.get(block.speakerNpcId);
      if (!npc) {
        continue;
      }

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
          message: `不在（unavailable）状態の NPC「${npc.name}」がブロック ${block.blockId} で発言しています。`,
          fixHint: `発言ブロックを ${npc.id} の退場前シーンへ移動するか、話者を別 NPC または記録媒体へ変更してください。`,
          target: { kind: 'block', sceneId: scene.id, blockId: block.blockId },
        });
      }

      const knowledgeByFactId = new Map(npc.knowledge.map((entry) => [entry.factId, entry]));

      for (const factId of block.referencedFactIds) {
        const entry = knowledgeByFactId.get(factId);
        if (!entry) {
          continue;
        }

        if (entry.knowledge === 'unaware') {
          diagnostics.push({
            id: `epistemic_unaware_${block.blockId}_${factId}`,
            code: 'unaware_fact_spoken',
            category: 'consistency',
            severity: 'warning',
            message: `NPC「${npc.name}」は ${factId} を知らない（unaware）設定ですが、ブロック ${block.blockId} で参照しています。`,
            fixHint: `意図的な推測描写でなければ、${npc.id} の knowledge を更新するか本文から ${factId} への言及を外してください。`,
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
            message: `NPC「${npc.name}」は ${factId} を誤認（believes_false）している設定ですが、ブロック ${block.blockId} で参照しています。`,
            fixHint: `誤認している前提と発言内容が矛盾しないか確認してください。`,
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
            message: `NPC「${npc.name}」は ${factId} を隠蔽（withholds）中ですが、開示条件を満たせない場面で言及しています。`,
            fixHint: `開示条件を満たした後のシーンへ発言を移すか、うっかり漏洩する演出なら承認理由を記録してください。`,
            target: { kind: 'block', sceneId: scene.id, blockId: block.blockId },
          });
        } else if (entry.disclosure === 'lies' && !revealSatisfiable) {
          diagnostics.push({
            id: `epistemic_lying_${block.blockId}_${factId}`,
            code: 'lying_truth_leaked',
            category: 'consistency',
            severity: 'warning',
            message: `NPC「${npc.name}」は ${factId} に対し偽事実（${entry.coverFactId ?? '未設定'}）を語る設定ですが、開示条件未達の場面で真実に言及しています。`,
            fixHint: `ブロックの参照を coverFactId に切り替えるか、追及後の開示シーンへ移動してください。`,
            target: { kind: 'block', sceneId: scene.id, blockId: block.blockId },
          });
        }
      }
    }
  }

  return diagnostics;
}
