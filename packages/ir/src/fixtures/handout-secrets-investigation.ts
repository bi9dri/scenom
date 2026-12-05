import type { ScenarioIR } from '../archetypes/investigation/scenario.js';

export const handoutSecretsInvestigation: ScenarioIR = {
  schemaVersion: 1,
  id: 'scenario_archive_handouts',
  revisionId: 'rev_0001',
  title: '灰の台帳',
  archetype: 'investigation',
  preplay: {
    trailer: '煙の燻る古文書庫へ呼ばれた二人の専門家。二人に渡された事前連絡は食い違っていた。',
    summary:
      '外部監査人と夜間警備担当が、それぞれの秘匿情報を抱えながら焼失した台帳の行方と内部関与の真相を探る。',
    playerCountRange: { min: 2, max: 2 },
    estimatedMinutes: 90,
    characterCreationNotes: ['HO1 と HO2 は仕事上の面識がある。'],
    contentWarnings: [],
  },
  decisionGates: [],
  investigation: {
    facts: [
      {
        id: 'fact_ho1_invitation',
        title: '極秘の監査要請',
        detail: 'HO1 は古文書庫の封印が本物か確かめるよう密かに依頼されていた。',
        truthStatus: 'true',
        tags: ['ho1'],
      },
      {
        id: 'fact_ho2_missing_key',
        title: '消えた書庫の鍵',
        detail: 'HO2 はボヤ騒ぎの前の晩から書庫の合鍵が消えていたことを知っている。',
        truthStatus: 'true',
        tags: ['ho2'],
      },
      {
        id: 'fact_stolen_ledger',
        title: '司書が隠した台帳',
        detail: '司書・黒澤は台帳を燃やさず、ストーブの煙突裏へ隠していた。',
        truthStatus: 'true',
        tags: ['truth'],
      },
      {
        id: 'fact_decoy_alibi',
        title: '漏電火災という弁明',
        detail: '司書は照明の漏電で台帳が焼失したと主張している。',
        truthStatus: 'false',
        tags: ['deception'],
      },
      {
        id: 'fact_ho1_midgame_memo',
        title: '余白の暗号メモ',
        detail: '煤けた紙片の筆跡が館長本人のものであると気づけるのは HO1 だけだ。',
        truthStatus: 'true',
        tags: ['ho1', 'midgame_secret'],
      },
    ],
    flags: [
      {
        id: 'flag_ho2_suspicious',
        description: 'HO2 は当初から内部犯行を疑っている',
        tags: ['ho2'],
      },
      {
        id: 'flag_archivist_confronted',
        description: '矛盾する証拠を突きつけて司書を追及した',
        tags: ['social'],
      },
    ],
    items: [
      {
        id: 'item_brass_badge',
        name: '真鍮の監査証',
        description: '封印された書庫の引き出しを開封する権限を示す徽章。',
        tags: ['ho1'],
      },
    ],
    handouts: [
      {
        id: 'ho_1',
        title: 'HO1：外部監査人',
        publicSummary: '古文書庫の引き継ぎ監査を依頼されて訪れた専門家。',
        secretMarkdown:
          'あなたは真鍮の監査証を預かっており、書庫の封印が偽造された疑いを知らされている。',
        initialFacts: ['fact_ho1_invitation'],
        initialFlags: [],
        initialItems: ['item_brass_badge'],
      },
      {
        id: 'ho_2',
        title: 'HO2：夜間警備担当',
        publicSummary: '古文書庫棟の警備を任されている担当者。',
        secretMarkdown: 'あなたは火災が起きる前から書庫の鍵が紛失していたことに気づいている。',
        initialFacts: ['fact_ho2_missing_key'],
        initialFlags: ['flag_ho2_suspicious'],
        initialItems: [],
      },
    ],
    npcs: [
      {
        id: 'npc_archivist',
        name: '司書・黒澤',
        roleplayGuide: '物腰は丁寧だが、監査を早く切り上げたがるそぶりを見せる。',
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
        title: '煤の残る閲覧室',
        phaseLabel: '第1幕・事情聴取',
        trigger: 'optional',
        actions: [
          {
            id: 'act_confront_archivist',
            label: '鍵の紛失証言をもとに司書を追及する',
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
            purpose: '焦げた余白メモに書かれた監査用略号を読み解く',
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
            markdown:
              '長い樫の机に灰が舞う中、司書の黒澤が落ち着かない手つきで書類束を整えている。',
            referencedFactIds: [],
            referencedCheckIntentIds: [],
            referencedItemIds: [],
            referencedDecisionGateIds: [],
          },
          {
            blockId: 'blk_ho1_secret_slip',
            kind: 'secret_handout',
            visibility: { scope: 'handouts', handoutIds: ['ho_1'] },
            markdown:
              '焦げた紙片の端に記された署名は館長のものだ。これに気づいたのは HO1 だけである。',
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
            markdown:
              '「台帳の棚のすぐそばで照明が漏電しましてね。残念ながら灰しか残りませんでした」',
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
        title: '台帳の回収',
        scope: { kind: 'global' },
        requires: { kind: 'hasFact', factId: 'fact_stolen_ledger' },
        summaryMarkdown: '夜明け前に煙突裏から無傷の台帳が回収され、事件は表沙汰になる。',
      },
      {
        id: 'end_ho1_quiet_report',
        title: '監査人の極秘追伸',
        scope: { kind: 'handout', handoutId: 'ho_1' },
        requires: {
          kind: 'allOf',
          conditions: [
            { kind: 'hasFact', factId: 'fact_stolen_ledger' },
            { kind: 'hasFact', factId: 'fact_ho1_midgame_memo' },
          ],
        },
        summaryMarkdown: 'HO1 は真の依頼主の名を伏せた極秘報告書を本部へ提出する。',
      },
    ],
  },
  reviewThreads: [],
};
