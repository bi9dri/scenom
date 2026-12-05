import { checkScenario } from '@scenom/checker';
import type { ScenarioIR, Viewer } from '@scenom/ir';
import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { filterVisibleBlocks } from '@scenom/ui';
import { useState } from 'react';

const fixtures: readonly ScenarioIR[] = [minimalOpenInvestigation, handoutSecretsInvestigation];

export function App() {
  const [selectedId, setSelectedId] = useState<string>(minimalOpenInvestigation.id);
  const [viewer, setViewer] = useState<Viewer>({ role: 'gm' });

  const scenario = fixtures.find((item) => item.id === selectedId) ?? minimalOpenInvestigation;
  const report = checkScenario(scenario);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-8 border-b border-stone-200 pb-6">
        <p className="text-xs font-semibold tracking-widest text-stone-500 uppercase">
          ScenoM · Milestone 0 Workspace
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-stone-900">{scenario.title}</h1>
        <p className="mt-2 text-sm text-stone-600">{scenario.preplay.trailer}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {fixtures.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedId(item.id);
                setViewer({ role: 'gm' });
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                item.id === scenario.id
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-200 text-stone-800 hover:bg-stone-300'
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-stone-500">Perspective:</span>
          <button
            type="button"
            onClick={() => setViewer({ role: 'gm' })}
            className={`rounded px-2.5 py-1 ${
              viewer.role === 'gm' ? 'bg-amber-700 text-white' : 'bg-stone-200 text-stone-800'
            }`}
          >
            GM
          </button>
          <button
            type="button"
            onClick={() => setViewer({ role: 'player' })}
            className={`rounded px-2.5 py-1 ${
              viewer.role === 'player' && !viewer.handoutId
                ? 'bg-amber-700 text-white'
                : 'bg-stone-200 text-stone-800'
            }`}
          >
            Player (Public)
          </button>
          {scenario.investigation.handouts.map((handout) => (
            <button
              key={handout.id}
              type="button"
              onClick={() => setViewer({ role: 'player', handoutId: handout.id })}
              className={`rounded px-2.5 py-1 ${
                viewer.role === 'player' && viewer.handoutId === handout.id
                  ? 'bg-amber-700 text-white'
                  : 'bg-stone-200 text-stone-800'
              }`}
            >
              {handout.title}
            </button>
          ))}
        </div>
      </header>

      <section className="space-y-6">
        {scenario.investigation.scenes.map((scene) => {
          const visibleBlocks = filterVisibleBlocks(scene.blocks, viewer);
          return (
            <article key={scene.id} className="rounded-lg border border-stone-200 bg-white p-6">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-semibold text-stone-900">{scene.title}</h2>
                <span className="text-xs text-stone-500">
                  {scene.phaseLabel ?? 'Unphased'} · {scene.trigger}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {visibleBlocks.map((block) => (
                  <div
                    key={block.blockId}
                    className="rounded border border-stone-100 bg-stone-50 p-3 text-sm"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs text-stone-500">
                      <span>{block.kind}</span>
                      <span>{block.visibility.scope}</span>
                    </div>
                    <p className="text-stone-800">{block.markdown}</p>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </section>

      <footer className="mt-8 text-xs text-stone-500">
        Revision: {report.revisionId} · Diagnostics: {report.diagnostics.length}
      </footer>
    </div>
  );
}
