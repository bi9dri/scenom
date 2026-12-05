module epistemic_consistency {
  type KnowledgeEntry = {
    factId: str,
    knowledge: str,
    disclosure: str,
    coverFactId: str,
  }

  type DialogueDiagnostic = {
    kind: str,
    severity: str,
  }

  pure def classifyEpistemicSeverity(kind: str): str =
    if (kind == "speaker_unavailable")
      "error"
    else
      "warning"

  pure def makeDiagnostic(kind: str): DialogueDiagnostic = {
    kind: kind,
    severity: classifyEpistemicSeverity(kind),
  }

  pure def evaluateDialogueConsistency(
    npcStatus: str,
    entry: KnowledgeEntry,
    spokenFactId: str,
    revealConditionMet: bool
  ): Set[DialogueDiagnostic] =
    val availabilityDiags =
      if (npcStatus == "unavailable")
        Set(makeDiagnostic("speaker_unavailable"))
      else
        Set()
    val knowledgeDiags =
      if (spokenFactId != entry.factId)
        Set()
      else if (entry.knowledge == "unaware")
        Set(makeDiagnostic("unaware_fact_spoken"))
      else if (entry.knowledge == "believes_false")
        Set(makeDiagnostic("believes_false_speaks_truth"))
      else if (entry.disclosure == "withholds" and not(revealConditionMet))
        Set(makeDiagnostic("withheld_fact_leaked"))
      else if (entry.disclosure == "lies" and not(revealConditionMet))
        Set(makeDiagnostic("lying_truth_leaked"))
      else
        Set()
    availabilityDiags.union(knowledgeDiags)

  pure val ARCHIVIST_LEDGER_ENTRY: KnowledgeEntry = {
    factId: "fact_stolen_ledger",
    knowledge: "knows_truth",
    disclosure: "lies",
    coverFactId: "fact_decoy_alibi",
  }

  pure val CARETAKER_WEAKNESS_ENTRY: KnowledgeEntry = {
    factId: "fact_resonance_weakness",
    knowledge: "unaware",
    disclosure: "open",
    coverFactId: "",
  }

  var npcStatus: str
  var revealConditionMet: bool
  var lastDiagnostics: Set[DialogueDiagnostic]

  action init = all {
    npcStatus' = "active",
    revealConditionMet' = false,
    lastDiagnostics' = Set(),
  }

  action speak(spokenFactId: str): bool = all {
    npcStatus' = npcStatus,
    revealConditionMet' = revealConditionMet,
    lastDiagnostics' = evaluateDialogueConsistency(
      npcStatus,
      ARCHIVIST_LEDGER_ENTRY,
      spokenFactId,
      revealConditionMet
    ),
  }

  action confrontAndDepart: bool = all {
    npcStatus == "active",
    npcStatus' = "unavailable",
    revealConditionMet' = true,
    lastDiagnostics' = Set(),
  }

  action confrontWithoutDeparture: bool = all {
    npcStatus == "active",
    not(revealConditionMet),
    npcStatus' = "active",
    revealConditionMet' = true,
    lastDiagnostics' = Set(),
  }

  action step = any {
    speak("fact_decoy_alibi"),
    speak("fact_stolen_ledger"),
    confrontWithoutDeparture,
    confrontAndDepart,
  }

  invariant onlyUnavailableSpeakerIsError =
    lastDiagnostics.forall(d =>
      (d.severity == "error") iff (d.kind == "speaker_unavailable")
    )

  run activeArchivistLyingIsConsistentTest =
    init
      .then(speak("fact_decoy_alibi"))
      .then(all {
        assert(lastDiagnostics == Set()),
        npcStatus' = npcStatus,
        revealConditionMet' = revealConditionMet,
        lastDiagnostics' = lastDiagnostics,
      })

  run activeArchivistLeakingTruthEarlyIsWarningTest =
    init
      .then(speak("fact_stolen_ledger"))
      .then(all {
        assert(lastDiagnostics == Set({ kind: "lying_truth_leaked", severity: "warning" })),
        npcStatus' = npcStatus,
        revealConditionMet' = revealConditionMet,
        lastDiagnostics' = lastDiagnostics,
      })

  run activeArchivistRevealingAfterConfrontationIsConsistentTest =
    init
      .then(confrontWithoutDeparture)
      .then(speak("fact_stolen_ledger"))
      .then(all {
        assert(lastDiagnostics == Set()),
        npcStatus' = npcStatus,
        revealConditionMet' = revealConditionMet,
        lastDiagnostics' = lastDiagnostics,
      })

  run departedArchivistSpeakingIsErrorTest =
    init
      .then(confrontAndDepart)
      .then(speak("fact_decoy_alibi"))
      .then(all {
        assert(lastDiagnostics == Set({ kind: "speaker_unavailable", severity: "error" })),
        npcStatus' = npcStatus,
        revealConditionMet' = revealConditionMet,
        lastDiagnostics' = lastDiagnostics,
      })

  run unawareNpcSpeakingFactIsWarningTest =
    init.then(all {
      val diags = evaluateDialogueConsistency(
        "active",
        CARETAKER_WEAKNESS_ENTRY,
        "fact_resonance_weakness",
        false
      )
      all {
        assert(diags == Set({ kind: "unaware_fact_spoken", severity: "warning" })),
        npcStatus' = npcStatus,
        revealConditionMet' = revealConditionMet,
        lastDiagnostics' = lastDiagnostics,
      }
    })
}
