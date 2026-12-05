import type { ProfileBinding, ScenarioIR, Viewer } from '@scenom/ir';
import { summarizeIntentDomains } from '../model/profile-view.js';

export interface PreplayReferenceViewProps {
  readonly scenario: ScenarioIR;
  readonly viewer: Viewer;
  readonly binding?: ProfileBinding;
  readonly highlightedNpcId?: string | null;
  readonly highlightedHandoutId?: string | null;
}

export function PreplayReferenceView({
  scenario,
  viewer,
  binding,
  highlightedNpcId,
  highlightedHandoutId,
}: PreplayReferenceViewProps) {
  const domains = summarizeIntentDomains(scenario);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-stone-900">プリプレイ概要・トレーラー</h2>
        <blockquote className="mt-3 border-l-4 border-stone-300 pl-4 text-sm italic text-stone-700">
          {scenario.preplay.trailer}
        </blockquote>
        <p className="mt-3 text-sm leading-relaxed text-stone-800">{scenario.preplay.summary}</p>

        <dl className="mt-4 grid gap-3 border-t border-stone-100 pt-4 text-xs sm:grid-cols-3">
          {scenario.preplay.playerCountRange ? (
            <div className="rounded-lg bg-stone-50 p-3">
              <dt className="font-semibold text-stone-500">推奨人数</dt>
              <dd className="mt-1 text-sm font-bold text-stone-900">
                {scenario.preplay.playerCountRange.min} 〜 {scenario.preplay.playerCountRange.max}{' '}
                人
              </dd>
            </div>
          ) : null}
          {scenario.preplay.estimatedMinutes ? (
            <div className="rounded-lg bg-stone-50 p-3">
              <dt className="font-semibold text-stone-500">想定プレイ時間</dt>
              <dd className="mt-1 text-sm font-bold text-stone-900">
                約 {scenario.preplay.estimatedMinutes} 分
              </dd>
            </div>
          ) : null}
          <div className="rounded-lg bg-stone-50 p-3">
            <dt className="font-semibold text-stone-500">登場する目的ドメイン</dt>
            <dd className="mt-1 flex flex-wrap gap-1">
              {domains.map((item) => (
                <span
                  key={item.domain}
                  className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-stone-700"
                >
                  {item.domain} ({item.count})
                </span>
              ))}
            </dd>
          </div>
        </dl>

        {scenario.preplay.characterCreationNotes.length > 0 ? (
          <div className="mt-4">
            <h3 className="text-xs font-bold tracking-wide text-stone-500 uppercase">
              キャラクター作成の前提・注意事項
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-800">
              {scenario.preplay.characterCreationNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {scenario.investigation.handouts.length > 0 ? (
        <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-stone-900">ハンドアウト（HO）</h2>
          <div className="mt-4 space-y-3">
            {scenario.investigation.handouts.map((handout) => {
              const canSeeSecret =
                viewer.role === 'gm' ||
                (viewer.role === 'player' && viewer.handoutId === handout.id);
              const isHighlighted = highlightedHandoutId === handout.id;

              return (
                <div
                  key={handout.id}
                  id={`handout-${handout.id}`}
                  className={`rounded-lg border p-4 ${
                    isHighlighted
                      ? 'border-amber-500 bg-amber-50/70'
                      : 'border-stone-200 bg-stone-50/60'
                  }`}
                >
                  <h3 className="text-sm font-bold text-stone-900">{handout.title}</h3>
                  <p className="mt-1 text-sm text-stone-700">{handout.publicSummary}</p>
                  {canSeeSecret ? (
                    <div className="mt-3 rounded-md border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-950">
                      <div className="font-semibold">秘匿情報</div>
                      <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                        {handout.secretMarkdown}
                      </p>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {viewer.role === 'gm' ? (
        <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-stone-900">NPC 一覧・知識状態（GM）</h2>
          <div className="mt-4 space-y-3">
            {scenario.investigation.npcs.map((npc) => {
              const isHighlighted = highlightedNpcId === npc.id;
              const statNote = binding?.npcStatNotes[npc.id];

              return (
                <details
                  key={npc.id}
                  id={`npc-${npc.id}`}
                  open={isHighlighted || undefined}
                  className={`scenom-disclosure rounded-lg border ${
                    isHighlighted
                      ? 'border-amber-500 bg-amber-50/50'
                      : 'border-stone-200 bg-stone-50/60'
                  }`}
                >
                  <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-stone-900">
                    {npc.name}（初期状態: {npc.initialStatus} · 知識エントリ {npc.knowledge.length}
                    件）
                  </summary>
                  <div className="space-y-3 border-t border-stone-200/70 bg-white px-4 py-3 text-xs">
                    <div>
                      <span className="font-semibold text-stone-500">RP指針: </span>
                      <span className="text-stone-800">{npc.roleplayGuide}</span>
                    </div>
                    {statNote ? (
                      <div className="rounded bg-emerald-50 p-2 text-emerald-950">
                        <span className="font-semibold">プロファイル追記ステータス: </span>
                        {statNote}
                      </div>
                    ) : null}
                    {npc.knowledge.length > 0 ? (
                      <div className="space-y-1.5">
                        <div className="font-semibold text-stone-500">知識 × 開示マトリクス</div>
                        {npc.knowledge.map((entry) => (
                          <div
                            key={`${npc.id}-${entry.factId}`}
                            className="flex flex-wrap items-center gap-2 rounded bg-stone-50 px-2.5 py-1.5"
                          >
                            <code className="font-mono text-stone-800">{entry.factId}</code>
                            <span className="rounded bg-stone-200 px-1.5 py-0.5 text-stone-800">
                              知識: {entry.knowledge}
                            </span>
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-950">
                              開示: {entry.disclosure}
                            </span>
                            {entry.coverFactId ? (
                              <span className="font-mono text-rose-800">
                                偽事実: {entry.coverFactId}
                              </span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      ) : null}

      {viewer.role === 'gm' && scenario.investigation.items.length > 0 ? (
        <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-stone-900">特殊アイテム一覧（GM）</h2>
          <div className="mt-4 space-y-2.5">
            {scenario.investigation.items.map((item) => {
              const ruleNote = binding?.itemRuleNotes[item.id];
              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-stone-200 bg-stone-50/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-stone-900">{item.name}</h3>
                    <code className="font-mono text-[11px] text-stone-500">{item.id}</code>
                  </div>
                  <p className="mt-1 text-sm text-stone-800">{item.description}</p>
                  {item.abstractEffect ? (
                    <p className="mt-1.5 text-xs text-stone-600">効果意図: {item.abstractEffect}</p>
                  ) : null}
                  {ruleNote ? (
                    <p className="mt-1.5 rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-950">
                      プロファイル追記ルール: {ruleNote}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
