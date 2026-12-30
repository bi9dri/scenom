import { checkScenario } from '@scenom/checker';
import { compileDesignDocument } from '@scenom/compiler';
import {
  canView,
  type CapabilityProfile,
  type Diagnostic,
  type ProfileBinding,
  type ReviewThread,
  type ScenarioIR,
  type Viewer,
} from '@scenom/ir';
import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import {
  DesignDocumentView,
  DiagnosticsPanel,
  HandbookReader,
  InlineCommentsPanel,
  PreplayReferenceView,
  ProfileBindingPanel,
  SceneFlowAndTrackerView,
  addCapabilityToProfile,
  appendThreadComment,
  createReviewThread,
  resolveDiagnosticLocation,
  setThreadStatus,
  upsertBindingMapping,
  type WorkspaceTab,
} from '@scenom/ui';
import { useMemo, useState } from 'react';
import { initialBindingsByScenario, initialPersonalProfile } from './sample-state.js';

const fixtures: readonly ScenarioIR[] = [minimalOpenInvestigation, handoutSecretsInvestigation];

type InspectorTab = 'comments' | 'profile' | 'diagnostics';

const workspaceTabs: ReadonlyArray<{ id: WorkspaceTab; label: string }> = [
  { id: 'handbook', label: 'シナリオブック' },
  { id: 'reference', label: '事前案内・NPC・アイテム' },
  { id: 'flow', label: 'フロー・卓中メモ' },
  { id: 'designDoc', label: '設計書・チェックシート' },
];

const inspectorTabs: ReadonlyArray<{ id: InspectorTab; label: string }> = [
  { id: 'comments', label: 'インラインコメント' },
  { id: 'profile', label: '能力プロファイル' },
  { id: 'diagnostics', label: '検証レポート' },
];

function createClientId(): string {
  return crypto.randomUUID().slice(0, 8);
}

function scrollToDomId(domId: string): void {
  requestAnimationFrame(() => {
    const element = document.getElementById(domId);
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

export function App() {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(minimalOpenInvestigation.id);
  const [viewer, setViewer] = useState<Viewer>({ role: 'gm' });
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<WorkspaceTab>('handbook');
  const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorTab>('comments');

  const [profile, setProfile] = useState<CapabilityProfile>(initialPersonalProfile);
  const [bindingsByScenario, setBindingsByScenario] =
    useState<Record<string, ProfileBinding>>(initialBindingsByScenario);
  const [threadsByScenario, setThreadsByScenario] = useState<Record<string, ReviewThread[]>>(
    () => ({
      [minimalOpenInvestigation.id]: [...minimalOpenInvestigation.reviewThreads],
      [handoutSecretsInvestigation.id]: [...handoutSecretsInvestigation.reviewThreads],
    }),
  );

  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    minimalOpenInvestigation.investigation.scenes[0]?.id ?? null,
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(
    minimalOpenInvestigation.investigation.scenes[0]?.blocks[0]?.blockId ?? null,
  );

  const [highlightedSceneId, setHighlightedSceneId] = useState<string | null>(null);
  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
  const [highlightedCheckIntentId, setHighlightedCheckIntentId] = useState<string | null>(null);
  const [highlightedNpcId, setHighlightedNpcId] = useState<string | null>(null);
  const [highlightedHandoutId, setHighlightedHandoutId] = useState<string | null>(null);
  const [highlightedEndingId, setHighlightedEndingId] = useState<string | null>(null);

  const scenario =
    fixtures.find((item) => item.id === selectedScenarioId) ?? minimalOpenInvestigation;

  const binding: ProfileBinding = useMemo(
    () =>
      bindingsByScenario[scenario.id] ?? {
        scenarioId: scenario.id,
        profileId: profile.id,
        mappings: [],
        npcStatNotes: {},
        itemRuleNotes: {},
      },
    [bindingsByScenario, scenario.id, profile.id],
  );

  const reviewThreads = useMemo(
    () => threadsByScenario[scenario.id] ?? [],
    [threadsByScenario, scenario.id],
  );
  const checkerReport = useMemo(
    () => checkScenario(scenario, { profile, binding }),
    [scenario, profile, binding],
  );
  const diagnostics: readonly Diagnostic[] = checkerReport.diagnostics;
  const designDocument = useMemo(
    () => compileDesignDocument({ ...scenario, reviewThreads }, diagnostics, viewer),
    [scenario, reviewThreads, diagnostics, viewer],
  );

  const clearHighlights = () => {
    setHighlightedSceneId(null);
    setHighlightedBlockId(null);
    setHighlightedCheckIntentId(null);
    setHighlightedNpcId(null);
    setHighlightedHandoutId(null);
    setHighlightedEndingId(null);
  };

  const handleSwitchScenario = (nextScenario: ScenarioIR) => {
    setSelectedScenarioId(nextScenario.id);
    setViewer({ role: 'gm' });
    setActiveWorkspaceTab('handbook');
    setSelectedSceneId(nextScenario.investigation.scenes[0]?.id ?? null);
    setSelectedBlockId(nextScenario.investigation.scenes[0]?.blocks[0]?.blockId ?? null);
    clearHighlights();
  };

  const handleSelectBlock = (sceneId: string, blockId: string) => {
    const targetBlock = scenario.investigation.scenes
      .find((scene) => scene.id === sceneId)
      ?.blocks.find((block) => block.blockId === blockId);
    if (targetBlock && !canView(targetBlock.visibility, viewer)) {
      setViewer({ role: 'gm' });
    }
    clearHighlights();
    setSelectedSceneId(sceneId);
    setSelectedBlockId(blockId);
    setActiveWorkspaceTab('handbook');
    setActiveInspectorTab('comments');
    setHighlightedBlockId(blockId);
    scrollToDomId(`block-${blockId}`);
  };

  const handleCreateThread = (sceneId: string, blockId: string, body: string) => {
    const timestamp = new Date().toISOString();
    const idSuffix = createClientId();
    setThreadsByScenario((prev) => ({
      ...prev,
      [scenario.id]: createReviewThread(prev[scenario.id] ?? [], {
        id: `th_${idSuffix}`,
        sceneId,
        blockId,
        revisionId: scenario.revisionId,
        commentId: `cmt_${idSuffix}`,
        body,
        createdAt: timestamp,
      }),
    }));
  };

  const handleReplyThread = (threadId: string, body: string) => {
    const timestamp = new Date().toISOString();
    setThreadsByScenario((prev) => ({
      ...prev,
      [scenario.id]: appendThreadComment(prev[scenario.id] ?? [], threadId, {
        id: `cmt_${createClientId()}`,
        author: 'human',
        body,
        createdAt: timestamp,
      }),
    }));
  };

  const handleToggleThreadStatus = (threadId: string, nextStatus: 'open' | 'resolved') => {
    setThreadsByScenario((prev) => ({
      ...prev,
      [scenario.id]: setThreadStatus(prev[scenario.id] ?? [], threadId, nextStatus),
    }));
  };

  const handleUpdateMapping = (checkIntentId: string, capabilityId: string | null) => {
    setBindingsByScenario((prev) => {
      const currentBinding: ProfileBinding = prev[scenario.id] ?? {
        scenarioId: scenario.id,
        profileId: profile.id,
        mappings: [],
        npcStatNotes: {},
        itemRuleNotes: {},
      };
      return {
        ...prev,
        [scenario.id]: upsertBindingMapping(currentBinding, checkIntentId, capabilityId),
      };
    });
  };

  const handleAddCapability = (input: {
    id: string;
    name: string;
    description: string;
    coversDomains: string[];
  }) => {
    const result = addCapabilityToProfile(profile, input);
    if (!result.ok) {
      return { ok: false, reason: result.reason };
    }
    setProfile(result.profile);
    return { ok: true };
  };

  const handleJumpToDiagnostic = (diagnostic: Diagnostic) => {
    const location = resolveDiagnosticLocation(scenario, diagnostic.target);
    clearHighlights();
    setActiveWorkspaceTab(location.tab);

    if (viewer.role !== 'gm') {
      const requiresGmForCheckOrNpc =
        location.checkIntentId !== undefined || location.npcId !== undefined;
      const targetBlock =
        location.sceneId && location.blockId
          ? scenario.investigation.scenes
              .find((scene) => scene.id === location.sceneId)
              ?.blocks.find((block) => block.blockId === location.blockId)
          : undefined;
      if (requiresGmForCheckOrNpc || (targetBlock && !canView(targetBlock.visibility, viewer))) {
        setViewer({ role: 'gm' });
      }
    }

    if (location.sceneId) {
      setHighlightedSceneId(location.sceneId);
    }
    if (location.checkIntentId) {
      setHighlightedCheckIntentId(location.checkIntentId);
    }
    if (location.blockId) {
      setHighlightedBlockId(location.blockId);
      setSelectedBlockId(location.blockId);
      if (location.sceneId) {
        setSelectedSceneId(location.sceneId);
      }
      scrollToDomId(
        location.checkIntentId ? `check-${location.checkIntentId}` : `block-${location.blockId}`,
      );
      return;
    }
    if (location.checkIntentId) {
      scrollToDomId(`check-${location.checkIntentId}`);
      return;
    }
    if (location.npcId) {
      setHighlightedNpcId(location.npcId);
      scrollToDomId(`npc-${location.npcId}`);
      return;
    }
    if (location.handoutId) {
      setHighlightedHandoutId(location.handoutId);
      scrollToDomId(`handout-${location.handoutId}`);
      return;
    }
    if (location.endingId) {
      setHighlightedEndingId(location.endingId);
      scrollToDomId(`ending-${location.endingId}`);
      return;
    }
    if (location.sceneId) {
      scrollToDomId(`scene-${location.sceneId}`);
    }
  };

  const handleSelectSceneFromFlow = (sceneId: string) => {
    clearHighlights();
    setActiveWorkspaceTab('handbook');
    setHighlightedSceneId(sceneId);
    scrollToDomId(`scene-${sceneId}`);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="no-print sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-stone-900 px-2 py-0.5 text-xs font-bold tracking-wider text-white">
                ScenoM
              </span>
              <span className="text-xs text-stone-500">
                第 {scenario.revisionId.replace(/^rev_0*/, '') || '1'} 版
              </span>
            </div>
            <h1 className="mt-1 text-lg font-bold tracking-tight text-stone-900">
              {scenario.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {fixtures.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchScenario(item)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  item.id === scenario.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {item.title}
              </button>
            ))}

            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              印刷 / PDF保存
            </button>
          </div>
        </div>

        <div className="border-t border-stone-100 bg-stone-50/80">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-stone-500">閲覧視点:</span>
              <button
                type="button"
                onClick={() => setViewer({ role: 'gm' })}
                className={`rounded px-2.5 py-1 font-medium ${
                  viewer.role === 'gm'
                    ? 'bg-amber-700 text-white'
                    : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100'
                }`}
              >
                GM（全情報）
              </button>
              <button
                type="button"
                onClick={() => setViewer({ role: 'player' })}
                className={`rounded px-2.5 py-1 font-medium ${
                  viewer.role === 'player' && !viewer.handoutId
                    ? 'bg-amber-700 text-white'
                    : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100'
                }`}
              >
                PL（公開のみ）
              </button>
              {scenario.investigation.handouts.map((handout) => (
                <button
                  key={handout.id}
                  type="button"
                  onClick={() => setViewer({ role: 'player', handoutId: handout.id })}
                  className={`rounded px-2.5 py-1 font-medium ${
                    viewer.role === 'player' && viewer.handoutId === handout.id
                      ? 'bg-indigo-700 text-white'
                      : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {handout.title}
                </button>
              ))}
            </div>

            <div className="text-[11px] text-stone-500">
              プロファイル: <strong className="text-stone-700">{profile.label}</strong>
            </div>
          </div>
        </div>
      </header>

      <div className="scenom-workspace-grid mx-auto grid max-w-7xl gap-6 px-5 py-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <main>
          <div className="no-print mb-5 border-b border-stone-200">
            <div
              role="tablist"
              aria-label="シナリオブック表示切替"
              className="scenom-tablist gap-4"
            >
              {workspaceTabs.map((tab) => (
                <button
                  key={tab.id}
                  id={`workspace-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeWorkspaceTab === tab.id}
                  onClick={() => setActiveWorkspaceTab(tab.id)}
                  className={`scenom-tab pb-2.5 text-sm font-medium transition-colors ${
                    activeWorkspaceTab === tab.id
                      ? 'text-stone-950'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div
            role="tabpanel"
            aria-labelledby="workspace-tab-handbook"
            hidden={activeWorkspaceTab !== 'handbook'}
          >
            <HandbookReader
              key={scenario.id}
              scenario={scenario}
              viewer={viewer}
              profile={profile}
              binding={binding}
              reviewThreads={reviewThreads}
              selectedBlockId={selectedBlockId}
              highlightedSceneId={highlightedSceneId}
              highlightedBlockId={highlightedBlockId}
              highlightedCheckIntentId={highlightedCheckIntentId}
              onSelectBlock={handleSelectBlock}
            />
          </div>

          <div
            role="tabpanel"
            aria-labelledby="workspace-tab-reference"
            hidden={activeWorkspaceTab !== 'reference'}
          >
            <PreplayReferenceView
              key={scenario.id}
              scenario={scenario}
              viewer={viewer}
              binding={binding}
              highlightedNpcId={highlightedNpcId}
              highlightedHandoutId={highlightedHandoutId}
            />
          </div>

          <div
            role="tabpanel"
            aria-labelledby="workspace-tab-flow"
            hidden={activeWorkspaceTab !== 'flow'}
          >
            <SceneFlowAndTrackerView
              key={scenario.id}
              scenario={scenario}
              viewer={viewer}
              highlightedEndingId={highlightedEndingId}
              onSelectScene={handleSelectSceneFromFlow}
            />
          </div>

          <div
            role="tabpanel"
            aria-labelledby="workspace-tab-designDoc"
            hidden={activeWorkspaceTab !== 'designDoc'}
          >
            <DesignDocumentView
              key={scenario.id}
              title={designDocument.title}
              counts={designDocument.counts}
              markdown={designDocument.markdown}
              viewer={viewer}
            />
          </div>
        </main>

        <aside className="no-print lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
            <div className="mb-4 border-b border-stone-200">
              <div
                role="tablist"
                aria-label="ファクトリーインスペクタ"
                className="scenom-tablist gap-4"
              >
                {inspectorTabs.map((tab) => (
                  <button
                    key={tab.id}
                    id={`inspector-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={activeInspectorTab === tab.id}
                    onClick={() => setActiveInspectorTab(tab.id)}
                    className={`scenom-tab pb-2.5 text-xs font-semibold transition-colors ${
                      activeInspectorTab === tab.id
                        ? 'text-stone-950'
                        : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              role="tabpanel"
              aria-labelledby="inspector-tab-comments"
              hidden={activeInspectorTab !== 'comments'}
            >
              <InlineCommentsPanel
                key={scenario.id}
                scenario={scenario}
                reviewThreads={reviewThreads}
                selectedSceneId={selectedSceneId}
                selectedBlockId={selectedBlockId}
                onSelectBlock={handleSelectBlock}
                onCreateThread={handleCreateThread}
                onReplyThread={handleReplyThread}
                onToggleThreadStatus={handleToggleThreadStatus}
              />
            </div>

            <div
              role="tabpanel"
              aria-labelledby="inspector-tab-profile"
              hidden={activeInspectorTab !== 'profile'}
            >
              <ProfileBindingPanel
                key={scenario.id}
                scenario={scenario}
                profile={profile}
                binding={binding}
                onUpdateMapping={handleUpdateMapping}
                onAddCapability={handleAddCapability}
              />
            </div>

            <div
              role="tabpanel"
              aria-labelledby="inspector-tab-diagnostics"
              hidden={activeInspectorTab !== 'diagnostics'}
            >
              <DiagnosticsPanel
                key={scenario.id}
                diagnostics={diagnostics}
                viewer={viewer}
                onJumpToDiagnostic={handleJumpToDiagnostic}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
