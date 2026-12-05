import type { CapabilityProfile, Diagnostic, ProfileBinding, ScenarioIR } from '@scenom/ir';

export interface CheckScenarioOptions {
  readonly profile?: CapabilityProfile;
  readonly binding?: ProfileBinding;
}

export interface CheckReport {
  readonly scenarioId: string;
  readonly revisionId: string;
  readonly diagnostics: Diagnostic[];
}

export function checkScenario(scenario: ScenarioIR, _options?: CheckScenarioOptions): CheckReport {
  return {
    scenarioId: scenario.id,
    revisionId: scenario.revisionId,
    diagnostics: [],
  };
}
