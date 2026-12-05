import type { NarrativeBlock, Viewer } from '@scenom/ir';
import { canView } from '@scenom/ir';

export function filterVisibleBlocks(
  blocks: readonly NarrativeBlock[],
  viewer: Viewer,
): NarrativeBlock[] {
  return blocks.filter((block) => canView(block.visibility, viewer));
}
