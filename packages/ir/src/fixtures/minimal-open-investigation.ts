import type { ScenarioIR } from '../archetypes/investigation/scenario.js';

export const minimalOpenInvestigation: ScenarioIR = {
  schemaVersion: 1,
  id: 'scenario_clocktower_open',
  revisionId: 'rev_0001',
  title: 'Silent Belfry',
  archetype: 'investigation',
  preplay: {
    trailer: 'The town bell stopped at midnight, yet the pendulum keeps swinging.',
    summary: 'Investigators inspect a sealed clocktower before dawn.',
    playerCountRange: { min: 2, max: 4 },
    estimatedMinutes: 120,
    characterCreationNotes: ['Characters should have a reason to visit the rural clocktower.'],
    contentWarnings: [],
  },
  decisionGates: [
    {
      id: 'gate_premise',
      stage: 'premise',
      prompt: 'Choose the primary barrier protecting the belfry mechanism.',
      options: [
        {
          id: 'opt_counterweight',
          label: 'Resonant counterweight seal',
          summary: 'Finding the tuning fork disables the barrier during the climax.',
          tradeoffs: ['Rewards thorough exploration with a climax gimmick advantage.'],
        },
        {
          id: 'opt_pure_puzzle',
          label: 'Pure cipher lock',
          summary: 'No encounter in the climax; solved purely by deduction.',
          tradeoffs: ['Lower tension for groups expecting an action climax.'],
        },
      ],
      selectedOptionId: 'opt_counterweight',
      rationale: 'Connects exploration items directly to climax encounter options.',
      decidedAt: '2026-12-05T00:00:00.000Z',
    },
  ],
  investigation: {
    facts: [
      {
        id: 'fact_gear_jam',
        title: 'Jammed Escapement',
        detail: 'A silver wedge stops the main gear from completing a cycle.',
        truthStatus: 'true',
        tags: ['clockwork'],
      },
      {
        id: 'fact_resonance_weakness',
        title: 'Resonance Frequency',
        detail: 'Striking the bronze tuning fork shatters the acoustic ward.',
        truthStatus: 'true',
        tags: ['gimmick'],
      },
      {
        id: 'fact_dusty_receipt',
        title: 'Old Bakery Receipt',
        detail: 'A faded receipt for twelve loaves of bread from ten years ago.',
        truthStatus: 'true',
        tags: ['flavor'],
      },
      {
        id: 'fact_baker_rumor',
        title: 'Retired Baker Anecdote',
        detail: 'The caretaker recalls the baker always miscounted change.',
        truthStatus: 'true',
        tags: ['flavor'],
      },
    ],
    flags: [
      {
        id: 'flag_belfry_unlocked',
        description: 'The upper belfry hatch is open.',
        tags: ['progression'],
      },
      {
        id: 'flag_ward_broken',
        description: 'The acoustic ward in the belfry has been disabled.',
        tags: ['climax'],
      },
      {
        id: 'flag_chatted_about_bread',
        description: 'The group joked with the caretaker about the bakery receipt.',
        tags: ['flavor'],
      },
    ],
    items: [
      {
        id: 'item_tuning_fork',
        name: 'Bronze Tuning Fork',
        description: 'Inscribed with the tower pitch mark.',
        abstractEffect: 'Disrupts acoustic barriers tuned to the tower bell.',
        tags: ['key_item'],
      },
    ],
    handouts: [],
    npcs: [
      {
        id: 'npc_caretaker',
        name: 'Caretaker Mori',
        roleplayGuide: 'Speaks slowly, proud of the tower mechanics.',
        initialStatus: 'active',
        tags: ['ally'],
        knowledge: [
          {
            factId: 'fact_gear_jam',
            knowledge: 'knows_truth',
            disclosure: 'open',
          },
          {
            factId: 'fact_resonance_weakness',
            knowledge: 'unaware',
            disclosure: 'open',
          },
        ],
        relations: [],
      },
    ],
    initialSceneIds: ['scene_courtyard'],
    scenes: [
      {
        id: 'scene_courtyard',
        title: 'Clocktower Courtyard',
        phaseLabel: 'Phase 1: Arrival',
        trigger: 'optional',
        actions: [
          {
            id: 'act_ask_caretaker',
            label: 'Ask Caretaker Mori about the stopped bell',
            spotlightHandoutIds: [],
            effect: {
              grantFacts: ['fact_gear_jam'],
              setFlags: ['flag_belfry_unlocked'],
            },
          },
          {
            id: 'act_show_receipt',
            label: 'Ask Caretaker Mori about the bakery receipt',
            requires: { kind: 'hasFact', factId: 'fact_dusty_receipt' },
            spotlightHandoutIds: [],
            effect: {
              grantFacts: ['fact_baker_rumor'],
              setFlags: ['flag_chatted_about_bread'],
            },
          },
        ],
        checks: [
          {
            id: 'chk_inspect_workshop',
            intentDomain: 'perception.visual',
            purpose: 'Spot a hidden compartment beneath the workbench for acoustic tools',
            difficultyBand: 'standard',
            spotlightHandoutIds: [],
            onSuccess: {
              grantItems: ['item_tuning_fork'],
              grantFacts: ['fact_resonance_weakness'],
            },
            onFailure: {
              kind: 'effect',
              effect: {
                grantFacts: ['fact_dusty_receipt'],
              },
              costNote: 'Only an irrelevant old receipt is found.',
            },
          },
        ],
        blocks: [
          {
            blockId: 'blk_courtyard_intro',
            kind: 'read_aloud',
            visibility: { scope: 'public' },
            markdown: 'Snow gathers along the iron steps leading to the silent clocktower.',
            referencedFactIds: [],
            referencedCheckIntentIds: [],
            referencedItemIds: [],
            referencedDecisionGateIds: ['gate_premise'],
          },
          {
            blockId: 'blk_caretaker_dialogue',
            kind: 'dialogue',
            visibility: { scope: 'public' },
            speakerNpcId: 'npc_caretaker',
            markdown: '"Something wedged the escapement from inside. The hatch is unlocked now."',
            referencedFactIds: ['fact_gear_jam'],
            referencedCheckIntentIds: [],
            referencedItemIds: [],
            referencedDecisionGateIds: [],
          },
        ],
        nextSceneIds: ['scene_belfry'],
      },
      {
        id: 'scene_belfry',
        title: 'Upper Belfry',
        phaseLabel: 'Phase 2: Climax',
        trigger: 'forced',
        entryRequires: { kind: 'hasFlag', flagId: 'flag_belfry_unlocked' },
        actions: [],
        checks: [
          {
            id: 'chk_force_wedge',
            intentDomain: 'physical.athletics',
            purpose: 'Pry out the silver wedge under sonic pressure',
            difficultyBand: 'hard',
            spotlightHandoutIds: [],
            onSuccess: {
              setFlags: ['flag_ward_broken'],
            },
            onFailure: {
              kind: 'no_progress',
            },
          },
        ],
        blocks: [
          {
            blockId: 'blk_belfry_gm',
            kind: 'gm_note',
            visibility: { scope: 'gm_only' },
            markdown:
              'If the group brings the tuning fork, allow them to shatter the ward cleanly.',
            referencedFactIds: ['fact_resonance_weakness'],
            referencedCheckIntentIds: ['chk_force_wedge'],
            referencedItemIds: ['item_tuning_fork'],
            referencedDecisionGateIds: ['gate_premise'],
          },
        ],
        nextSceneIds: [],
        encounterModules: [
          {
            id: 'enc_belfry_ward',
            title: 'Resonant Guardian',
            kind: 'combat',
            description: 'Sonic pulses repel anyone approaching the main gear.',
            gimmicks: [
              {
                id: 'gim_tuning_fork',
                label: 'Sound the bronze tuning fork',
                triggerRequires: {
                  kind: 'allOf',
                  conditions: [
                    { kind: 'hasItem', itemId: 'item_tuning_fork' },
                    { kind: 'hasFact', factId: 'fact_resonance_weakness' },
                  ],
                },
                effect: {
                  setFlags: ['flag_ward_broken'],
                },
              },
            ],
            resolutionOutcomes: [
              {
                id: 'res_dispelled',
                label: 'Ward dispelled',
                requires: { kind: 'hasFlag', flagId: 'flag_ward_broken' },
                effect: {
                  setFlags: ['flag_ward_broken'],
                },
              },
            ],
          },
        ],
      },
    ],
    endings: [
      {
        id: 'end_dawn_chime',
        title: 'The Bell Rings at Dawn',
        scope: { kind: 'global' },
        requires: {
          kind: 'allOf',
          conditions: [
            { kind: 'hasFact', factId: 'fact_gear_jam' },
            { kind: 'hasFlag', flagId: 'flag_ward_broken' },
          ],
        },
        summaryMarkdown: 'The belfry resumes its rhythm and the town awakens.',
      },
      {
        id: 'end_silent_retreat',
        title: 'Unfinished Night',
        scope: { kind: 'global' },
        requires: {
          kind: 'allOf',
          conditions: [
            { kind: 'hasFlag', flagId: 'flag_belfry_unlocked' },
            { kind: 'not', condition: { kind: 'hasFlag', flagId: 'flag_ward_broken' } },
          ],
        },
        summaryMarkdown: 'The investigators retreat before the ward overwhelms them.',
      },
    ],
  },
  reviewThreads: [
    {
      id: 'thread_1',
      sceneId: 'scene_courtyard',
      blockId: 'blk_courtyard_intro',
      revisionId: 'rev_0001',
      status: 'open',
      comments: [
        {
          id: 'cmt_1',
          author: 'human',
          body: 'Make the eerie stillness of the snow stand out a bit more.',
          createdAt: '2026-12-05T01:00:00.000Z',
        },
      ],
    },
  ],
};
