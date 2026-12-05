import type { Diagnostic, ScenarioIR } from '@scenom/ir';

export interface DesignDocumentArtifact {
  readonly title: string;
  readonly markdown: string;
}

export function compileDesignDocument(
  scenario: ScenarioIR,
  diagnostics: readonly Diagnostic[] = [],
): DesignDocumentArtifact {
  const lines = [
    `# ${scenario.title}`,
    '',
    `- Revision: ${scenario.revisionId}`,
    `- Scenes: ${scenario.investigation.scenes.length}`,
    `- Endings: ${scenario.investigation.endings.length}`,
    `- Diagnostics: ${diagnostics.length}`,
  ];
  return {
    title: scenario.title,
    markdown: lines.join('\n'),
  };
}
