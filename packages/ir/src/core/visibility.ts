import { z } from 'zod';
import { NonEmptyIdSchema } from './condition.js';

export const VisibilitySchema = z.discriminatedUnion('scope', [
  z.object({ scope: z.literal('public') }),
  z.object({ scope: z.literal('gm_only') }),
  z.object({
    scope: z.literal('handouts'),
    handoutIds: z.array(NonEmptyIdSchema).min(1),
  }),
]);
export type Visibility = z.infer<typeof VisibilitySchema>;

export type Viewer = { role: 'gm' } | { role: 'player'; handoutId?: string };

export function canView(visibility: Visibility, viewer: Viewer): boolean {
  if (viewer.role === 'gm') {
    return true;
  }

  switch (visibility.scope) {
    case 'public':
      return true;
    case 'gm_only':
      return false;
    case 'handouts':
      return viewer.handoutId !== undefined && visibility.handoutIds.includes(viewer.handoutId);
  }
}
