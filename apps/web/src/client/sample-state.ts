import type { CapabilityProfile, Diagnostic, ProfileBinding } from '@scenom/ir';

export const initialPersonalProfile: CapabilityProfile = {
  id: 'profile_local_demo',
  ownerUserId: 'local_gm',
  label: '個人用 探索プロファイル（デモ）',
  visibility: 'private',
  capabilities: [
    {
      id: 'cap_visual_observation',
      name: '視覚観察',
      description: '微細な痕跡や違和感に気づく能力',
      coversDomains: ['perception.visual', 'investigation.search'],
    },
    {
      id: 'cap_athletic_force',
      name: '筋力・運動',
      description: '物理的な障害を取り除く・踏ん張る能力',
      coversDomains: ['physical.athletics'],
    },
    {
      id: 'cap_document_analysis',
      name: '文書解析',
      description: '筆跡・暗号・記録の整合性を読み解く能力',
      coversDomains: ['analysis.document'],
    },
  ],
};

export const initialBindingsByScenario: Record<string, ProfileBinding> = {
  scenario_clocktower_open: {
    scenarioId: 'scenario_clocktower_open',
    profileId: initialPersonalProfile.id,
    mappings: [
      {
        checkIntentId: 'chk_inspect_workshop',
        capabilityId: 'cap_visual_observation',
        confidence: 'manual',
      },
      {
        checkIntentId: 'chk_force_wedge',
        capabilityId: null,
        confidence: 'suggested',
      },
    ],
    npcStatNotes: {
      npc_caretaker: '非戦闘員。塔の構造に詳しく、協力的な進行役。',
    },
    itemRuleNotes: {
      item_tuning_fork: '鐘楼で鳴らすと共鳴障壁を解除（判定不要のギミック起動）。',
    },
  },
  scenario_archive_handouts: {
    scenarioId: 'scenario_archive_handouts',
    profileId: initialPersonalProfile.id,
    mappings: [
      {
        checkIntentId: 'chk_read_margin_note',
        capabilityId: 'cap_document_analysis',
        confidence: 'manual',
      },
    ],
    npcStatNotes: {
      npc_archivist: '追及されると退場する想定の重要参考人。',
    },
    itemRuleNotes: {},
  },
};

export const previewDiagnosticsByScenario: Record<string, Diagnostic[]> = {
  scenario_clocktower_open: [
    {
      id: 'diag_open_1',
      code: 'unbound_check_intent',
      category: 'binding',
      severity: 'warning',
      message: '判定 chk_force_wedge が能力プロファイルに未割当です（目的表記のまま表示中）。',
      target: {
        kind: 'check',
        sceneId: 'scene_belfry',
        checkIntentId: 'chk_force_wedge',
      },
    },
    {
      id: 'diag_open_2',
      code: 'single_check_failure_locks_ending',
      category: 'reachability',
      severity: 'warning',
      message:
        'chk_inspect_workshop と chk_force_wedge の双方に失敗すると end_dawn_chime に到達できなくなります（end_silent_retreat は到達可能）。',
      target: {
        kind: 'ending',
        endingId: 'end_dawn_chime',
      },
    },
  ],
  scenario_archive_handouts: [
    {
      id: 'diag_ho_1',
      code: 'lying_truth_note',
      category: 'consistency',
      severity: 'info',
      message:
        'Archivist Kurosawa は fact_stolen_ledger に対し偽事実 fact_decoy_alibi を語る設定です。発言ブロックの整合を確認済み。',
      target: {
        kind: 'block',
        sceneId: 'scene_reading_room',
        blockId: 'blk_archivist_lie',
      },
    },
    {
      id: 'diag_ho_2',
      code: 'npc_departure_watch',
      category: 'consistency',
      severity: 'warning',
      message:
        'act_confront_archivist 後に npc_archivist は unavailable になります。後続シーン追加時は発言ブロックの配置に注意してください。',
      target: {
        kind: 'npc',
        npcId: 'npc_archivist',
      },
    },
  ],
};
