import type { ScenarioIR } from '../archetypes/investigation/scenario.js';

export const minimalOpenInvestigation: ScenarioIR = {
  schemaVersion: 1,
  id: 'scenario_clocktower_open',
  revisionId: 'rev_0001',
  title: '鳴らない鐘楼',
  archetype: 'investigation',
  preplay: {
    trailer: '深夜零時に止まった町の鐘。それでも振り子だけは、音もなく揺れ続けている。',
    summary: '探索者たちは夜明けまでに閉鎖された古い時計塔を調べ、鐘が止まった理由を突き止める。',
    playerCountRange: { min: 2, max: 4 },
    estimatedMinutes: 120,
    characterCreationNotes: ['雪深い町の時計塔を訪れる何らかの理由を持っていること。'],
    contentWarnings: [],
  },
  decisionGates: [
    {
      id: 'gate_premise',
      stage: 'premise',
      prompt: '鐘楼の仕掛けを守る主障害の構造を選ぶ',
      options: [
        {
          id: 'opt_counterweight',
          label: '共鳴障壁と音叉による解除ギミック',
          summary: '探索で見つけた音叉を使うと、終盤の障壁を安全に解除できる。',
          tradeoffs: ['丁寧な探索が終盤の有利な展開に直結する'],
        },
        {
          id: 'opt_pure_puzzle',
          label: '純粋な暗号解読のみ',
          summary: '終盤に戦闘や危険場面を置かず、推理のみで解決する。',
          tradeoffs: ['派手なクライマックスを期待する卓では緊張感が抑えめになる'],
        },
      ],
      selectedOptionId: 'opt_counterweight',
      rationale: '探索で手に入れたアイテムが終盤の展開へ直接つながる手触りを重視した。',
      decidedAt: '2026-12-05T00:00:00.000Z',
    },
  ],
  investigation: {
    facts: [
      {
        id: 'fact_gear_jam',
        title: '脱進機の銀のくさび',
        detail: '主歯車の隙間に銀製のくさびが打ち込まれ、鐘の回転を止めている。',
        truthStatus: 'true',
        tags: ['clockwork'],
      },
      {
        id: 'fact_resonance_weakness',
        title: '共鳴障壁の弱点周波数',
        detail: '青銅の音叉を鳴らすと、鐘楼を覆う音の障壁が砕け散る。',
        truthStatus: 'true',
        tags: ['gimmick'],
      },
      {
        id: 'fact_dusty_receipt',
        title: '古いパン屋の領収書',
        detail: '十年前に食パンを十二斤買ったときの色褪せた領収書。',
        truthStatus: 'true',
        tags: ['flavor'],
      },
      {
        id: 'fact_baker_rumor',
        title: '引退したパン職人の逸話',
        detail: '管理人によれば、昔のパン屋はよくお釣りの計算を間違えていたらしい。',
        truthStatus: 'true',
        tags: ['flavor'],
      },
    ],
    flags: [
      {
        id: 'flag_belfry_unlocked',
        description: '上層鐘楼へのハッチが解錠された',
        tags: ['progression'],
      },
      {
        id: 'flag_ward_broken',
        description: '鐘楼の共鳴障壁が解除された',
        tags: ['climax'],
      },
      {
        id: 'flag_chatted_about_bread',
        description: '管理人とパン屋の領収書について雑談した',
        tags: ['flavor'],
      },
    ],
    items: [
      {
        id: 'item_tuning_fork',
        name: '青銅の音叉',
        description: '時計塔の音階印が刻まれた古い調律用の音叉。',
        abstractEffect: '時計塔の鐘に同調した音響障壁を打ち消す。',
        tags: ['key_item'],
      },
    ],
    handouts: [],
    npcs: [
      {
        id: 'npc_caretaker',
        name: '管理人・森',
        roleplayGuide: '口調は穏やかでゆっくり。時計塔の機構に誇りを持っている。',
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
        title: '時計塔の中庭と作業場',
        phaseLabel: '導入・探索',
        trigger: 'optional',
        actions: [
          {
            id: 'act_ask_caretaker',
            label: '管理人・森に止まった鐘の事情を尋ねる',
            spotlightHandoutIds: [],
            effect: {
              grantFacts: ['fact_gear_jam'],
              setFlags: ['flag_belfry_unlocked'],
            },
          },
          {
            id: 'act_show_receipt',
            label: '管理人・森にパン屋の領収書を見せて雑談する',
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
            purpose: '作業台の下に隠された音響道具の収納棚に気づく',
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
              costNote: '事件とは無関係な古い領収書だけが見つかる。',
            },
          },
        ],
        blocks: [
          {
            blockId: 'blk_courtyard_intro',
            kind: 'read_aloud',
            visibility: { scope: 'public' },
            markdown: '雪が降り積もる鉄階段の先に、沈黙した石造りの時計塔がそびえている。',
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
            markdown:
              '「誰かが内側から脱進機にくさびを噛ませたようです。上のハッチは開けておきましたよ」',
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
        title: '上層鐘楼',
        phaseLabel: '終盤・クライマックス',
        trigger: 'forced',
        entryRequires: { kind: 'hasFlag', flagId: 'flag_belfry_unlocked' },
        actions: [],
        checks: [
          {
            id: 'chk_force_wedge',
            intentDomain: 'physical.athletics',
            purpose: '音圧に抗いながら銀のくさびを力ずくで引き抜く',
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
            markdown: '探索者が青銅の音叉を持ち込んでいる場合、判定なしで共鳴障壁を解除してよい。',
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
            title: '共鳴の番人',
            kind: 'combat',
            description: '主歯車に近づく者を音の衝撃波が弾き返す。',
            gimmicks: [
              {
                id: 'gim_tuning_fork',
                label: '青銅の音叉を打ち鳴らす',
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
                label: '障壁の解除',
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
        title: '夜明けの鐘が鳴る',
        scope: { kind: 'global' },
        requires: {
          kind: 'allOf',
          conditions: [
            { kind: 'hasFact', factId: 'fact_gear_jam' },
            { kind: 'hasFlag', flagId: 'flag_ward_broken' },
          ],
        },
        summaryMarkdown: '鐘楼は本来のリズムを取り戻し、雪の町に夜明けの音が響き渡る。',
      },
      {
        id: 'end_silent_retreat',
        title: '終わらない夜',
        scope: { kind: 'global' },
        requires: {
          kind: 'allOf',
          conditions: [
            { kind: 'hasFlag', flagId: 'flag_belfry_unlocked' },
            { kind: 'not', condition: { kind: 'hasFlag', flagId: 'flag_ward_broken' } },
          ],
        },
        summaryMarkdown: '探索者たちは障壁に押し戻され、鐘が沈黙したまま塔から撤退する。',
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
          body: '雪の夜の不気味な静けさがもう少し際立つ描写にしたい。',
          createdAt: '2026-12-05T01:00:00.000Z',
        },
      ],
    },
  ],
};
