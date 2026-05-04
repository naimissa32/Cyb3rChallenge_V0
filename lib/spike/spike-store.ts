"use client"

import { create } from "zustand"

import {
  applyStealthCollapse,
  buildInitialFSM,
  tickFSM,
  type FSMContext,
  type FSMEffect,
} from "@/lib/spike/attacker-fsm"
import { OAUTH_ABUSE_SCENARIO } from "@/lib/spike/oauth-scenario"
import {
  buildSurfaceKey,
  getCompletedAttackerActions,
  resolveArtifacts,
} from "@/lib/spike/artifact-resolver"
import type {
  ActionQuality,
  SpikeCard,
  SpikeCardId,
  SpikeChatMessage,
  SpikeDecisionLog,
  SpikeEdge,
  SpikeGameState,
  SpikeNode,
  SpikeOutcome,
  SpikeScenario,
  TrapId,
} from "@/types/spike"

const SCORE_BASE = 1000
const TICK_MS = 1000

interface SpikeStoreState extends SpikeGameState {
  fsm: FSMContext | null
  loadScenario: (scenarioId: "oauth-abuse") => void
  startGame: () => void
  pause: () => void
  resume: () => void
  tick: () => void
  selectCard: (cardId: SpikeCardId | null) => void
  playCard: (cardId: SpikeCardId, target: { nodeId?: string; edgeId?: string; unlock?: { key: string; value: string; hint: string } }) => void
  setArtifactFilter: (filter: "all" | "signal" | "noise") => void
  setArtifactSearch: (q: string) => void
  selectArtifactKey: (key: string | null) => void
  reset: () => void
  endGame: (outcome: SpikeOutcome) => void
}

const INITIAL: SpikeGameState = {
  scenario: null,
  screen: "brief",
  startedAt: 0,
  elapsedSeconds: 0,
  paused: false,
  cards: [],
  nodes: [],
  edges: [],
  attackerState: "recon",
  attackerResources: { stealth: 100, initiative: 15, threatLevel: 0 },
  attackerCurrentNodeId: "",
  attackerActionsTaken: 0,
  attackerCurrentExecution: null,
  unlockedArtifactIds: [],
  artifactsByCard: {},
  flags: [],
  cardUnlocks: [],
  log: [],
  score: SCORE_BASE,
  outcome: "in-progress",
  chat: [],
  pendingPressure: null,
  selectedCardId: null,
  selectedArtifactKey: null,
  artifactFilter: "all",
  artifactSearch: "",
}

let tickInterval: ReturnType<typeof setInterval> | null = null

export const useSpikeStore = create<SpikeStoreState>((set, get) => ({
  ...INITIAL,
  fsm: null,

  loadScenario: (id) => {
    if (id !== "oauth-abuse") return
    const scenario: SpikeScenario = OAUTH_ABUSE_SCENARIO

    const cards: SpikeCard[] = scenario.cards.map((c) => ({ ...c, charges: c.initialCharges, cooldownUntil: 0 }))
    const nodes: SpikeNode[] = scenario.nodes.map((n) => ({ ...n }))
    const edges: SpikeEdge[] = scenario.edges.map((e) => ({ ...e }))
    const fsm = buildInitialFSM(scenario.attackerSeed, nodes, edges)

    const chat: SpikeChatMessage[] = [
      {
        id: "msg-init-1",
        role: "security-lead",
        text: "Buenas, te paso el incidente. Detectamos un consent grant de una OAuth app sospechosa hace pocos minutos. Necesito que tomes el lead.",
        timestamp: 0,
      },
      {
        id: "msg-init-2",
        role: "security-lead",
        text: "Empezá por leer la alerta sobre el nodo de la app. El resto del environment todavía no está mapeado.",
        timestamp: 1,
      },
    ]

    set({
      ...INITIAL,
      scenario,
      cards,
      nodes,
      edges,
      attackerResources: { ...scenario.attackerSeed.initialResources },
      attackerCurrentNodeId: scenario.attackerSeed.initialNodeId,
      fsm,
      chat,
    })
  },

  startGame: () => {
    if (tickInterval) clearInterval(tickInterval)
    set({ screen: "playing", startedAt: Date.now(), paused: false })
    tickInterval = setInterval(() => {
      get().tick()
    }, TICK_MS)
  },

  pause: () => set({ paused: true }),
  resume: () => set({ paused: false }),

  tick: () => {
    const state = get()
    if (state.paused || state.screen !== "playing" || !state.scenario || !state.fsm) return

    const elapsed = state.elapsedSeconds + 1
    const tickResult = tickFSM(state.fsm)
    const effects = tickResult.effects
    const fsm = tickResult.next

    // Apply effects to mutable game state
    let nodes = state.nodes
    let edges = state.edges
    let attackerCurrentNodeId = state.attackerCurrentNodeId
    let attackerActionsTaken = state.attackerActionsTaken
    let attackerCurrentExecution = state.attackerCurrentExecution
    let outcome: SpikeOutcome = state.outcome
    let screen: SpikeGameState["screen"] = state.screen
    const newChat: SpikeChatMessage[] = []

    for (const eff of effects) {
      if (eff.kind === "edge-traverse-start") {
        attackerCurrentExecution = { edgeId: eff.edgeId, etaSeconds: eff.etaSeconds }
      } else if (eff.kind === "edge-traverse-complete") {
        const edge = edges.find((e) => e.id === eff.edgeId)
        if (edge) {
          edges = edges.map((e) =>
            e.id === eff.edgeId ? { ...e, visibility: "traversed" } : e
          )
          nodes = nodes.map((n) =>
            n.id === eff.toNodeId
              ? {
                  ...n,
                  compromised: true,
                  visibility: n.visibility === "hidden" ? "discovered" : n.visibility,
                }
              : n
          )
          attackerCurrentNodeId = eff.toNodeId
          attackerActionsTaken += 1
          attackerCurrentExecution = null
          newChat.push({
            id: `msg-attack-${Date.now()}`,
            role: "system",
            text: `⚠ Atacante completó traversal sobre ${edge.id} → ${eff.toNodeId}.`,
            timestamp: elapsed,
          })
        }
      } else if (eff.kind === "edge-traverse-blocked") {
        attackerCurrentExecution = null
        newChat.push({
          id: `msg-block-${Date.now()}`,
          role: "system",
          text: `✓ Edge ${eff.edgeId} bloqueado a tiempo. Atacante intentando pivot.`,
          timestamp: elapsed,
        })
      } else if (eff.kind === "outcome-breach") {
        outcome = "breach"
        screen = "debrief"
        newChat.push({
          id: `msg-breach-${Date.now()}`,
          role: "system",
          text: `🚨 BREACH — atacante alcanzó objetivo via ${eff.via}.`,
          timestamp: elapsed,
        })
      } else if (eff.kind === "outcome-aborted") {
        // Don't auto-end yet; wait for player to document or for explicit endgame.
        newChat.push({
          id: `msg-abort-${Date.now()}`,
          role: "system",
          text: `Atacante se retiró: ${eff.reason}. Cerrá el incidente cuando termines.`,
          timestamp: elapsed,
        })
      }
    }

    // Stealth collapse if attacker pushed too hard
    if (fsm.resources.stealth === 0) {
      const collapsed = applyStealthCollapse(nodes, edges)
      nodes = collapsed.nodes
      edges = collapsed.edges
    }

    // Trigger trap mode B (social pressure) once attacker has reached user-x
    // and the user hasn't yet collected evidence on the oauth app.
    let pendingPressure = state.pendingPressure
    if (
      !pendingPressure &&
      state.scenario.traps.some((t) => t.id === "T1") &&
      attackerActionsTaken >= 1 &&
      !state.log.some((l) => l.cardId === "collect-evidence" && l.targetId === "n-oauth-app")
    ) {
      const t1 = state.scenario.traps.find((t) => t.id === "T1")
      if (t1?.socialPressureMessage) {
        pendingPressure = t1.id
        newChat.push({
          id: `msg-pressure-${Date.now()}`,
          role: "security-lead",
          text: t1.socialPressureMessage,
          timestamp: elapsed,
          isPressure: true,
          trapId: t1.id,
        })
      }
    }

    set({
      elapsedSeconds: elapsed,
      attackerState: fsm.state,
      attackerResources: fsm.resources,
      attackerCurrentNodeId,
      attackerActionsTaken,
      attackerCurrentExecution,
      nodes,
      edges,
      fsm,
      outcome,
      screen,
      chat: newChat.length > 0 ? [...state.chat, ...newChat] : state.chat,
      pendingPressure,
    })

    // Force-end if breach
    if (screen === "debrief" && tickInterval) {
      clearInterval(tickInterval)
      tickInterval = null
    }

    // Hard timeout: 12 minutes
    if (elapsed >= 720 && screen === "playing") {
      get().endGame(outcome === "in-progress" ? "breach" : outcome)
    }
  },

  selectCard: (cardId) => set({ selectedCardId: cardId }),

  playCard: (cardId, target) => {
    const state = get()
    if (!state.scenario || state.screen !== "playing") return

    const card = state.cards.find((c) => c.id === cardId)
    if (!card) return
    if (card.charges === 0) return
    if (card.cooldownUntil > state.elapsedSeconds) return

    // Validate target type
    if (card.targetKind === "node" && !target.nodeId) return
    if (card.targetKind === "edge" && !target.edgeId) return

    // Validate node-type allowed
    if (card.targetKind === "node" && card.validNodeTypes && target.nodeId) {
      const node = state.nodes.find((n) => n.id === target.nodeId)
      if (!node || !card.validNodeTypes.includes(node.type)) return
    }

    // ─── Trap detection (T1: eradicate-root before collect-evidence on oauth-app) ──
    let trapTriggered: TrapId | null = null
    if (cardId === "eradicate-root") {
      const trap = state.scenario.traps.find((t) => t.id === "T1")
      if (trap) {
        const collectedFirst = state.log.some(
          (l) => l.cardId === "collect-evidence" && l.targetId === "n-oauth-app"
        )
        if (!collectedFirst) trapTriggered = "T1"
      }
    }

    // ─── Resolve artifacts surfaced by this play ────────────────────────────────
    const completedActions = getCompletedAttackerActions(
      state.scenario,
      state.attackerCurrentNodeId,
      state.attackerActionsTaken,
      state.attackerState
    )
    const resolved = resolveArtifacts({
      scenario: state.scenario,
      cardId,
      targetNodeId: target.nodeId ?? null,
      targetEdgeId: target.edgeId ?? null,
      completedAttackerActions: completedActions,
      unlockParam: target.unlock,
    })

    const surfaceKey = buildSurfaceKey(
      cardId,
      target.nodeId ?? null,
      target.edgeId ?? null,
      target.unlock?.value
    )

    // ─── Apply effects ──────────────────────────────────────────────────────────
    let nodes = state.nodes
    let edges = state.edges
    let cardUnlocks = [...state.cardUnlocks]
    const flags = new Set(state.flags)
    const newChat: SpikeChatMessage[] = []

    for (const art of resolved.artifacts) {
      if (art.revealsNodeId) {
        nodes = nodes.map((n) =>
          n.id === art.revealsNodeId && n.visibility === "hidden"
            ? { ...n, visibility: "discovered" }
            : n
        )
      }
      if (art.revealsEdgeId) {
        edges = edges.map((e) =>
          e.id === art.revealsEdgeId && e.visibility === "unknown"
            ? { ...e, visibility: "inferred" }
            : e
        )
      }
      if (art.unlocks) {
        for (const u of art.unlocks) {
          const exists = cardUnlocks.some(
            (cu) => cu.cardId === u.cardId && cu.paramKey === u.paramKey && cu.paramValue === u.paramValue
          )
          if (!exists) {
            cardUnlocks.push({ ...u, consumed: false })
          }
        }
      }
      if (art.flags) art.flags.forEach((f) => flags.add(f))
    }

    // Card-specific effects beyond corpus
    if (cardId === "block-edge" && target.edgeId) {
      edges = edges.map((e) => (e.id === target.edgeId ? { ...e, blocked: true } : e))
      newChat.push({
        id: `msg-action-${Date.now()}`,
        role: "system",
        text: `→ block-edge aplicado sobre ${target.edgeId}.`,
        timestamp: state.elapsedSeconds,
      })
    }
    if (cardId === "contain-primary" && target.nodeId) {
      nodes = nodes.map((n) => (n.id === target.nodeId ? { ...n, contained: true } : n))
    }
    if (cardId === "eradicate-root" && target.nodeId) {
      nodes = nodes.map((n) =>
        n.id === target.nodeId ? { ...n, contained: true, compromised: false } : n
      )
      edges = edges.map((e) =>
        e.from === target.nodeId || e.to === target.nodeId ? { ...e, blocked: true } : e
      )
    }

    // analyze-alert special: reveals foothold's outbound edges + adjacent nodes
    if (cardId === "analyze-alert" && target.nodeId) {
      edges = edges.map((e) =>
        e.from === target.nodeId && e.visibility === "unknown"
          ? { ...e, visibility: "inferred" }
          : e
      )
      const reachable = state.edges.filter((e) => e.from === target.nodeId).map((e) => e.to)
      nodes = nodes.map((n) =>
        reachable.includes(n.id) && n.visibility === "hidden"
          ? { ...n, visibility: "discovered" }
          : n
      )
    }

    // Consume unlock if used
    if (target.unlock) {
      cardUnlocks = cardUnlocks.map((cu) =>
        cu.cardId === cardId && cu.paramKey === target.unlock?.key && cu.paramValue === target.unlock.value
          ? { ...cu, consumed: true }
          : cu
      )
    }

    // ─── Update card state ──────────────────────────────────────────────────────
    const newCharges = card.charges < 0 ? -1 : card.charges - 1
    const newCooldownUntil = card.cooldownSeconds > 0 ? state.elapsedSeconds + card.cooldownSeconds : 0
    const cards = state.cards.map((c) =>
      c.id === card.id ? { ...c, charges: newCharges, cooldownUntil: newCooldownUntil } : c
    )

    // ─── Score + quality ────────────────────────────────────────────────────────
    let scoreDelta = 0
    let quality: ActionQuality = "acceptable"
    const optimal = state.scenario.optimalSequence
    const seqIdx = state.log.length
    if (optimal[seqIdx] === cardId) {
      quality = "optimal"
      scoreDelta += 30
    } else if (trapTriggered) {
      quality = "trap"
      const trap = state.scenario.traps.find((t) => t.id === trapTriggered)
      scoreDelta -= trap?.penaltyPoints ?? 25
    } else if (resolved.signalCount > 0) {
      scoreDelta += 10
    }

    // Bonus: each new signal artifact discovered
    const newSignalIds = resolved.artifacts
      .filter((a) => a.isSignal)
      .map((a) => a.id)
      .filter((id) => !state.unlockedArtifactIds.includes(id))
    scoreDelta += newSignalIds.length * 5

    const newLogEntry: SpikeDecisionLog = {
      id: `dec-${Date.now()}`,
      timestamp: state.elapsedSeconds,
      cardId,
      targetId: target.nodeId ?? target.edgeId ?? null,
      artifactsSurfacedIds: resolved.artifacts.map((a) => a.id),
      quality,
      trapTriggered,
      fsmStateAtDecision: state.attackerState,
      scoreDelta,
    }

    const allUnlockedIds = Array.from(
      new Set([...state.unlockedArtifactIds, ...resolved.artifacts.map((a) => a.id)])
    )

    const artifactsByCard = {
      ...state.artifactsByCard,
      [surfaceKey]: resolved.artifacts.map((a) => a.id),
    }

    set({
      cards,
      nodes,
      edges,
      cardUnlocks,
      flags: Array.from(flags),
      log: [...state.log, newLogEntry],
      score: Math.max(0, state.score + scoreDelta),
      unlockedArtifactIds: allUnlockedIds,
      artifactsByCard,
      chat: newChat.length > 0 ? [...state.chat, ...newChat] : state.chat,
      selectedCardId: null,
      selectedArtifactKey: surfaceKey,
      pendingPressure: trapTriggered ? null : state.pendingPressure,
    })

    // If document-findings was played, end game
    if (cardId === "document-findings") {
      get().endGame(computeOutcome(get()))
    }
  },

  setArtifactFilter: (filter) => set({ artifactFilter: filter }),
  setArtifactSearch: (q) => set({ artifactSearch: q }),
  selectArtifactKey: (key) => set({ selectedArtifactKey: key }),

  endGame: (outcome) => {
    if (tickInterval) {
      clearInterval(tickInterval)
      tickInterval = null
    }
    set({ outcome, screen: "debrief" })
  },

  reset: () => {
    if (tickInterval) {
      clearInterval(tickInterval)
      tickInterval = null
    }
    set({ ...INITIAL, fsm: null })
  },
}))

// ─── Outcome derivation ──────────────────────────────────────────────────────

function computeOutcome(state: SpikeStoreState): SpikeOutcome {
  const dataNodes = state.nodes.filter((n) => n.type === "data")
  const dataCompromised = dataNodes.filter((n) => n.compromised && !n.contained).length
  const trapsTriggered = state.log.filter((l) => l.trapTriggered !== null).length
  const evidenceCollected = state.log.some(
    (l) => l.cardId === "collect-evidence" && l.targetId === "n-oauth-app"
  )
  const oauthEradicated = state.nodes.find((n) => n.id === "n-oauth-app")?.contained ?? false
  const allDataSafe = dataNodes.every((n) => !n.compromised || n.contained)

  if (dataCompromised > 0) return "breach"
  if (trapsTriggered > 0 && allDataSafe) return "collateral"
  if (allDataSafe && evidenceCollected && oauthEradicated && trapsTriggered === 0) return "perfect"
  if (allDataSafe && evidenceCollected) return "standard"
  if (allDataSafe) return "forensic-win"
  return "in-progress"
}

// helper exposed for tests/debrief
export { computeOutcome }
export type { FSMEffect }
