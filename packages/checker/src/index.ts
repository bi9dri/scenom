import type { CapabilityProfile, Diagnostic, ProfileBinding, ScenarioIR } from '@scenom/ir';
import { checkProfileBinding } from './binding.js';
import { checkEpistemicConsistency } from './epistemic.js';
import { analyzeReachability } from './reachability.js';
import { checkSpotlightBalance, type HandoutSpotlightMetrics } from './spotlight.js';
import { checkUnusedEntities } from './unused.js';

export interface CheckScenarioOptions {
  readonly profile?: CapabilityProfile;
  readonly binding?: ProfileBinding;
  readonly maxStates?: number;
}

export interface CheckReport {
  readonly scenarioId: string;
  readonly revisionId: string;
  readonly reachableSceneIds: readonly string[];
  readonly reachableEndingIds: readonly string[];
  readonly truncated: boolean;
  readonly handoutMetrics: readonly HandoutSpotlightMetrics[];
  readonly diagnostics: Diagnostic[];
}

export function checkScenario(scenario: ScenarioIR, options?: CheckScenarioOptions): CheckReport {
  const reachability = analyzeReachability(scenario, options?.maxStates);
  const epistemic = checkEpistemicConsistency(scenario, reachability);
  const spotlight = checkSpotlightBalance(scenario);
  const binding = checkProfileBinding(scenario, options?.profile, options?.binding);
  const unused = checkUnusedEntities(scenario);

  return {
    scenarioId: scenario.id,
    revisionId: scenario.revisionId,
    reachableSceneIds: Array.from(reachability.reachableSceneIds),
    reachableEndingIds: Array.from(reachability.reachableEndingIds),
    truncated: reachability.truncated,
    handoutMetrics: spotlight.handoutMetrics,
    diagnostics: [
      ...reachability.diagnostics,
      ...epistemic,
      ...spotlight.diagnostics,
      ...binding,
      ...unused,
    ],
  };
}

export function formatAgentReport(report: CheckReport): string {
  const counts = { error: 0, warning: 0, info: 0 };
  for (const diag of report.diagnostics) {
    counts[diag.severity] += 1;
  }

  return JSON.stringify(
    {
      scenarioId: report.scenarioId,
      revisionId: report.revisionId,
      passed: counts.error === 0 && !report.truncated,
      truncated: report.truncated,
      counts,
      reachableSceneIds: report.reachableSceneIds,
      reachableEndingIds: report.reachableEndingIds,
      diagnostics: report.diagnostics,
    },
    null,
    2,
  );
}

export { checkProfileBinding } from './binding.js';
export { checkEpistemicConsistency } from './epistemic.js';
export { analyzeReachability, type ReachabilityResult } from './reachability.js';
export {
  checkSpotlightBalance,
  type HandoutSpotlightMetrics,
  type SpotlightResult,
} from './spotlight.js';
export { checkUnusedEntities } from './unused.js';
