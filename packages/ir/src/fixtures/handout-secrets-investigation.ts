import type { ScenarioIR } from '../archetypes/investigation/scenario.js';

export const handoutSecretsInvestigation: ScenarioIR = {
  schemaVersion: 1,
  id: 'scenario_archive_handouts',
  revisionId: 'rev_0001',
  title: 'Ledger of Ash',
  archetype: 'investigation',
  preplay: {
    trailer: 'Two specialists are summoned to a burning archive with different briefings.',
    summary:
      'An external auditor and a night watch officer investigate a missing ledger inside a smoke-filled archive while navigating conflicting briefings.',
    playerCountRange: { min: 2, max: 2 },
    estimatedMinutes: 90,
    characterCreationNotes: ['HO1 and HO2 know each other professionally.'],
    contentWarnings: [],
  },
  decisionGates: [],
  investigation: {
    facts: [
      {
        id: 'fact_ho1_invitation',
        title: 'Private Summons',
        detail: 'HO1 was secretly asked to verify the archive seal.',
        truthStatus: 'true',
        tags: ['ho1'],
      },
      {
        id: 'fact_ho2_missing_key',
        title: 'Missing Vault Key',
        detail: 'HO2 knows the vault key disappeared yesterday evening.',
        truthStatus: 'true',
        tags: ['ho2'],
      },
      {
        id: 'fact_stolen_ledger',
        title: 'Ledger Taken by Archivist',
        detail: 'The archivist hid the ledger inside the stove chimney.',
        truthStatus: 'true',
        tags: ['truth'],
      },
      {
        id: 'fact_decoy_alibi',
        title: 'Claimed Electrical Fire',
        detail: 'The archivist claims the ledger burned in an accidental spark.',
        truthStatus: 'false',
        tags: ['deception'],
      },
      {
        id: 'fact_ho1_midgame_memo',
        title: 'Ciphered Margin Note',
        detail: 'Only HO1 recognizes the handwriting on the soot-stained slip.',
        truthStatus: 'true',
        tags: ['ho1', 'midgame_secret'],
      },
    ],
    flags: [
      {
        id: 'flag_ho2_suspicious',
        description: 'HO2 suspects inside involvement from the start.',
        tags: ['ho2'],
      },
      {
        id: 'flag_archivist_confronted',
        description: 'The archivist was confronted with contradicting evidence.',
        tags: ['social'],
      },
    ],
    items: [
      {
        id: 'item_brass_badge',
        name: 'Inspector Brass Badge',
        description: 'Grants authority to inspect sealed archive drawers.',
        tags: ['ho1'],
      },
    ],
    handouts: [
      {
        id: 'ho_1',
        title: 'HO1: External Auditor',
        publicSummary: 'Invited to certify the archive transfer.',
        secretMarkdown: 'You hold the inspector badge and were warned the seal may be forged.',
        initialFacts: ['fact_ho1_invitation'],
        initialFlags: [],
        initialItems: ['item_brass_badge'],
      },
      {
        id: 'ho_2',
        title: 'HO2: Night Watch',
        publicSummary: 'Assigned to guard the archive wing.',
        secretMarkdown: 'You noticed the vault key went missing before the fire started.',
        initialFacts: ['fact_ho2_missing_key'],
        initialFlags: ['flag_ho2_suspicious'],
        initialItems: [],
      },
    ],
    npcs: [
      {
        id: 'npc_archivist',
        name: 'Archivist Kurosawa',
        roleplayGuide: 'Polite, overly eager to wrap up the inspection.',
        initialStatus: 'active',
        tags: ['suspect'],
        knowledge: [
          {
            factId: 'fact_stolen_ledger',
            knowledge: 'knows_truth',
            disclosure: 'lies',
            coverFactId: 'fact_decoy_alibi',
            revealRequires: { kind: 'hasFlag', flagId: 'flag_archivist_confronted' },
          },
        ],
        relations: [],
      },
    ],
    initialSceneIds: ['scene_reading_room'],
    scenes: [
      {
        id: 'scene_reading_room',
        title: 'Smoke-Stained Reading Room',
        phaseLabel: 'Act 1',
        trigger: 'optional',
        actions: [
          {
            id: 'act_confront_archivist',
            label: 'Confront the archivist using the missing key testimony',
            requires: { kind: 'hasFact', factId: 'fact_ho2_missing_key' },
            spotlightHandoutIds: ['ho_2'],
            effect: {
              setFlags: ['flag_archivist_confronted'],
              grantFacts: ['fact_stolen_ledger'],
              npcStatusTransitions: [{ npcId: 'npc_archivist', to: 'unavailable' }],
            },
          },
        ],
        checks: [
          {
            id: 'chk_read_margin_note',
            intentDomain: 'analysis.document',
            purpose: 'Decode the charred margin note using auditor cipher conventions',
            difficultyBand: 'standard',
            requires: { kind: 'hasItem', itemId: 'item_brass_badge' },
            spotlightHandoutIds: ['ho_1'],
            onSuccess: {
              grantFacts: ['fact_ho1_midgame_memo'],
            },
            onFailure: {
              kind: 'no_progress',
            },
          },
        ],
        blocks: [
          {
            blockId: 'blk_reading_public',
            kind: 'read_aloud',
            visibility: { scope: 'public' },
            markdown: 'Ash drifts across long oak tables while the archivist straightens folders.',
            referencedFactIds: [],
            referencedCheckIntentIds: [],
            referencedItemIds: [],
            referencedDecisionGateIds: [],
          },
          {
            blockId: 'blk_ho1_secret_slip',
            kind: 'secret_handout',
            visibility: { scope: 'handouts', handoutIds: ['ho_1'] },
            markdown: 'Only HO1 recognizes the director signature on the charred slip.',
            referencedFactIds: ['fact_ho1_midgame_memo'],
            referencedCheckIntentIds: ['chk_read_margin_note'],
            referencedItemIds: ['item_brass_badge'],
            referencedDecisionGateIds: [],
          },
          {
            blockId: 'blk_archivist_lie',
            kind: 'dialogue',
            visibility: { scope: 'public' },
            speakerNpcId: 'npc_archivist',
            markdown: '"A faulty lamp sparked near the ledger shelf. Nothing survived."',
            referencedFactIds: ['fact_decoy_alibi'],
            referencedCheckIntentIds: [],
            referencedItemIds: [],
            referencedDecisionGateIds: [],
          },
        ],
        nextSceneIds: [],
      },
    ],
    endings: [
      {
        id: 'end_ledger_recovered',
        title: 'Ledger Recovered',
        scope: { kind: 'global' },
        requires: { kind: 'hasFact', factId: 'fact_stolen_ledger' },
        summaryMarkdown: 'The intact ledger is pulled from the chimney before dawn.',
      },
      {
        id: 'end_ho1_quiet_report',
        title: 'Auditor Silent Seal',
        scope: { kind: 'handout', handoutId: 'ho_1' },
        requires: {
          kind: 'allOf',
          conditions: [
            { kind: 'hasFact', factId: 'fact_stolen_ledger' },
            { kind: 'hasFact', factId: 'fact_ho1_midgame_memo' },
          ],
        },
        summaryMarkdown: 'HO1 files a confidential addendum identifying the true patron.',
      },
    ],
  },
  reviewThreads: [],
};
