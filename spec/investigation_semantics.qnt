module investigation_semantics {
  type Effect = {
    grantFacts: Set[str],
    revokeFacts: Set[str],
    setFlags: Set[str],
    clearFlags: Set[str],
    grantItems: Set[str],
    removeItems: Set[str],
    npcTransitions: str -> str,
  }

  type WorldState = {
    facts: Set[str],
    flags: Set[str],
    items: Set[str],
    visitedScenes: Set[str],
    npcStatuses: str -> str,
  }

  pure val EMPTY_EFFECT: Effect = {
    grantFacts: Set(),
    revokeFacts: Set(),
    setFlags: Set(),
    clearFlags: Set(),
    grantItems: Set(),
    removeItems: Set(),
    npcTransitions: Map(),
  }

  pure def updateSet(base: Set[str], additions: Set[str], removals: Set[str]): Set[str] =
    base.union(additions).exclude(removals)

  pure def applyNpcTransitions(
    statuses: str -> str,
    transitions: str -> str
  ): str -> str =
    transitions.keys().fold(statuses, (acc, npcId) => acc.put(npcId, transitions.get(npcId)))

  pure def applyEffect(state: WorldState, eff: Effect): WorldState = {
    facts: updateSet(state.facts, eff.grantFacts, eff.revokeFacts),
    flags: updateSet(state.flags, eff.setFlags, eff.clearFlags),
    items: updateSet(state.items, eff.grantItems, eff.removeItems),
    visitedScenes: state.visitedScenes,
    npcStatuses: applyNpcTransitions(state.npcStatuses, eff.npcTransitions),
  }

  pure def classifyReachabilitySeverity(issueKind: str): str =
    if (issueKind == "unreachable_scene" or issueKind == "unreachable_ending")
      "error"
    else
      "warning"

  pure val ALL_SCENES: Set[str] = Set("scene_courtyard", "scene_belfry")
  pure val FORCED_SCENES: Set[str] = Set("scene_belfry")
  pure val ALL_ENDINGS: Set[str] = Set("end_dawn_chime", "end_silent_retreat")

  pure def sceneEntryReady(sceneId: str, s: WorldState): bool =
    if (sceneId == "scene_courtyard")
      true
    else if (sceneId == "scene_belfry")
      s.flags.contains("flag_belfry_unlocked")
    else
      false

  pure def pendingForcedScenes(s: WorldState, fired: Set[str]): Set[str] =
    FORCED_SCENES.filter(sceneId => not(fired.contains(sceneId)) and sceneEntryReady(sceneId, s))

  pure def endingReady(endingId: str, s: WorldState): bool =
    if (endingId == "end_dawn_chime")
      s.facts.contains("fact_gear_jam") and s.flags.contains("flag_ward_broken")
    else if (endingId == "end_silent_retreat")
      s.flags.contains("flag_belfry_unlocked") and not(s.flags.contains("flag_ward_broken"))
    else
      false

  var world: WorldState
  var currentScene: str
  var attemptedChecks: Set[str]
  var firedForcedScenes: Set[str]
  var reachedEndings: Set[str]

  action init = all {
    world' = {
      facts: Set(),
      flags: Set(),
      items: Set(),
      visitedScenes: Set("scene_courtyard"),
      npcStatuses: Map("npc_caretaker" -> "active"),
    },
    currentScene' = "scene_courtyard",
    attemptedChecks' = Set(),
    firedForcedScenes' = Set(),
    reachedEndings' = Set(),
  }

  action triggerForcedScene(sceneId: str): bool = all {
    pendingForcedScenes(world, firedForcedScenes).contains(sceneId),
    world' = { ...world, visitedScenes: world.visitedScenes.union(Set(sceneId)) },
    currentScene' = sceneId,
    attemptedChecks' = attemptedChecks,
    firedForcedScenes' = firedForcedScenes.union(Set(sceneId)),
    reachedEndings' = reachedEndings,
  }

  action performAction(actionId: str): bool = all {
    pendingForcedScenes(world, firedForcedScenes) == Set(),
    any {
      all {
        actionId == "act_ask_caretaker",
        currentScene == "scene_courtyard",
        world' = applyEffect(world, {
          ...EMPTY_EFFECT,
          grantFacts: Set("fact_gear_jam"),
          setFlags: Set("flag_belfry_unlocked"),
        }),
      },
      all {
        actionId == "act_show_receipt",
        currentScene == "scene_courtyard",
        world.facts.contains("fact_dusty_receipt"),
        world' = applyEffect(world, {
          ...EMPTY_EFFECT,
          grantFacts: Set("fact_baker_rumor"),
          setFlags: Set("flag_chatted_about_bread"),
        }),
      },
    },
    currentScene' = currentScene,
    attemptedChecks' = attemptedChecks,
    firedForcedScenes' = firedForcedScenes,
    reachedEndings' = reachedEndings,
  }

  action attemptCheck(checkId: str, succeeded: bool): bool = all {
    pendingForcedScenes(world, firedForcedScenes) == Set(),
    not(attemptedChecks.contains(checkId)),
    any {
      all {
        checkId == "chk_inspect_workshop",
        currentScene == "scene_courtyard",
        world' = if (succeeded)
          applyEffect(world, {
            ...EMPTY_EFFECT,
            grantItems: Set("item_tuning_fork"),
            grantFacts: Set("fact_resonance_weakness"),
          })
        else
          applyEffect(world, {
            ...EMPTY_EFFECT,
            grantFacts: Set("fact_dusty_receipt"),
          }),
      },
      all {
        checkId == "chk_force_wedge",
        currentScene == "scene_belfry",
        world' = if (succeeded)
          applyEffect(world, {
            ...EMPTY_EFFECT,
            setFlags: Set("flag_ward_broken"),
          })
        else
          world,
      },
    },
    currentScene' = currentScene,
    attemptedChecks' = attemptedChecks.union(Set(checkId)),
    firedForcedScenes' = firedForcedScenes,
    reachedEndings' = reachedEndings,
  }

  action triggerGimmick(gimmickId: str): bool = all {
    pendingForcedScenes(world, firedForcedScenes) == Set(),
    gimmickId == "gim_tuning_fork",
    currentScene == "scene_belfry",
    world.items.contains("item_tuning_fork"),
    world.facts.contains("fact_resonance_weakness"),
    world' = applyEffect(world, {
      ...EMPTY_EFFECT,
      setFlags: Set("flag_ward_broken"),
    }),
    currentScene' = currentScene,
    attemptedChecks' = attemptedChecks,
    firedForcedScenes' = firedForcedScenes,
    reachedEndings' = reachedEndings,
  }

  action resolveEnding(endingId: str): bool = all {
    pendingForcedScenes(world, firedForcedScenes) == Set(),
    ALL_ENDINGS.contains(endingId),
    endingReady(endingId, world),
    world' = world,
    currentScene' = currentScene,
    attemptedChecks' = attemptedChecks,
    firedForcedScenes' = firedForcedScenes,
    reachedEndings' = reachedEndings.union(Set(endingId)),
  }

  action step =
    if (pendingForcedScenes(world, firedForcedScenes) != Set())
      nondet sceneId = oneOf(pendingForcedScenes(world, firedForcedScenes))
      triggerForcedScene(sceneId)
    else
      any {
        performAction("act_ask_caretaker"),
        performAction("act_show_receipt"),
        nondet succeeded = oneOf(Set(true, false))
        attemptCheck("chk_inspect_workshop", succeeded),
        nondet succeeded = oneOf(Set(true, false))
        attemptCheck("chk_force_wedge", succeeded),
        triggerGimmick("gim_tuning_fork"),
        nondet endingId = oneOf(ALL_ENDINGS)
        resolveEnding(endingId),
      }

  invariant firedForcedMustBeVisited =
    firedForcedScenes.subseteq(world.visitedScenes)

  invariant validNpcStatuses =
    world.npcStatuses.keys().forall(npcId =>
      world.npcStatuses.get(npcId) == "active" or world.npcStatuses.get(npcId) == "unavailable"
    )

  invariant currentSceneMustBeVisited =
    world.visitedScenes.contains(currentScene)

  invariant noUnreadyEndingReached =
    reachedEndings.forall(e => ALL_ENDINGS.contains(e))

  observation obsDawnChimeReached =
    reachedEndings.contains("end_dawn_chime")

  observation obsSilentRetreatReached =
    reachedEndings.contains("end_silent_retreat")

  observation obsFlavorChainReached =
    world.facts.contains("fact_baker_rumor") and world.flags.contains("flag_chatted_about_bread")

  observation obsForcedBelfryTriggered =
    firedForcedScenes.contains("scene_belfry")

  run forcedPreemptionTest =
    init
      .then(performAction("act_ask_caretaker"))
      .then(all {
        assert(pendingForcedScenes(world, firedForcedScenes) == Set("scene_belfry")),
        triggerForcedScene("scene_belfry"),
      })
      .then(all {
        assert(currentScene == "scene_belfry"),
        assert(firedForcedScenes.contains("scene_belfry")),
        world' = world,
        currentScene' = currentScene,
        attemptedChecks' = attemptedChecks,
        firedForcedScenes' = firedForcedScenes,
        reachedEndings' = reachedEndings,
      })

  run forcedPreemptionBlocksCheckTest =
    init
      .then(performAction("act_ask_caretaker"))
      .then(attemptCheck("chk_inspect_workshop", true))
      .fail()

  run checkOnceOnlyBlocksRetryTest =
    init
      .then(attemptCheck("chk_inspect_workshop", false))
      .then(attemptCheck("chk_inspect_workshop", true))
      .fail()

  run flavorChainFromFailureTest =
    init
      .then(attemptCheck("chk_inspect_workshop", false))
      .then(all {
        assert(attemptedChecks.contains("chk_inspect_workshop")),
        assert(world.facts.contains("fact_dusty_receipt")),
        performAction("act_show_receipt"),
      })
      .then(all {
        assert(world.facts.contains("fact_baker_rumor")),
        assert(world.flags.contains("flag_chatted_about_bread")),
        world' = world,
        currentScene' = currentScene,
        attemptedChecks' = attemptedChecks,
        firedForcedScenes' = firedForcedScenes,
        reachedEndings' = reachedEndings,
      })

  run reachabilitySeverityPolicyTest =
    init.then(all {
      assert(classifyReachabilitySeverity("unreachable_scene") == "error"),
      assert(classifyReachabilitySeverity("unreachable_ending") == "error"),
      assert(classifyReachabilitySeverity("deadlock_on_all_checks_failed") == "warning"),
      assert(classifyReachabilitySeverity("single_check_failure_locks_ending") == "warning"),
      assert(classifyReachabilitySeverity("single_check_failure_locks_scene") == "warning"),
      world' = world,
      currentScene' = currentScene,
      attemptedChecks' = attemptedChecks,
      firedForcedScenes' = firedForcedScenes,
      reachedEndings' = reachedEndings,
    })
}
