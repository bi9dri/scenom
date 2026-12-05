import type { ReviewComment, ReviewThread } from '@scenom/ir';

export function getThreadsForBlock(
  threads: readonly ReviewThread[],
  blockId: string,
): ReviewThread[] {
  return threads.filter((thread) => thread.blockId === blockId);
}

export function countOpenThreadsByBlock(
  threads: readonly ReviewThread[],
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const thread of threads) {
    if (thread.status !== 'open') {
      continue;
    }
    counts.set(thread.blockId, (counts.get(thread.blockId) ?? 0) + 1);
  }
  return counts;
}

export interface CreateReviewThreadInput {
  readonly id: string;
  readonly sceneId: string;
  readonly blockId: string;
  readonly revisionId: string;
  readonly commentId: string;
  readonly body: string;
  readonly createdAt: string;
}

export function createReviewThread(
  threads: readonly ReviewThread[],
  input: CreateReviewThreadInput,
): ReviewThread[] {
  const trimmedBody = input.body.trim();
  if (trimmedBody.length === 0) {
    return [...threads];
  }

  return [
    ...threads,
    {
      id: input.id,
      sceneId: input.sceneId,
      blockId: input.blockId,
      revisionId: input.revisionId,
      status: 'open',
      comments: [
        {
          id: input.commentId,
          author: 'human',
          body: trimmedBody,
          createdAt: input.createdAt,
        },
      ],
    },
  ];
}

export function appendThreadComment(
  threads: readonly ReviewThread[],
  threadId: string,
  comment: ReviewComment,
): ReviewThread[] {
  const trimmedBody = comment.body.trim();
  if (trimmedBody.length === 0) {
    return [...threads];
  }

  return threads.map((thread) =>
    thread.id === threadId
      ? {
          ...thread,
          comments: [...thread.comments, { ...comment, body: trimmedBody }],
        }
      : thread,
  );
}

export function setThreadStatus(
  threads: readonly ReviewThread[],
  threadId: string,
  status: 'open' | 'resolved',
): ReviewThread[] {
  return threads.map((thread) =>
    thread.id === threadId
      ? {
          ...thread,
          status,
        }
      : thread,
  );
}
