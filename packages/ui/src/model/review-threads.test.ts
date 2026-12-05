import type { ReviewThread } from '@scenom/ir';
import { describe, expect, it } from 'vite-plus/test';
import {
  appendThreadComment,
  countOpenThreadsByBlock,
  createReviewThread,
  getThreadsForBlock,
  setThreadStatus,
} from './review-threads.js';

const initialThreads: ReviewThread[] = [
  {
    id: 'th_1',
    sceneId: 'scene_1',
    blockId: 'blk_1',
    revisionId: 'rev_1',
    status: 'open',
    comments: [
      {
        id: 'cmt_1',
        author: 'human',
        body: 'Clarify the lighting in the room.',
        createdAt: '2026-12-05T00:00:00.000Z',
      },
    ],
  },
  {
    id: 'th_2',
    sceneId: 'scene_1',
    blockId: 'blk_1',
    revisionId: 'rev_1',
    status: 'resolved',
    comments: [
      {
        id: 'cmt_2',
        author: 'human',
        body: 'Fixed typo.',
        createdAt: '2026-12-05T00:01:00.000Z',
      },
    ],
  },
  {
    id: 'th_3',
    sceneId: 'scene_1',
    blockId: 'blk_1',
    revisionId: 'rev_1',
    status: 'open',
    comments: [
      {
        id: 'cmt_3',
        author: 'human',
        body: 'Check pacing here.',
        createdAt: '2026-12-05T00:02:00.000Z',
      },
    ],
  },
];

describe('review thread state helpers', () => {
  it('filters threads by blockId and counts only open threads per block', () => {
    expect(getThreadsForBlock(initialThreads, 'blk_1')).toHaveLength(3);
    expect(getThreadsForBlock(initialThreads, 'blk_other')).toHaveLength(0);

    const counts = countOpenThreadsByBlock(initialThreads);
    expect(counts.get('blk_1')).toBe(2);
    expect(counts.get('blk_other')).toBeUndefined();
  });

  it('creates a new open thread with trimmed text and rejects blank bodies', () => {
    const blankResult = createReviewThread(initialThreads, {
      id: 'th_blank',
      sceneId: 'scene_1',
      blockId: 'blk_2',
      revisionId: 'rev_1',
      commentId: 'cmt_blank',
      body: '   ',
      createdAt: '2026-12-05T01:00:00.000Z',
    });
    expect(blankResult).toEqual(initialThreads);

    const next = createReviewThread(initialThreads, {
      id: 'th_4',
      sceneId: 'scene_1',
      blockId: 'blk_2',
      revisionId: 'rev_1',
      commentId: 'cmt_4',
      body: '  Add an audible clock tick.  ',
      createdAt: '2026-12-05T01:00:00.000Z',
    });

    expect(next).toHaveLength(4);
    expect(next[3]).toEqual({
      id: 'th_4',
      sceneId: 'scene_1',
      blockId: 'blk_2',
      revisionId: 'rev_1',
      status: 'open',
      comments: [
        {
          id: 'cmt_4',
          author: 'human',
          body: 'Add an audible clock tick.',
          createdAt: '2026-12-05T01:00:00.000Z',
        },
      ],
    });
    expect(initialThreads).toHaveLength(3);
  });

  it('appends replies only to the targeted thread and ignores blank or missing ids', () => {
    const next = appendThreadComment(initialThreads, 'th_1', {
      id: 'cmt_reply',
      author: 'factory',
      body: '  Updated the dusk description.  ',
      createdAt: '2026-12-05T02:00:00.000Z',
    });

    expect(next[0]?.comments).toHaveLength(2);
    expect(next[0]?.comments[1]?.body).toBe('Updated the dusk description.');
    expect(next[1]?.comments).toHaveLength(1);
    expect(next[2]?.comments).toHaveLength(1);
    expect(initialThreads[0]?.comments).toHaveLength(1);

    expect(
      appendThreadComment(initialThreads, 'th_1', {
        id: 'cmt_empty',
        author: 'human',
        body: '   ',
        createdAt: '2026-12-05T02:00:00.000Z',
      }),
    ).toEqual(initialThreads);

    expect(
      appendThreadComment(initialThreads, 'th_missing', {
        id: 'cmt_missing',
        author: 'human',
        body: 'Hello',
        createdAt: '2026-12-05T02:00:00.000Z',
      }),
    ).toEqual(initialThreads);
  });

  it('toggles status only for the targeted thread', () => {
    const resolved = setThreadStatus(initialThreads, 'th_1', 'resolved');
    expect(resolved[0]?.status).toBe('resolved');
    expect(resolved[1]?.status).toBe('resolved');
    expect(resolved[2]?.status).toBe('open');
    expect(initialThreads[0]?.status).toBe('open');

    const reopened = setThreadStatus(resolved, 'th_2', 'open');
    expect(reopened[0]?.status).toBe('resolved');
    expect(reopened[1]?.status).toBe('open');
  });
});
