import { describe, expect, it } from 'vite-plus/test';
import { VisibilitySchema, canView } from './visibility.js';

describe('VisibilitySchema', () => {
  it('rejects empty handoutIds for handout-scoped visibility', () => {
    expect(VisibilitySchema.safeParse({ scope: 'handouts', handoutIds: [] }).success).toBe(false);
  });
});

describe('canView', () => {
  it('allows gm to view all visibility scopes', () => {
    expect(canView({ scope: 'public' }, { role: 'gm' })).toBe(true);
    expect(canView({ scope: 'gm_only' }, { role: 'gm' })).toBe(true);
    expect(canView({ scope: 'handouts', handoutIds: ['ho_1'] }, { role: 'gm' })).toBe(true);
  });

  it('allows players without a handout to view only public content', () => {
    expect(canView({ scope: 'public' }, { role: 'player' })).toBe(true);
    expect(canView({ scope: 'gm_only' }, { role: 'player' })).toBe(false);
    expect(canView({ scope: 'handouts', handoutIds: ['ho_1'] }, { role: 'player' })).toBe(false);
  });

  it('allows players with a handout to view public content and their own handout secrets', () => {
    expect(canView({ scope: 'public' }, { role: 'player', handoutId: 'ho_1' })).toBe(true);
    expect(canView({ scope: 'gm_only' }, { role: 'player', handoutId: 'ho_1' })).toBe(false);
    expect(
      canView(
        { scope: 'handouts', handoutIds: ['ho_1', 'ho_2'] },
        { role: 'player', handoutId: 'ho_1' },
      ),
    ).toBe(true);
    expect(
      canView({ scope: 'handouts', handoutIds: ['ho_2'] }, { role: 'player', handoutId: 'ho_1' }),
    ).toBe(false);
  });
});
