import type { ScenarioIR } from '@scenom/ir';
import { minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { describe, expect, it } from 'vite-plus/test';
import { analyzeReachability } from './reachability.js';

function cloneScenario(scenario: ScenarioIR): ScenarioIR {
  return JSON.parse(JSON.stringify(scenario)) as ScenarioIR;
}

describe('analyzeReachability', () => {
  it('reports zero diagnostics on the balanced minimalOpenInvestigation fixture', () => {
    const result = analyzeReachability(minimalOpenInvestigation);

    expect(result.reachableSceneIds).toEqual(new Set(['scene_courtyard', 'scene_belfry']));
    expect(result.reachableEndingIds).toEqual(new Set(['end_dawn_chime', 'end_silent_retreat']));
    expect(result.diagnostics).toEqual([]);
  });

  it('reports unreachable scenes and unreachable endings as errors', () => {
    const broken = cloneScenario(minimalOpenInvestigation);
    broken.investigation.scenes.push({
      id: 'scene_sealed_crypt',
      title: 'Sealed Crypt',
      trigger: 'optional',
      entryRequires: { kind: 'hasFlag', flagId: 'flag_never_set' },
      actions: [],
      checks: [],
      blocks: [],
      nextSceneIds: [],
    });
    broken.investigation.endings.push({
      id: 'end_impossible',
      title: 'Impossible Ending',
      scope: { kind: 'global' },
      requires: { kind: 'hasFact', factId: 'fact_nonexistent' },
      summaryMarkdown: 'Never reachable.',
    });

    const result = analyzeReachability(broken);
    const sceneDiag = result.diagnostics.find((d) => d.code === 'unreachable_scene');
    const endingDiag = result.diagnostics.find((d) => d.code === 'unreachable_ending');

    expect(sceneDiag?.severity).toBe('error');
    expect(sceneDiag?.target).toEqual({ kind: 'scene', sceneId: 'scene_sealed_crypt' });
    expect(sceneDiag?.fixHint).toBeTruthy();

    expect(endingDiag?.severity).toBe('error');
    expect(endingDiag?.target).toEqual({ kind: 'ending', endingId: 'end_impossible' });
    expect(endingDiag?.fixHint).toBeTruthy();
  });

  it('reports all-checks-failed deadlock and single-check SPOF as warnings without emitting errors', () => {
    const fragile = cloneScenario(minimalOpenInvestigation);
    fragile.investigation.endings = [
      {
        id: 'end_only_good',
        title: 'Only Ending',
        scope: { kind: 'global' },
        requires: { kind: 'hasFlag', flagId: 'flag_ward_broken' },
        summaryMarkdown: 'Requires breaking the ward.',
      },
    ];
    const belfry = fragile.investigation.scenes[1];
    if (!belfry) {
      throw new Error('expected belfry scene');
    }
    belfry.encounterModules = [];

    const result = analyzeReachability(fragile);
    const deadlock = result.diagnostics.find((d) => d.code === 'deadlock_on_all_checks_failed');
    const spofEnding = result.diagnostics.find(
      (d) =>
        d.code === 'single_check_failure_locks_ending' &&
        d.target.kind === 'check' &&
        d.target.checkIntentId === 'chk_force_wedge',
    );

    expect(deadlock?.severity).toBe('warning');
    expect(spofEnding?.severity).toBe('warning');
    expect(spofEnding?.fixHint).toBeTruthy();
    expect(result.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
  });

  it('detects single-check failure locking a downstream scene as warning', () => {
    const gated = cloneScenario(minimalOpenInvestigation);
    const courtyard = gated.investigation.scenes[0];
    if (!courtyard) {
      throw new Error('expected courtyard scene');
    }
    courtyard.nextSceneIds.push('scene_attic');
    gated.investigation.scenes.push({
      id: 'scene_attic',
      title: 'Dusty Attic',
      trigger: 'optional',
      entryRequires: { kind: 'hasItem', itemId: 'item_tuning_fork' },
      actions: [],
      checks: [],
      blocks: [],
      nextSceneIds: [],
    });

    const result = analyzeReachability(gated);
    const spofScene = result.diagnostics.find((d) => d.code === 'single_check_failure_locks_scene');

    expect(spofScene?.severity).toBe('warning');
    expect(spofScene?.target).toEqual({
      kind: 'check',
      sceneId: 'scene_courtyard',
      checkIntentId: 'chk_inspect_workshop',
    });
  });

  it('enforces immediate forced scene preemption once entryRequires holds', () => {
    const preempted = cloneScenario(minimalOpenInvestigation);
    const courtyard = preempted.investigation.scenes[0];
    if (!courtyard) {
      throw new Error('expected courtyard scene');
    }
    courtyard.actions.push({
      id: 'act_blocked_by_preemption',
      label: 'Try to act in courtyard after belfry unlocks',
      requires: { kind: 'hasFlag', flagId: 'flag_belfry_unlocked' },
      spotlightHandoutIds: [],
      effect: {
        setFlags: ['flag_post_unlock_courtyard'],
      },
    });
    preempted.investigation.endings.push({
      id: 'end_unreachable_due_to_forced_preemption',
      title: 'Preempted Ending',
      scope: { kind: 'global' },
      requires: { kind: 'hasFlag', flagId: 'flag_post_unlock_courtyard' },
      summaryMarkdown: 'Cannot be reached because belfry immediately preempts courtyard.',
    });

    const result = analyzeReachability(preempted);
    const unreachable = result.diagnostics.find(
      (d) =>
        d.code === 'unreachable_ending' &&
        d.target.kind === 'ending' &&
        d.target.endingId === 'end_unreachable_due_to_forced_preemption',
    );

    expect(unreachable?.severity).toBe('error');
  });

  it('respects entryRequires on initial scenes', () => {
    const gatedInitial = cloneScenario(minimalOpenInvestigation);
    const courtyard = gatedInitial.investigation.scenes[0];
    if (!courtyard) {
      throw new Error('expected courtyard scene');
    }
    courtyard.entryRequires = { kind: 'hasFlag', flagId: 'flag_never_set' };

    const result = analyzeReachability(gatedInitial);

    expect(result.reachableSceneIds.has('scene_courtyard')).toBe(false);
    expect(
      result.diagnostics.some(
        (d) =>
          d.code === 'unreachable_scene' &&
          d.target.kind === 'scene' &&
          d.target.sceneId === 'scene_courtyard',
      ),
    ).toBe(true);
  });

  it('reports state_space_truncated warning without false unreachable errors when maxStates is exceeded', () => {
    const result = analyzeReachability(minimalOpenInvestigation, 1);

    expect(result.truncated).toBe(true);
    expect(result.diagnostics.map((d) => d.code)).toEqual(['state_space_truncated']);
    expect(result.diagnostics[0]?.severity).toBe('warning');
  });

  it('distinguishes states whose entity ids contain commas or pipes', () => {
    const scenario = cloneScenario(minimalOpenInvestigation);
    scenario.investigation.facts.push(
      {
        id: 'a,b',
        title: 'Combined',
        detail: 'Single fact with comma in id.',
        truthStatus: 'true',
        tags: [],
      },
      {
        id: 'a',
        title: 'Part A',
        detail: 'First part.',
        truthStatus: 'true',
        tags: [],
      },
      {
        id: 'b',
        title: 'Part B',
        detail: 'Second part.',
        truthStatus: 'true',
        tags: [],
      },
    );
    const courtyard = scenario.investigation.scenes[0];
    if (!courtyard) {
      throw new Error('expected courtyard scene');
    }
    courtyard.actions.push(
      {
        id: 'act_grant_combined',
        label: 'Grant combined fact',
        effect: { grantFacts: ['a,b'] },
        spotlightHandoutIds: [],
      },
      {
        id: 'act_grant_split',
        label: 'Grant split facts',
        requires: { kind: 'not', condition: { kind: 'hasFact', factId: 'a,b' } },
        effect: { grantFacts: ['a', 'b'] },
        spotlightHandoutIds: [],
      },
    );
    scenario.investigation.endings.push({
      id: 'end_requires_split_a',
      title: 'Split Ending',
      scope: { kind: 'global' },
      requires: { kind: 'hasFact', factId: 'a' },
      summaryMarkdown: 'Reachable only when fact a is granted.',
    });

    const result = analyzeReachability(scenario);

    expect(result.reachableEndingIds.has('end_requires_split_a')).toBe(true);
    expect(
      result.diagnostics.some(
        (d) =>
          d.code === 'unreachable_ending' &&
          d.target.kind === 'ending' &&
          d.target.endingId === 'end_requires_split_a',
      ),
    ).toBe(false);
  });
});
