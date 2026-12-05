import type { CapabilityProfile, ProfileBinding } from '@scenom/ir';

export const initialPersonalProfile: CapabilityProfile = {
  id: 'profile_local_default',
  ownerUserId: 'local_gm',
  label: '個人用 探索プロファイル（ローカル）',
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
