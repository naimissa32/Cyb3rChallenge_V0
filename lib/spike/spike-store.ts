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
import {
  ALL_PHASE_SPECS,
  buildActionToast,
  buildPhaseTransitionToast,
  derivePhase,
  deriveMentorMessage,
  deriveNextSuggested,
  triggerFromDecision,
  type MentorTrigger,
  type PhaseSpec,
} from "@/lib/spike/director-engine"
import type {
  ActionQuality,
  DirectorPhase,
  DirectorSuggestion,
  DirectorToast,
  MentorInboxItem,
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
const TOAST_TTL_SECONDS = 5
const STALL_THRESHOLD_SECONDS = 25

interface SpikeStoreState extends SpikeGameState {
  fsm: FSMContext | null
  loadScenario: (scenarioId: "oauth-abuse") => void
  startGame: () => void
  pause: () => void
  resume: () => void
  tick: () => void
  selectCard: (cardId: SpikeCardId | null) => void
  playCard: (
    cardId: SpikeCardId,
    target: { nodeId?: string; edgeId?: string; unlock?: { key: string; value: string; hint: string } },
  ) => void
  setArtifactFilter: (filter: "all" | "signal" | "noise") => void
  setArtifactSearch: (q: string) => void
  selectArtifactKey: (key: string | null) => void
  dismissToast: (id: string) => void
  reset: () => void
  endGame: (outcome: SpikeOutcome) => void
}

const phaseSpecToDirector = (spec: PhaseSpec): DirectorPhase => ({
  id: spec.id,
  index: spec.index,
  label: spec.label,
  objective: spec.objective,
  tip: spec.tip,
})

const INITIAL_PHASE: DirectorPhase = phaseSpecToDirector(ALL_PHASE_SPECS[0]!)
const INITIAL_SUGGESTION: DirectorSuggestion = {
  cardId: "analyze-alert",
  targetNodeId: "n-oauth-app",
  targetEdgeId: null,
  reason: "Empezá leyendo la alerta sobre la app maliciosa.",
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
  phase: INITIAL_PHASE,
  suggestion: INITIAL_SUGGESTION,
  toasts: [],
  mentorInbox: [],
  triggersFired: [],
  lastActionAt: 0,
}

let tickInterval: ReturnType<typeof setInterval> | null = null

// ─── Director helper ────────────────────────────────────────────────────────
// Centralizes phase recompute + suggestion recompute + mentor spawn + toasts.
// Returns the *next* slice that should be merged into state.

interface DirectorOutput {
  phase: DirectorPhase
  suggestion: DirectorSuggestion
  toasts: DirectorToast[]
  mentorInbox: MentorInboxItem[]
  triggersFired: string[]
}

function withTtl(toast: ReturnType<typeof buildActionToast>, elapsed: number): DirectorToast | null {
  if (!toast) return null
  return { ...toast, expiresAt: elapsed + TOAST_TTL_SECONDS }
}

function spawnMentor(
  trigger: MentorTrigger,
  state: SpikeGameState,
  elapsed: number,
): { inbox: MentorInboxItem; chat: SpikeChatMessage } | null {
  if (state.triggersFired.includes(trigger)) return null
  const msg = deriveMentorMessage(trigger, state)
  if (!msg) return null
  const id = `mentor-${trigger}-${elapsed}`
  return {
    inbox: { id, trigger, text: msg.text, cta: msg.cta, timestamp: elapsed },
    chat: {
      id,
      role: "security-lead",
      text: msg.cta ? `${msg.text}\n${msg.cta}` : msg.text,
      timestamp: elapsed,
    },
  }
}

function recomputeDirectorAfterDecision(
  state: SpikeGameState,
  decision: SpikeDecisionLog,
  artifactCount: number,
  newSignalCount: number,
  elapsed: number,
): DirectorOutput & { extraChat: SpikeChatMessage[] } {
  const spec = derivePhase(state)
  const suggestion = deriveNextSuggested(state)

  const toasts: DirectorToast[] = state.toasts.filter((t) => t.expiresAt > elapsed)
  const actionToast = withTtl(buildActionToast(decision, artifactCount, newSignalCount), elapsed)
  if (actionToast) toasts.push(actionToast)

  // Phase transition toast
  if (spec.id !== state.phase.id) {
    toasts.push({ ...buildPhaseTransitionToast(state.phase as unknown as PhaseSpec, spec, elapsed), expiresAt: elapsed + TOAST_TTL_SECONDS })
  }

  // Mentor message
  const mentorInbox = [...state.mentorInbox]
  const triggersFired = [...state.triggersFired]
  const extraChat: SpikeChatMessage[] = []

  const trigger = triggerFromDecision(decision, state)
  if (trigger) {
    const spawned = spawnMentor(trigger, state, elapsed)
    if (spawned) {
      mentorInbox.push(spawned.inbox)
      extraChat.push(spawned.chat)
      triggersFired.push(trigger)
    }
  }

  return {
    phase: phaseSpecToDirector(spec),
    suggestion,
    toasts,
    mentorInbox,
    triggersFired,
    extraChat,
  }
}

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

    // Initial mentor message (scenario-started) drives the first chat
    const startedMsg = deriveMentorMessage("scenario-started", { ...INITIAL, scenario })
    const chat: SpikeChatMessage[] = startedMsg
      ? [
          {
            id: "msg-init-1",
            role: "security-lead",
            text: `${startedMsg.text}\n${startedMsg.cta}`,
            timestamp: 0,
          },
        ]
      : []
    const mentorInbox: MentorInboxItem[] = startedMsg
      ? [
          {
            id: "msg-init-1",
            trigger: "scenario-started",
            text: startedMsg.text,
            cta: startedMsg.cta,
            timestamp: 0,
          },
        ]
      : []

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
      mentorInbox,
      triggersFired: ["scenario-started"],
      phase: INITIAL_PHASE,
      suggestion: INITIAL_SUGGESTION,
    })
  },

  startGame: () => {
    if (tickInterval) clearInterval(tickInterval)
    set({ screen: "playing", startedAt: Date.now(), paused: false, lastActionAt: 0 })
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
    const newToasts: DirectorToast[] = []
    let mentorInbox = [...state.mentorInbox]
    let triggersFired = [...state.triggersFired]

    let attackerJustCompletedTraversal = false

    for (const eff of effects) {
      if (eff.kind === "edge-traverse-start") {
        attackerCurrentExecution = { edgeId: eff.edgeId, etaSeconds: eff.etaSeconds }
        newToasts.push({
          id: `toast-exec-${eff.edgeId}-${elapsed}`,
          tone: "warning",
          title: `⚠ Atacante ejecutando · ${eff.ttp}`,
          detail: `ETA ${eff.etaSeconds}s — bloqueá el edge`,
          expiresAt: elapsed + TOAST_TTL_SECONDS,
        })
      } else if (eff.kind === "edge-traverse-complete") {
        const edge = edges.find((e) => e.id === eff.edgeId)
        if (edge) {
          edges = edges.map((e) => (e.id === eff.edgeId ? { ...e, visibility: "traversed" } : e))
          nodes = nodes.map((n) =>
            n.id === eff.toNodeId
              ? {
                  ...n,
                  compromised: true,
                  visibility: n.visibility === "hidden" ? "discovered" : n.visibility,
                }
              : n,
          )
          attackerCurrentNodeId = eff.toNodeId
          attackerActionsTaken += 1
          attackerCurrentExecution = null
          attackerJustCompletedTraversal = true
          newChat.push({
            id: `msg-attack-${Date.now()}`,
            role: "system",
            text: `⚠ Atacante completó traversal · ${edge.id} → ${eff.toNodeId}.`,
            timestamp: elapsed,
          })
          newToasts.push({
            id: `toast-traversal-${eff.edgeId}-${elapsed}`,
            tone: "danger",
            title: "Atacante avanzó un nodo",
            detail: "Tu ventana se está cerrando — actuá",
            expiresAt: elapsed + TOAST_TTL_SECONDS,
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

    // Mentor: attacker traversal trigger
    if (attackerJustCompletedTraversal) {
      const spawned = spawnMentor("attacker-completed-traversal", state, elapsed)
      if (spawned) {
        mentorInbox.push(spawned.inbox)
        newChat.push(spawned.chat)
        triggersFired.push("attacker-completed-traversal")
      }
    }

    // Mentor: stall detection
    if (
      elapsed - state.lastActionAt >= STALL_THRESHOLD_SECONDS &&
      !triggersFired.includes(`stalled-${state.lastActionAt}`)
    ) {
      const spawned = spawnMentor("stalled-no-action", state, elapsed)
      if (spawned) {
        const stallId = `stalled-${state.lastActionAt}`
        const stallInbox = { ...spawned.inbox, id: stallId, trigger: stallId }
        const stallChat = { ...spawned.chat, id: stallId }
        mentorInbox.push(stallInbox)
        newChat.push(stallChat)
        triggersFired.push(stallId)
      }
    }

    // Build merged toasts (filter expired + push new)
    const livingToasts = state.toasts.filter((t) => t.expiresAt > elapsed)
    const mergedToasts = [...livingToasts, ...newToasts]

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
      toasts: mergedToasts,
      mentorInbox,
      triggersFired,
    })

    if (screen === "debrief" && tickInterval) {
      clearInterval(tickInterval)
      tickInterval = null
    }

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

    if (card.targetKind === "node" && !target.nodeId) return
    if (card.targetKind === "edge" && !target.edgeId) return

    if (card.targetKind === "node" && card.validNodeTypes && target.nodeId) {
      const node = state.nodes.find((n) => n.id === target.nodeId)
      if (!node || !card.validNodeTypes.includes(node.type)) return
    }

    let trapTriggered: TrapId | null = null
    if (cardId === "eradicate-root") {
      const trap = state.scenario.traps.find((t) => t.id === "T1")
      if (trap) {
        const collectedFirst = state.log.some(
          (l) => l.cardId === "collect-evidence" && l.targetId === "n-oauth-app",
        )
        if (!collectedFirst) trapTriggered = "T1"
      }
    }

    const completedActions = getCompletedAttackerActions(
      state.scenario,
      state.attackerCurrentNodeId,
      state.attackerActionsTaken,
      state.attackerState,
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
      target.unlock?.value,
    )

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
            : n,
        )
      }
      if (art.revealsEdgeId) {
        edges = edges.map((e) =>
          e.id === art.revealsEdgeId && e.visibility === "unknown"
            ? { ...e, visibility: "inferred" }
            : e,
        )
      }
      if (art.unlocks) {
        for (const u of art.unlocks) {
          const exists = cardUnlocks.some(
            (cu) => cu.cardId === u.cardId && cu.paramKey === u.paramKey && cu.paramValue === u.paramValue,
          )
          if (!exists) {
            cardUnlocks.push({ ...u, consumed: false })
          }
        }
      }
      if (art.flags) art.flags.forEach((f) => flags.add(f))
    }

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
        n.id === target.nodeId ? { ...n, contained: true, compromised: false } : n,
      )
      edges = edges.map((e) =>
        e.from === target.nodeId || e.to === target.nodeId ? { ...e, blocked: true } : e,
      )
    }

    if (cardId === "analyze-alert" && target.nodeId) {
      edges = edges.map((e) =>
        e.from === target.nodeId && e.visibility === "unknown" ? { ...e, visibility: "inferred" } : e,
      )
      const reachable = state.edges.filter((e) => e.from === target.nodeId).map((e) => e.to)
      nodes = nodes.map((n) =>
        reachable.includes(n.id) && n.visibility === "hidden" ? { ...n, visibility: "discovered" } : n,
      )
    }

    if (target.unlock) {
      cardUnlocks = cardUnlocks.map((cu) =>
        cu.cardId === cardId && cu.paramKey === target.unlock?.key && cu.paramValue === target.unlock.value
          ? { ...cu, consumed: true }
          : cu,
      )
    }

    const newCharges = card.charges < 0 ? -1 : card.charges - 1
    const newCooldownUntil = card.cooldownSeconds > 0 ? state.elapsedSeconds + card.cooldownSeconds : 0
    const cards = state.cards.map((c) =>
      c.id === card.id ? { ...c, charges: newCharges, cooldownUntil: newCooldownUntil } : c,
    )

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
      new Set([...state.unlockedArtifactIds, ...resolved.artifacts.map((a) => a.id)]),
    )

    const artifactsByCard = {
      ...state.artifactsByCard,
      [surfaceKey]: resolved.artifacts.map((a) => a.id),
    }

    // Build the updated state slice for Director
    const stateForDirector: SpikeGameState = {
      ...state,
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
    }

    const director = recomputeDirectorAfterDecision(
      stateForDirector,
      newLogEntry,
      resolved.artifacts.length,
      newSignalIds.length,
      state.elapsedSeconds,
    )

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
      chat: director.extraChat.length > 0 || newChat.length > 0
        ? [...state.chat, ...newChat, ...director.extraChat]
        : state.chat,
      selectedCardId: null,
      selectedArtifactKey: surfaceKey,
      pendingPressure: trapTriggered ? null : state.pendingPressure,
      phase: director.phase,
      suggestion: director.suggestion,
      toasts: director.toasts,
      mentorInbox: director.mentorInbox,
      triggersFired: director.triggersFired,
      lastActionAt: state.elapsedSeconds,
    })

    if (cardId === "document-findings") {
      get().endGame(computeOutcome(get()))
    }
  },

  setArtifactFilter: (filter) => set({ artifactFilter: filter }),
  setArtifactSearch: (q) => set({ artifactSearch: q }),
  selectArtifactKey: (key) => set({ selectedArtifactKey: key }),

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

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
    (l) => l.cardId === "collect-evidence" && l.targetId === "n-oauth-app",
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

export { computeOutcome }
export type { FSMEffect }
