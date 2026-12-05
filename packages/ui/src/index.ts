import type { NarrativeBlock, Viewer } from '@scenom/ir';
import { canView } from '@scenom/ir';

export function filterVisibleBlocks(
  blocks: readonly NarrativeBlock[],
  viewer: Viewer,
): NarrativeBlock[] {
  return blocks.filter((block) => canView(block.visibility, viewer));
}

export * from './components/DesignDocumentView.js';
export * from './components/DiagnosticsPanel.js';
export * from './components/HandbookReader.js';
export * from './components/InlineCommentsPanel.js';
export * from './components/PreplayReferenceView.js';
export * from './components/ProfileBindingPanel.js';
export * from './components/SceneFlowAndTrackerView.js';
export * from './model/navigation.js';
export * from './model/profile-view.js';
export * from './model/review-threads.js';
