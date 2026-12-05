import type { ReviewThread, ScenarioIR } from '@scenom/ir';
import { useState } from 'react';
import { formatBlockLabel } from '../model/labels.js';
import { getThreadsForBlock } from '../model/review-threads.js';

export interface InlineCommentsPanelProps {
  readonly scenario: ScenarioIR;
  readonly reviewThreads: readonly ReviewThread[];
  readonly selectedSceneId: string | null;
  readonly selectedBlockId: string | null;
  readonly onSelectBlock: (sceneId: string, blockId: string) => void;
  readonly onCreateThread: (sceneId: string, blockId: string, body: string) => void;
  readonly onReplyThread: (threadId: string, body: string) => void;
  readonly onToggleThreadStatus: (threadId: string, nextStatus: 'open' | 'resolved') => void;
}

export function InlineCommentsPanel({
  scenario,
  reviewThreads,
  selectedSceneId,
  selectedBlockId,
  onSelectBlock,
  onCreateThread,
  onReplyThread,
  onToggleThreadStatus,
}: InlineCommentsPanelProps) {
  const [filter, setFilter] = useState<'selected' | 'open' | 'all'>('selected');
  const [newCommentDrafts, setNewCommentDrafts] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const sceneTitleByBlockId = new Map<string, string>();
  for (const scene of scenario.investigation.scenes) {
    for (const block of scene.blocks) {
      sceneTitleByBlockId.set(block.blockId, scene.title);
    }
  }

  const openThreadsCount = reviewThreads.filter((thread) => thread.status === 'open').length;
  const newCommentBody = selectedBlockId ? (newCommentDrafts[selectedBlockId] ?? '') : '';

  const displayedThreads =
    filter === 'selected' && selectedBlockId
      ? getThreadsForBlock(reviewThreads, selectedBlockId)
      : filter === 'open'
        ? reviewThreads.filter((thread) => thread.status === 'open')
        : reviewThreads;

  const handleCreateSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedSceneId || !selectedBlockId) {
      return;
    }
    const trimmed = newCommentBody.trim();
    if (trimmed.length === 0) {
      return;
    }
    onCreateThread(selectedSceneId, selectedBlockId, trimmed);
    setNewCommentDrafts((prev) => ({ ...prev, [selectedBlockId]: '' }));
  };

  const handleReplySubmit = (event: React.FormEvent, threadId: string) => {
    event.preventDefault();
    const draft = (replyDrafts[threadId] ?? '').trim();
    if (draft.length === 0) {
      return;
    }
    onReplyThread(threadId, draft);
    setReplyDrafts((prev) => ({ ...prev, [threadId]: '' }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setFilter('selected')}
            className={`rounded-md px-2.5 py-1 font-medium ${
              filter === 'selected'
                ? 'bg-stone-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            選択中ブロック
          </button>
          <button
            type="button"
            onClick={() => setFilter('open')}
            className={`rounded-md px-2.5 py-1 font-medium ${
              filter === 'open'
                ? 'bg-stone-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            未解決 ({openThreadsCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-md px-2.5 py-1 font-medium ${
              filter === 'all'
                ? 'bg-stone-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            すべて ({reviewThreads.length})
          </button>
        </div>
      </div>

      {selectedBlockId && selectedSceneId ? (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-lg border border-stone-200 bg-stone-50 p-3"
        >
          <div className="text-xs font-semibold text-stone-600">
            対象：{sceneTitleByBlockId.get(selectedBlockId) ?? '選択シーン'}・
            {formatBlockLabel(scenario, selectedBlockId)}
          </div>
          <label htmlFor="new-inline-comment" className="sr-only">
            ブロックへの差し戻しコメント
          </label>
          <textarea
            id="new-inline-comment"
            rows={3}
            value={newCommentBody}
            onChange={(event) =>
              setNewCommentDrafts((prev) => ({ ...prev, [selectedBlockId]: event.target.value }))
            }
            placeholder="この段落への修正指示や差し戻し意図を入力..."
            className="mt-2 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[11px] text-stone-500">
              未解決スレッドは設計書・チェックシートの差し戻し一覧に反映されます
            </span>
            <button
              type="submit"
              disabled={newCommentBody.trim().length === 0}
              className="shrink-0 whitespace-nowrap rounded-md bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              コメント追加
            </button>
          </div>
        </form>
      ) : (
        <p className="rounded-lg border border-dashed border-stone-200 p-4 text-xs text-stone-500">
          左のシナリオブックで任意の段落ブロックの「コメント」を押すと、そのブロックへインラインコメントを付けられます。
        </p>
      )}

      <div className="space-y-3">
        {displayedThreads.length === 0 ? (
          <p className="text-xs text-stone-500">表示対象のコメントスレッドはありません。</p>
        ) : (
          displayedThreads.map((thread) => {
            const sceneTitle = sceneTitleByBlockId.get(thread.blockId) ?? '対象シーン';
            const blockLabel = formatBlockLabel(scenario, thread.blockId);
            const draft = replyDrafts[thread.id] ?? '';

            return (
              <div
                key={thread.id}
                className={`rounded-lg border p-3 text-sm ${
                  thread.status === 'resolved'
                    ? 'border-stone-200 bg-stone-50/60 opacity-80'
                    : 'border-amber-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onSelectBlock(thread.sceneId, thread.blockId)}
                    className="text-left font-medium text-stone-700 hover:underline"
                  >
                    {sceneTitle}・{blockLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleThreadStatus(
                        thread.id,
                        thread.status === 'open' ? 'resolved' : 'open',
                      )
                    }
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      thread.status === 'open'
                        ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                        : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                    }`}
                  >
                    {thread.status === 'open' ? '解決済みにする' : '再開する'}
                  </button>
                </div>

                <ul className="mt-2 space-y-2">
                  {thread.comments.map((comment) => (
                    <li key={comment.id} className="text-xs leading-relaxed">
                      <span
                        className={`mr-1.5 rounded px-1.5 py-0.5 font-semibold ${
                          comment.author === 'human'
                            ? 'bg-stone-200 text-stone-800'
                            : 'bg-sky-100 text-sky-900'
                        }`}
                      >
                        {comment.author === 'human' ? '原案者' : 'AI'}
                      </span>
                      <span className="text-stone-800">{comment.body}</span>
                    </li>
                  ))}
                </ul>

                {thread.status === 'open' ? (
                  <form
                    onSubmit={(event) => handleReplySubmit(event, thread.id)}
                    className="mt-2.5 flex gap-1.5"
                  >
                    <input
                      type="text"
                      value={draft}
                      onChange={(event) =>
                        setReplyDrafts((prev) => ({ ...prev, [thread.id]: event.target.value }))
                      }
                      placeholder="返信を追加..."
                      aria-label="コメントに返信"
                      className="min-w-0 flex-1 rounded border border-stone-300 px-2.5 py-1 text-xs text-stone-900 focus:border-stone-900 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={draft.trim().length === 0}
                      className="rounded bg-stone-800 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-40"
                    >
                      返信
                    </button>
                  </form>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      {openThreadsCount > 0 ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
          未解決コメント <strong>{openThreadsCount} 件</strong>
          （設計書・チェックシートの差し戻し一覧に自動反映されます）
        </div>
      ) : null}
    </div>
  );
}
