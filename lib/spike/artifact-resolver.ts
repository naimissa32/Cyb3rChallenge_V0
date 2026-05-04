// Pure resolver: given a card+target and the current game state, returns
// the subset of artifacts that the corpus exposes. Deterministic, no IO.

import type {
  SpikeArtifact,
  SpikeCardId,
  SpikeScenario,
  AttackerState,
  AttackerActionId,
} from "@/types/spike"

/**
 * Whether an attacker action has *occurred* in the timeline of this game.
 * Each AttackerActionId maps to a runtime condition.
 */
export interface AttackerTimeline {
  /** ordered list of completed attacker actions */
  completed: AttackerActionId[]
  currentState: AttackerState
}

export function getCompletedAttackerActions(
  scenario: SpikeScenario,
  attackerCurrentNodeId: string,
  attackerActionsTaken: number,
  attackerState: AttackerState
): AttackerActionId[] {
  // The consent grant is always done — that's the brief.
  const completed: AttackerActionId[] = ["consent-grant"]

  // If attacker has moved past the initial node, lateral-move occurred.
  if (attackerCurrentNodeId !== scenario.attackerSeed.initialNodeId) {
    completed.push("lateral-move")
  }

  // Discovery is always part of recon over time.
  if (attackerActionsTaken >= 1) completed.push("discovery")

  // Collection happens after the attacker has reached a data-adjacent identity node
  // OR after at least 2 attacker actions.
  if (attackerActionsTaken >= 2) completed.push("collection")

  // Exfiltration only happens in escalate / gameOver.
  if (attackerState === "gameOver") completed.push("exfiltration")

  return completed
}

interface ResolveInput {
  scenario: SpikeScenario
  cardId: SpikeCardId
  targetNodeId: string | null
  targetEdgeId: string | null
  completedAttackerActions: AttackerActionId[]
  /** Optional unlock parameter (e.g. "ip"=185.243.115.94 for query-threat-intel) */
  unlockParam?: { key: string; value: string }
}

export interface ResolveResult {
  artifacts: SpikeArtifact[]
  signalCount: number
  noiseCount: number
}

/**
 * Returns the artifacts a card surfaces, gated by the FSM timeline (you can
 * only see artifacts whose `generatedByAttackerAction` already happened) and
 * by the surfacedBy rules of each artifact.
 */
export function resolveArtifacts(input: ResolveInput): ResolveResult {
  const { scenario, cardId, targetNodeId, targetEdgeId, completedAttackerActions, unlockParam } = input

  const matching = scenario.artifacts.filter((art) => {
    // Time gate: artifact must be from an action that already happened (or null = baseline).
    if (art.generatedByAttackerAction !== null && !completedAttackerActions.includes(art.generatedByAttackerAction)) {
      return false
    }

    // Card+target match: at least one entry in surfacedBy must align.
    const surfaceMatch = art.surfacedBy.some((s) => {
      if (s.cardId !== cardId) return false
      if (s.onNodeId !== undefined && s.onNodeId !== targetNodeId) return false
      if (s.onEdgeId !== undefined && s.onEdgeId !== targetEdgeId) return false
      return true
    })
    if (!surfaceMatch) return false

    // Unlock-param gate: query-threat-intel requires the param.value to match
    // an IoC in the artifact payload.
    if (cardId === "query-threat-intel" && unlockParam) {
      const payload = JSON.stringify(art.payload)
      if (!payload.includes(unlockParam.value)) return false
    }

    return true
  })

  const signalCount = matching.filter((a) => a.isSignal).length
  const noiseCount = matching.filter((a) => !a.isSignal).length
  return { artifacts: matching, signalCount, noiseCount }
}

/** Builds a stable cache key for the (card, target, unlock) tuple. */
export function buildSurfaceKey(
  cardId: SpikeCardId,
  targetNodeId: string | null,
  targetEdgeId: string | null,
  unlockValue?: string
): string {
  return [cardId, targetNodeId ?? "_", targetEdgeId ?? "_", unlockValue ?? "_"].join("::")
}
