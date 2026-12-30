import type { ScenarioIR, Viewer } from '@scenom/ir';
import { useState } from 'react';
import { formatHandoutTitle, formatSceneTitle, formatSceneTrigger } from '../model/labels.js';
import { buildSceneFlowGraph } from '../model/navigation.js';

export interface SceneFlowAndTrackerViewProps {
  readonly scenario: ScenarioIR;
  readonly viewer?: Viewer;
  readonly highlightedEndingId?: string | null;
  readonly onSelectScene: (sceneId: string) => void;
}

export function SceneFlowAndTrackerView({
  scenario,
  viewer = { role: 'gm' },
  highlightedEndingId,
  onSelectScene,
}: SceneFlowAndTrackerViewProps) {
  const [checkedFacts, setCheckedFacts] = useState<ReadonlySet<string>>(() => new Set());
  const [checkedFlags, setCheckedFlags] = useState<ReadonlySet<string>>(() => new Set());
  const [checkedItems, setCheckedItems] = useState<ReadonlySet<string>>(() => new Set());

  const isGm = viewer.role === 'gm';
  const graph = buildSceneFlowGraph(scenario, viewer);

  const toggleId = (
    setter: React.Dispatch<React.SetStateAction<ReadonlySet<string>>>,
    id: string,
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-stone-900">全体タイムライン・シーン遷移フロー</h2>
        <div className="mt-4 space-y-3">
          {graph.nodes.length === 0 ? (
            <p className="rounded-lg border border-dashed border-stone-200 p-4 text-xs text-stone-500">
              この視点で閲覧できるシーンはありません。
            </p>
          ) : (
            graph.nodes.map((node) => {
              const outgoing = isGm
                ? graph.edges.filter((edge) => edge.fromSceneId === node.sceneId)
                : [];
              return (
                <div
                  key={node.sceneId}
                  className="rounded-lg border border-stone-200 bg-stone-50/70 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {node.isInitial ? (
                        <span className="rounded bg-stone-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                          開始シーン
                        </span>
                      ) : null}
                      {isGm ? (
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            node.trigger === 'forced'
                              ? 'bg-rose-100 text-rose-900'
                              : 'bg-sky-100 text-sky-900'
                          }`}
                        >
                          {formatSceneTrigger(node.trigger)}
                        </span>
                      ) : null}
                      {node.phaseLabel ? (
                        <span className="text-xs text-stone-500">{node.phaseLabel}</span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectScene(node.sceneId)}
                      className="rounded border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100"
                    >
                      本文を開く
                    </button>
                  </div>

                  <h3 className="mt-2 text-sm font-bold text-stone-900">{node.title}</h3>
                  {isGm ? (
                    <p className="mt-1 text-xs text-stone-600">
                      判定 {node.checkCount}件・判定なし行動 {node.actionCount}件
                    </p>
                  ) : null}

                  {outgoing.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      {outgoing.map((edge) => (
                        <span
                          key={`${edge.fromSceneId}-${edge.toSceneId}`}
                          className="rounded bg-white px-2 py-0.5 text-[11px] text-stone-700"
                        >
                          → {formatSceneTitle(scenario, edge.toSceneId)}（
                          {formatSceneTrigger(edge.trigger)}）
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>

        <div className="mt-5 border-t border-stone-100 pt-4">
          {isGm ? (
            <>
              <h3 className="text-xs font-bold tracking-wide text-stone-500">
                エンディング分岐 ({scenario.investigation.endings.length})
              </h3>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                {scenario.investigation.endings.map((ending) => (
                  <div
                    key={ending.id}
                    id={`ending-${ending.id}`}
                    className={`rounded-lg border p-3.5 text-xs ${
                      highlightedEndingId === ending.id
                        ? 'border-amber-500 bg-amber-50/70'
                        : 'border-stone-200 bg-stone-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-stone-900">{ending.title}</span>
                      <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[11px] text-stone-700">
                        {ending.scope.kind === 'global'
                          ? '全体'
                          : `個別：${formatHandoutTitle(scenario, ending.scope.handoutId)}`}
                      </span>
                    </div>
                    <p className="mt-1.5 text-stone-700">{ending.summaryMarkdown}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <h3 className="text-xs font-bold tracking-wide text-stone-500">エンディング分岐</h3>
              <p className="mt-2 rounded-lg border border-dashed border-stone-200 p-4 text-xs text-stone-500">
                エンディング分岐は GM 視点に切り替えると表示されます。
              </p>
            </>
          )}
        </div>
      </section>

      <section className="no-print rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-stone-900">セッション進行メモ（GM 卓中チェック）</h2>
        {isGm ? (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <h3 className="text-xs font-bold tracking-wide text-stone-500 uppercase">
                取得済み事実 ({checkedFacts.size}/{scenario.investigation.facts.length})
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs">
                {scenario.investigation.facts.map((fact) => (
                  <li key={fact.id}>
                    <label className="flex cursor-pointer items-start gap-2 rounded p-1.5 hover:bg-stone-50">
                      <input
                        type="checkbox"
                        checked={checkedFacts.has(fact.id)}
                        onChange={() => toggleId(setCheckedFacts, fact.id)}
                        className="mt-0.5"
                      />
                      <span className="text-stone-800">{fact.title}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wide text-stone-500 uppercase">
                成立フラグ ({checkedFlags.size}/{scenario.investigation.flags.length})
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs">
                {scenario.investigation.flags.map((flag) => (
                  <li key={flag.id}>
                    <label className="flex cursor-pointer items-start gap-2 rounded p-1.5 hover:bg-stone-50">
                      <input
                        type="checkbox"
                        checked={checkedFlags.has(flag.id)}
                        onChange={() => toggleId(setCheckedFlags, flag.id)}
                        className="mt-0.5"
                      />
                      <span className="text-stone-800">{flag.description}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wide text-stone-500 uppercase">
                所持アイテム ({checkedItems.size}/{scenario.investigation.items.length})
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs">
                {scenario.investigation.items.map((item) => (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-start gap-2 rounded p-1.5 hover:bg-stone-50">
                      <input
                        type="checkbox"
                        checked={checkedItems.has(item.id)}
                        onChange={() => toggleId(setCheckedItems, item.id)}
                        className="mt-0.5"
                      />
                      <span className="text-stone-800">{item.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-lg border border-dashed border-stone-200 p-4 text-xs text-stone-500">
            セッション進行メモ（GM 卓中チェック）は GM 視点に切り替えると表示されます。
          </p>
        )}
      </section>
    </div>
  );
}
