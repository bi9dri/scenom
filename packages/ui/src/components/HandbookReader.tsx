import type {
  CapabilityProfile,
  ConditionExpr,
  NarrativeBlock,
  ProfileBinding,
  ReviewThread,
  ScenarioIR,
  Viewer,
} from '@scenom/ir';
import { canView } from '@scenom/ir';
import { useEffect, useRef, useState } from 'react';
import { resolveCheckDisplay } from '../model/profile-view.js';
import { countOpenThreadsByBlock } from '../model/review-threads.js';

export interface HandbookReaderProps {
  readonly scenario: ScenarioIR;
  readonly viewer: Viewer;
  readonly profile?: CapabilityProfile;
  readonly binding?: ProfileBinding;
  readonly reviewThreads: readonly ReviewThread[];
  readonly selectedBlockId: string | null;
  readonly highlightedSceneId?: string | null;
  readonly highlightedBlockId?: string | null;
  readonly highlightedCheckIntentId?: string | null;
  readonly onSelectBlock: (sceneId: string, blockId: string) => void;
}

function formatCondition(expr: ConditionExpr): string {
  switch (expr.kind) {
    case 'always':
      return '常時';
    case 'hasFact':
      return `Fact:${expr.factId}`;
    case 'hasFlag':
      return `Flag:${expr.flagId}`;
    case 'hasItem':
      return `Item:${expr.itemId}`;
    case 'visitedScene':
      return `Scene:${expr.sceneId}`;
    case 'npcStatusIs':
      return `NPC:${expr.npcId}=${expr.status}`;
    case 'allOf':
      return `(${expr.conditions.map(formatCondition).join(' AND ')})`;
    case 'anyOf':
      return `(${expr.conditions.map(formatCondition).join(' OR ')})`;
    case 'not':
      return `NOT(${formatCondition(expr.condition)})`;
  }
}

function blockKindLabel(kind: NarrativeBlock['kind']): string {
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

function visibilityBadge(block: NarrativeBlock): { label: string; className: string } {
  switch (block.visibility.scope) {
    case 'public':
      return { label: '公開', className: 'bg-stone-100 text-stone-700' };
    case 'gm_only':
      return { label: 'GM限定', className: 'bg-amber-100 text-amber-900' };
    case 'handouts':
      return {
        label: `秘匿: ${block.visibility.handoutIds.join(', ')}`,
        className: 'bg-indigo-100 text-indigo-900',
      };
  }
}

export function HandbookReader({
  scenario,
  viewer,
  profile,
  binding,
  reviewThreads,
  selectedBlockId,
  highlightedSceneId,
  highlightedBlockId,
  highlightedCheckIntentId,
  onSelectBlock,
}: HandbookReaderProps) {
  const [copiedBlockId, setCopiedBlockId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openThreadCounts = countOpenThreadsByBlock(reviewThreads);
  const npcNames = new Map(scenario.investigation.npcs.map((npc) => [npc.id, npc.name]));

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const copySecretText = async (blockId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBlockId(blockId);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedBlockId((current) => (current === blockId ? null : current));
      }, 1800);
    } catch {
      setCopiedBlockId(null);
    }
  };

  return (
    <div className="space-y-6">
      {scenario.investigation.scenes.map((scene) => {
        const visibleBlocks = scene.blocks.filter((block) => canView(block.visibility, viewer));
        const isSceneHighlighted = highlightedSceneId === scene.id;

        return (
          <article
            key={scene.id}
            id={`scene-${scene.id}`}
            className={`rounded-xl border bg-white p-6 shadow-xs transition-colors ${
              isSceneHighlighted ? 'border-amber-500 ring-2 ring-amber-200' : 'border-stone-200'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {scene.phaseLabel ? (
                    <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
                      {scene.phaseLabel}
                    </span>
                  ) : null}
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      scene.trigger === 'forced'
                        ? 'bg-rose-100 text-rose-900'
                        : 'bg-sky-100 text-sky-900'
                    }`}
                  >
                    {scene.trigger === 'forced' ? '強制割り込み (forced)' : '任意探索 (optional)'}
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-bold tracking-tight text-stone-900">
                  {scene.title}
                </h2>
              </div>

              {scene.entryRequires ? (
                <div className="rounded-md bg-stone-100 px-2.5 py-1 text-xs text-stone-700">
                  <span className="font-semibold text-stone-500">入場条件: </span>
                  <code className="font-mono">{formatCondition(scene.entryRequires)}</code>
                </div>
              ) : null}
            </div>

            {viewer.role === 'gm' && (scene.checks.length > 0 || scene.actions.length > 0) ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {scene.checks.map((check) => {
                  const resolved = resolveCheckDisplay(check, profile, binding);
                  const isCheckHighlighted = highlightedCheckIntentId === check.id;

                  return (
                    <div
                      key={check.id}
                      id={`check-${check.id}`}
                      className={`rounded-lg border p-3 text-sm ${
                        isCheckHighlighted
                          ? 'border-amber-500 bg-amber-50/70'
                          : 'border-stone-200 bg-stone-50/80'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-semibold ${
                            resolved.status === 'bound'
                              ? 'bg-emerald-100 text-emerald-900'
                              : resolved.status === 'invalid'
                                ? 'bg-rose-100 text-rose-900'
                                : 'bg-orange-100 text-orange-900'
                          }`}
                        >
                          {resolved.status === 'bound'
                            ? `${resolved.label} (${resolved.domain})`
                            : resolved.status === 'invalid'
                              ? `不正バインド: ${resolved.domain}`
                              : `未割当: ${resolved.domain}`}
                        </span>
                        <span className="text-xs font-medium text-stone-500 uppercase">
                          {check.difficultyBand}
                        </span>
                      </div>
                      <p className="mt-2 text-stone-800">{check.purpose}</p>
                      {check.requires ? (
                        <p className="mt-1 text-xs text-stone-500">
                          前提: <code className="font-mono">{formatCondition(check.requires)}</code>
                        </p>
                      ) : null}
                      {check.onFailure.kind === 'effect' && check.onFailure.costNote ? (
                        <p className="mt-1 text-xs text-stone-600">
                          失敗時: {check.onFailure.costNote}
                        </p>
                      ) : null}
                    </div>
                  );
                })}

                {scene.actions.map((action) => (
                  <div
                    key={action.id}
                    className="rounded-lg border border-stone-200 bg-stone-50/80 p-3 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-800">
                        判定なしアプローチ
                      </span>
                      {action.spotlightHandoutIds.length > 0 ? (
                        <span className="text-xs font-medium text-indigo-800">
                          HO: {action.spotlightHandoutIds.join(', ')}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-stone-800">{action.label}</p>
                    {action.requires ? (
                      <p className="mt-1 text-xs text-stone-500">
                        前提: <code className="font-mono">{formatCondition(action.requires)}</code>
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {viewer.role === 'gm' && scene.encounterModules && scene.encounterModules.length > 0 ? (
              <div className="mt-4 space-y-2">
                {scene.encounterModules.map((module) => (
                  <details
                    key={module.id}
                    className="scenom-disclosure rounded-lg border border-rose-200 bg-rose-50/50"
                  >
                    <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-rose-950">
                      エンカウンターモジュール: {module.title}（{module.kind} · ギミック{' '}
                      {module.gimmicks.length}件）
                    </summary>
                    <div className="space-y-2 border-t border-rose-200/70 px-4 py-3 text-sm">
                      <p className="text-stone-800">{module.description}</p>
                      {module.gimmicks.map((gimmick) => (
                        <div
                          key={gimmick.id}
                          className="rounded border border-rose-200 bg-white px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-stone-900">{gimmick.label}</span>
                          <span className="ml-2 font-mono text-stone-600">
                            条件: {formatCondition(gimmick.triggerRequires)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            ) : null}

            <div className="mt-5 space-y-3">
              {visibleBlocks.length === 0 ? (
                <p className="rounded-lg border border-dashed border-stone-200 p-4 text-sm text-stone-500">
                  この視点で閲覧できる本文ブロックはありません。
                </p>
              ) : (
                visibleBlocks.map((block) => {
                  const badge = visibilityBadge(block);
                  const openCount = openThreadCounts.get(block.blockId) ?? 0;
                  const isSelected = selectedBlockId === block.blockId;
                  const isHighlighted = highlightedBlockId === block.blockId;
                  const speakerName = block.speakerNpcId
                    ? (npcNames.get(block.speakerNpcId) ?? block.speakerNpcId)
                    : null;

                  return (
                    <div
                      key={block.blockId}
                      id={`block-${block.blockId}`}
                      className={`group rounded-lg border p-4 transition-colors ${
                        isHighlighted
                          ? 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-200'
                          : isSelected
                            ? 'border-stone-900 bg-stone-50'
                            : block.visibility.scope === 'gm_only'
                              ? 'border-amber-200/80 bg-amber-50/30'
                              : block.visibility.scope === 'handouts'
                                ? 'border-indigo-200/80 bg-indigo-50/30'
                                : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-stone-600">
                            {blockKindLabel(block.kind)}
                          </span>
                          <span className={`rounded px-2 py-0.5 font-medium ${badge.className}`}>
                            {badge.label}
                          </span>
                          {speakerName ? (
                            <span className="rounded bg-stone-200/80 px-2 py-0.5 font-medium text-stone-800">
                              話者: {speakerName}
                            </span>
                          ) : null}
                          {block.staleReason ? (
                            <span className="rounded bg-rose-100 px-2 py-0.5 font-semibold text-rose-900">
                              要再確認: {block.staleReason}
                            </span>
                          ) : null}
                        </div>

                        <div className="no-print flex items-center gap-1.5">
                          {block.visibility.scope === 'handouts' ? (
                            <button
                              type="button"
                              onClick={() => void copySecretText(block.blockId, block.markdown)}
                              className="rounded border border-indigo-200 bg-white px-2 py-1 text-xs font-medium text-indigo-800 hover:bg-indigo-50"
                            >
                              {copiedBlockId === block.blockId ? 'コピー済み' : '秘匿コピー'}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => onSelectBlock(scene.id, block.blockId)}
                            className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                              isSelected
                                ? 'bg-stone-900 text-white'
                                : openCount > 0
                                  ? 'bg-amber-100 text-amber-950 hover:bg-amber-200'
                                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                            }`}
                          >
                            {openCount > 0 ? `コメント (${openCount})` : 'コメント'}
                          </button>
                        </div>
                      </div>

                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-900">
                        {block.markdown}
                      </p>

                      {viewer.role === 'gm' && block.referencedFactIds.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-stone-500">
                          {block.referencedFactIds.map((factId) => (
                            <span
                              key={factId}
                              className="rounded bg-stone-100 px-1.5 py-0.5 font-mono"
                            >
                              #{factId}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
