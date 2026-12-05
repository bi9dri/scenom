import type { CapabilityProfile, ProfileBinding, ScenarioIR } from '@scenom/ir';
import { useState } from 'react';
import { formatIntentDomain, STANDARD_INTENT_DOMAINS } from '../model/labels.js';
import { resolveCheckDisplay, summarizeIntentDomains } from '../model/profile-view.js';

export interface ProfileBindingPanelProps {
  readonly scenario: ScenarioIR;
  readonly profile: CapabilityProfile;
  readonly binding: ProfileBinding;
  readonly onUpdateMapping: (checkIntentId: string, capabilityId: string | null) => void;
  readonly onAddCapability: (input: {
    id: string;
    name: string;
    description: string;
    coversDomains: string[];
  }) => { ok: boolean; reason?: string };
}

export function ProfileBindingPanel({
  scenario,
  profile,
  binding,
  onUpdateMapping,
  onAddCapability,
}: ProfileBindingPanelProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedDomains, setSelectedDomains] = useState<string[]>(['perception.visual']);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const allChecks = scenario.investigation.scenes.flatMap((scene) =>
    scene.checks.map((check) => ({ sceneTitle: scene.title, check })),
  );
  const domainSummary = summarizeIntentDomains(scenario);

  const toggleDomain = (domainId: string) => {
    setSelectedDomains((prev) =>
      prev.includes(domainId) ? prev.filter((item) => item !== domainId) : [...prev, domainId],
    );
  };

  const handleAddSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const id = `cap_${crypto.randomUUID().slice(0, 8)}`;
    const result = onAddCapability({
      id,
      name,
      description,
      coversDomains: selectedDomains,
    });

    if (!result.ok) {
      setErrorMessage(result.reason ?? '能力を追加できませんでした');
      return;
    }

    setErrorMessage(null);
    setName('');
    setDescription('');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-stone-900">{profile.label}</span>
          <span className="rounded bg-stone-800 px-2 py-0.5 text-[11px] font-semibold text-white">
            個人専用（非公開）
          </span>
        </div>
        <p className="mt-1.5 text-stone-600">
          手元ルールブック由来の固有技能名はシナリオ本体に含めず、この非公開プロファイル側で割り当てます。
        </p>
      </div>

      <section aria-labelledby="binding-list-heading" className="space-y-2.5">
        <h3 id="binding-list-heading" className="text-xs font-bold tracking-wide text-stone-500">
          判定目的 × 能力の割当 ({allChecks.length})
        </h3>
        {allChecks.map(({ sceneTitle, check }) => {
          const resolved = resolveCheckDisplay(check, profile, binding);
          const selectValue = resolved.status === 'bound' ? resolved.capabilityId : '';

          return (
            <div key={check.id} className="rounded-lg border border-stone-200 bg-white p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-700">
                  {formatIntentDomain(check.intentDomain)}
                </span>
                <span className="text-[11px] text-stone-500">{sceneTitle}</span>
              </div>
              <p className="mt-1 text-stone-800">{check.purpose}</p>
              <label htmlFor={`bind-${check.id}`} className="sr-only">
                {check.purpose} の割当能力
              </label>
              <select
                id={`bind-${check.id}`}
                value={selectValue}
                onChange={(event) =>
                  onUpdateMapping(check.id, event.target.value === '' ? null : event.target.value)
                }
                className="mt-2 w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900"
              >
                <option value="">-- 未割当（目的表記のまま表示） --</option>
                {profile.capabilities.map((cap) => (
                  <option key={cap.id} value={cap.id}>
                    {cap.name}（{cap.coversDomains.map(formatIntentDomain).join('・')}）
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </section>

      <section aria-labelledby="domain-summary-heading" className="space-y-2">
        <h3 id="domain-summary-heading" className="text-xs font-bold tracking-wide text-stone-500">
          シナリオ内の判定領域集計（自動導出）
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {domainSummary.map((item) => (
            <span
              key={item.domain}
              className="rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-xs text-stone-800"
            >
              {formatIntentDomain(item.domain)} × {item.count}
            </span>
          ))}
        </div>
      </section>

      <details className="scenom-disclosure rounded-lg border border-stone-200 bg-white">
        <summary className="cursor-pointer px-3 py-2 text-xs font-semibold text-stone-800">
          プロファイルに能力を追加
        </summary>
        <form
          onSubmit={handleAddSubmit}
          className="space-y-2.5 border-t border-stone-100 p-3 text-xs"
        >
          <div>
            <label htmlFor="cap-name" className="block font-medium text-stone-700">
              能力名（手元ルールブックの名称）
            </label>
            <input
              id="cap-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="例：観察眼・交渉術"
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs"
            />
          </div>
          <fieldset>
            <legend className="block font-medium text-stone-700">対応する判定領域</legend>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {STANDARD_INTENT_DOMAINS.map((choice) => {
                const active = selectedDomains.includes(choice.id);
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => toggleDomain(choice.id)}
                    aria-pressed={active}
                    className={`rounded px-2 py-1 text-[11px] font-medium ${
                      active
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {choice.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div>
            <label htmlFor="cap-desc" className="block font-medium text-stone-700">
              メモ（任意）
            </label>
            <input
              id="cap-desc"
              type="text"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs"
            />
          </div>
          {errorMessage ? <p className="text-rose-700">{errorMessage}</p> : null}
          <button
            type="submit"
            className="rounded-md bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
          >
            能力を登録
          </button>
        </form>
      </details>
    </div>
  );
}
