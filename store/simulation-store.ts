"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"
import { immer } from "zustand/middleware/immer"
import { enableMapSet } from "immer"

enableMapSet()
import { ACTION_EFFECTS, PREMATURE_ACTION_PENALTIES } from "@/lib/simulation/action-effects"
import { parseCommand } from "@/lib/simulation/command-parser"
import type {
  SimulationState,
  Scenario,
  ActionId,
  Effect,
  NodeState,
  EdgeState,
  ThreatLevel,
  GameScreen,
  ScoreEntry,
  TerminalEntry,
  ChatMessage,
  GameAction,
  ActionExecutionLog,
  DecisionQuality,
  SkillProfile,
  DebriefData,
  TerminalCommandLog,
} from "@/types/simulation"

const THREAT_ORDER: ThreatLevel[] = ["low", "medium", "high", "critical"]

function clampThreat(current: ThreatLevel, delta: number): ThreatLevel {
  const idx = THREAT_ORDER.indexOf(current)
  const next = Math.max(0, Math.min(THREAT_ORDER.length - 1, idx + delta))
  return THREAT_ORDER[next]!
}

function nowTimestamp(): string {
  return new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" }) + " UTC"
}

let _msgCounter = 0
function nextMsgId(): string {
  return `msg-${++_msgCounter}-${Date.now()}`
}

// ─── Gameplay debug logger ────────────────────────────────────────────────────
// Logs appear in browser DevTools → Console. Filter by "[SIM]" to isolate.
export const SIM_DEBUG = true  // set to false to silence

const SIM_LOG_STYLES: Record<string, string> = {
  "GAME_START":      "background:#1a3a1a;color:#4ade80;font-weight:bold;padding:2px 6px;border-radius:3px",
  "ACTION":          "background:#1a2a3a;color:#60a5fa;font-weight:bold;padding:2px 6px;border-radius:3px",
  "EFFECT":          "background:#2a1a00;color:#fb923c;padding:2px 6px;border-radius:3px",
  "ATTACKER_EVENT":  "background:#3a1a1a;color:#f87171;font-weight:bold;padding:2px 6px;border-radius:3px",
  "STAGE":           "background:#1a1a3a;color:#a78bfa;font-weight:bold;padding:2px 6px;border-radius:3px",
  "GAME_OVER":       "background:#3a0000;color:#fca5a5;font-weight:bold;padding:2px 6px;border-radius:3px",
  "SCORE":           "background:#1a2a1a;color:#86efac;padding:2px 6px;border-radius:3px",
  "UNLOCK":          "background:#1a1a2a;color:#c4b5fd;padding:2px 6px;border-radius:3px",
  "SCENARIO_BRIEF":  "background:#0f2a2a;color:#22d3ee;font-weight:bold;padding:2px 6px;border-radius:3px",
  "DECISION_STATE":  "background:#2a1a2a;color:#e879f9;font-weight:bold;padding:2px 6px;border-radius:3px",
  "HINT":            "background:#1a1500;color:#fde68a;padding:2px 6px;border-radius:3px",
  "DEBRIEF":         "background:#0a0a2a;color:#93c5fd;font-weight:bold;padding:2px 6px;border-radius:3px",
}

export function simLog(event: string, data?: Record<string, unknown>): void {
  if (!SIM_DEBUG) return
  const style = SIM_LOG_STYLES[event] ?? "color:#94a3b8;padding:2px 6px"
  if (data) {
    console.groupCollapsed(`%c[SIM] ${event}`, style, data)
    for (const [k, v] of Object.entries(data)) {
      console.log(`  ${k}:`, v)
    }
    console.groupEnd()
  } else {
    console.log(`%c[SIM] ${event}`, style)
  }
}

/** Default optimal sequence used when scenario doesn't provide one */
const DEFAULT_OPTIMAL_SEQUENCE: ActionId[] = [
  "assess-alert",
  "collect-evidence",
  "analyze-indicators",
  "map-attack",
  "assess-impact",
  "contain-primary",
  "contain-secondary",
  "eradicate-root",
  "verify-recover",
  "document-findings",
]

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/**
 * Build debrief data from current simulation state.
 * Called when game ends (game-over or success).
 */
function buildDebriefData(s: {
  actionLog: ActionExecutionLog[]
  scenario: Scenario | null
  elapsedSeconds: number
  threatLevel: ThreatLevel
  terminalCommandCount: number
  terminalCommandLog: TerminalCommandLog[]
  artifactsViewedIds: string[]
  terminalHistory: TerminalEntry[]
  pivotTriggered: boolean
  pivotResponseActions: ActionId[]
}): DebriefData {
  const log = s.actionLog
  const optimalSeq = s.scenario?.optimalSequence ?? DEFAULT_OPTIMAL_SEQUENCE
  const actualSeq = log.map((entry) => entry.actionId)

  // Count premature actions as a proxy for threat escalation (each premature decision increases risk)
  const threatEscalations = log.filter((entry) => entry.penaltyApplied < 0).length

  // ── Skill Profile calculation ──
  // Speed: avg response time vs expected (30s per action = max expected)
  const MAX_EXPECTED_MS = 30_000
  const avgResponseMs = log.length > 0
    ? log.reduce((sum, entry) => sum + entry.responseTimeMs, 0) / log.length
    : MAX_EXPECTED_MS
  const speed = clamp(100 - (avgResponseMs / MAX_EXPECTED_MS) * 100, 0, 100)

  // Methodology: % of actions that were optimal or acceptable
  const goodDecisions = log.filter((entry) => entry.quality !== "premature").length
  const methodology = log.length > 0 ? clamp((goodDecisions / log.length) * 100, 0, 100) : 50

  // Risk assessment: inverse of premature actions
  const prematureCount = log.filter((entry) => entry.wasPremature).length
  const riskAssessment = log.length > 0 ? clamp(100 - (prematureCount / log.length) * 100, 0, 100) : 50

  // Technical depth: multi-signal measurement
  // Signal 1 (40pts): Terminal preference — % of actions executed via terminal vs panel
  const terminalActions = log.filter((entry) => entry.executedViaTerminal).length
  const terminalPreference = log.length > 0 ? (terminalActions / log.length) * 40 : 0

  // Signal 2 (30pts): Command diversity — exploratory + status commands beyond minimum
  const cmdLog = s.terminalCommandLog
  const exploratoryCount = cmdLog.filter((c) => c.type === "exploratory").length
  const statusCount = cmdLog.filter((c) => c.type === "status").length
  const helpCount = cmdLog.filter((c) => c.type === "help").length
  // Exploratory commands show initiative (up to 5 give full credit)
  // Status checks show awareness (up to 3 give full credit)
  // Help usage shows orientation (1 is enough)
  const diversityScore =
    Math.min(exploratoryCount / 5, 1) * 15 +
    Math.min(statusCount / 3, 1) * 10 +
    Math.min(helpCount, 1) * 5

  // Signal 3 (30pts): Command volume ratio — overall terminal engagement
  const volumeRatio = Math.min(s.terminalCommandCount / Math.max(log.length * 1.5, 1), 1)
  const volumeScore = volumeRatio * 30

  const technicalDepth = clamp(terminalPreference + diversityScore + volumeScore, 0, 100)

  // Communication: artifact views + status checks relative to available artifacts
  // Status is not in actionLog (terminal handles it directly), so count from terminalHistory
  const totalArtifacts = s.scenario?.artifacts.length ?? 1
  const artifactCoverage = s.artifactsViewedIds.length / Math.max(totalArtifacts, 1)
  const communication = clamp((artifactCoverage * 70) + (Math.min(statusCount, 3) * 10), 0, 100)

  const skillProfile: SkillProfile = {
    speed: Math.round(speed),
    methodology: Math.round(methodology),
    riskAssessment: Math.round(riskAssessment),
    technicalDepth: Math.round(technicalDepth),
    communication: Math.round(communication),
  }

  return {
    actionLog: log,
    skillProfile,
    optimalSequence: optimalSeq,
    actualSequence: actualSeq,
    totalTimeSeconds: s.elapsedSeconds,
    threatEscalations,
    terminalCommandCount: s.terminalCommandCount,
    terminalCommandLog: cmdLog,
    narrative: s.scenario?.challengeDesign?.debriefNarrative ?? null,
    pivotWasTriggered: s.pivotTriggered,
    pivotResponseActions: s.pivotResponseActions,
  }
}

type State = SimulationState

const initialState = {
  screen: "brief" as GameScreen,
  scenario: null,
  currentStageIndex: 0,
  score: 0,
  scoreLog: [] as ScoreEntry[],
  threatLevel: "high" as ThreatLevel,
  elapsedSeconds: 0,
  isGameOver: false,
  gameOverReason: null,
  nodeStates: {} as Record<string, NodeState>,
  edgeStates: {} as Record<string, EdgeState>,
  actions: [] as GameAction[],
  chatMessages: [] as ChatMessage[],
  visibleArtifactIds: new Set<string>(),
  terminalHistory: [] as TerminalEntry[],
  terminalFocusTick: 0,
  // Decision tracking
  actionLog: [] as ActionExecutionLog[],
  actionUnlockedAt: {} as Record<string, number>,
  debriefData: null as DebriefData | null,
  terminalCommandCount: 0,
  terminalCommandLog: [] as TerminalCommandLog[],
  pendingTerminalAction: null as ActionId | null,
  artifactsViewedIds: [] as string[],
  hintCount: 0,
  criticalSinceSeconds: null as number | null,
  idleWarningFired: false,
  pivotTriggered: false,
  pivotResponseActions: [] as ActionId[],
  discoveredEvidenceIds: [] as string[],
}

export const useSimulationStore = create<State>()(
  persist(
  immer((set, get) => ({
    ...initialState,

    // ─── Set scenario (before gameplay begins) ───────────────────────────────

    setScenario: (scenario: Scenario) => {
      set((state) => {
        state.scenario = scenario
        state.screen = "brief"
      })
    },

    // ─── Start ───────────────────────────────────────────────────────────────

    startScenario: (scenario: Scenario) => {
      set((state) => {
        state.screen = "playing"
        state.scenario = scenario
        state.currentStageIndex = 0
        state.score = 0
        state.scoreLog = []
        state.threatLevel = "high"
        state.elapsedSeconds = 0
        state.isGameOver = false
        state.gameOverReason = null

        // Init node states from scenario
        state.nodeStates = {}
        for (const node of scenario.nodes) {
          state.nodeStates[node.id] = node.state
        }

        // Init edge states from scenario
        state.edgeStates = {}
        for (const edge of scenario.edges) {
          state.edgeStates[edge.id] = edge.state
        }

        // Init actions
        state.actions = scenario.actions.map((a) => ({ ...a }))

        // Init chat with initial messages
        state.chatMessages = scenario.initialChat.map((m) => ({
          ...m,
          id: nextMsgId(),
          timestamp: m.timestamp === "now" ? nowTimestamp() : m.timestamp,
        }))

        // Init visible artifacts
        state.visibleArtifactIds = new Set(
          scenario.artifacts.filter((a) => a.visibleOnStart).map((a) => a.id)
        )

        // Init decision tracking
        state.actionLog = []
        state.debriefData = null
        state.terminalCommandCount = 0
        state.terminalCommandLog = []
        state.pendingTerminalAction = null
        state.artifactsViewedIds = []
        state.hintCount = 0
        state.criticalSinceSeconds = null
        state.idleWarningFired = false
        state.pivotTriggered = false
        state.pivotResponseActions = []
        state.discoveredEvidenceIds = []
        // Track when initially available actions were unlocked (t=0)
        state.actionUnlockedAt = {}
        for (const a of scenario.actions) {
          if (a.state === "available" || a.state === "recommended") {
            state.actionUnlockedAt[a.id] = 0
          }
        }

        // Init terminal
        state.terminalHistory = [
          { kind: "system", text: `CyberChallenge Terminal v1.0 · ${scenario.id} · Scope: ${scenario.scope ?? "Unknown"}` },
          { kind: "system", text: "Type 'help' for available commands." },
          { kind: "blank", text: "" },
        ]
      })

      simLog("GAME_START", {
        scenarioId:        scenario.id,
        difficulty:        scenario.difficulty,
        framework:         scenario.category,
        nodes:             scenario.nodes.map((n) => `${n.id}(${n.state})`).join(", "),
        edges:             scenario.edges.map((e) => `${e.id}(${e.state})`).join(", "),
        availableActions:  scenario.actions.filter((a) => a.state === "available" || a.state === "recommended").map((a) => a.id).join(", "),
        lockedActions:     scenario.actions.filter((a) => a.state === "locked").map((a) => a.id).join(", "),
        optimalSequence:   (scenario.optimalSequence ?? DEFAULT_OPTIMAL_SEQUENCE).join(" → "),
        attackerEvents:    scenario.attackerEvents.map((e) => `${e.id}@${e.triggerAfterSeconds}s`).join(", "),
        totalDurationSec:  scenario.stages.filter((s) => s.id !== "debrief").reduce((sum, s) => sum + s.durationSeconds, 0),
        scoreEffectsCheck: scenario.actions
          .filter((a) => a.id !== "status")
          .map((a) => {
            const effects = scenario.actionEffects?.[a.id] ?? []
            const hasScore = effects.some((e) => e.type === "score")
            return `${a.id}:${hasScore ? "✓" : "⚠NO_SCORE"}`
          }).join(", "),
      })
    },

    // ─── Execute action (from action panel) ──────────────────────────────────

    executeAction: (actionId: ActionId) => {
      const state = get()
      const action = state.actions.find((a) => a.id === actionId)
      if (!action || action.state === "locked" || action.state === "executed") return

      const scenarioEffects = state.scenario?.actionEffects?.[actionId]
      const effects = scenarioEffects ?? ACTION_EFFECTS[actionId] ?? []

      // Check for premature-action penalty (scenario-specific or fallback)
      const scenarioPenalties = state.scenario?.prematureActionPenalties
      const penaltyConfig = scenarioPenalties?.[actionId] ?? PREMATURE_ACTION_PENALTIES[actionId]
      const penaltyEffects: Effect[] = []
      let wasPremature = false
      let penaltyApplied = 0
      if (penaltyConfig) {
        const executedIds = state.actions.filter((a) => a.state === "executed").map((a) => a.id)
        const missingReqs = penaltyConfig.requiredFirst.filter((req) => !executedIds.includes(req))
        if (missingReqs.length > 0) {
          wasPremature = true
          penaltyApplied = penaltyConfig.penalty
          penaltyEffects.push({ type: "score", delta: penaltyConfig.penalty })
          penaltyEffects.push({
            type: "chat",
            message: {
              role: "security-lead",
              text: `⚠ ${penaltyConfig.warningMessage}`,
              timestamp: "now",
            },
          })
        }
      }

      // Determine decision quality (3 tiers)
      const optimalSeq = state.scenario?.optimalSequence
      const executedCount = state.actionLog.length
      let quality: DecisionQuality = "acceptable"
      if (wasPremature) {
        quality = "premature"
      } else if (optimalSeq && executedCount < optimalSeq.length && optimalSeq[executedCount] === actionId) {
        quality = "optimal"
      }

      // Calculate response time
      const unlockedAt = state.actionUnlockedAt[actionId] ?? 0
      const responseTimeMs = (state.elapsedSeconds - unlockedAt) * 1000

      // Capture available alternatives at decision moment
      const availableAlternatives = state.actions
        .filter((a) => (a.state === "available" || a.state === "recommended") && a.id !== actionId)
        .map((a) => a.id)

      // Speed bonus: <15s response on medium/hard
      const difficulty = state.scenario?.difficulty ?? "easy"
      const speedBonusEffects: Effect[] = []
      if (difficulty !== "easy" && responseTimeMs < 15000 && responseTimeMs >= 0 && !wasPremature) {
        speedBonusEffects.push({ type: "score", delta: 15 })
      }

      // Log the decision — check if this was triggered from terminal
      const executedViaTerminal = state.pendingTerminalAction === actionId

      // Classify decision speed
      const decisionTimeCategory: ActionExecutionLog["decisionTimeCategory"] =
        responseTimeMs < 5_000 ? "immediate" :
        responseTimeMs < 30_000 ? "deliberate" :
        "hesitant"

      // Resolve telemetry fields from challengeDesign.trapMap (if present)
      const trapDef = state.scenario?.challengeDesign?.trapMap?.[actionId] ?? null
      const trapArchetype = trapDef?.archetype ?? null
      const currentStageId = state.scenario?.stages[state.currentStageIndex]?.id ?? "investigation"
      const isOptimal =
        !wasPremature &&
        !!state.scenario?.optimalSequence &&
        state.actionLog.length < state.scenario.optimalSequence.length &&
        state.scenario.optimalSequence[state.actionLog.length] === actionId

      // Score snapshot: current score after this action (approximated pre-effects).
      // penaltyApplied is stored as a NEGATIVE number (e.g., -50) matching the effect delta.
      const scoreSnapshot = state.score + (wasPremature ? penaltyApplied : 100)

      const logEntry: ActionExecutionLog = {
        actionId,
        executedAtSeconds: state.elapsedSeconds,
        responseTimeMs,
        quality,
        wasPremature,
        penaltyApplied,
        availableAlternatives,
        decisionTimeCategory,
        executedViaTerminal,
        // Telemetry enrichment
        trapArchetype,
        isOptimal,
        scoreSnapshot,
        stageId: currentStageId,
      }

      // Mark action as executed + record log + clear terminal flag
      set((s) => {
        const a = s.actions.find((x: GameAction) => x.id === actionId)
        if (a) a.state = "executed"
        s.actionLog.push(logEntry)
        if (s.pendingTerminalAction === actionId) s.pendingTerminalAction = null
      })

      // Security Lead contextual feedback — gives narrative context, never the answer
      const feedbackEffects: Effect[] = []
      const actionFeedback = state.scenario?.actionFeedback?.[actionId]

      // Narrative context hints based on what the action revealed (not what to do next)
      const CONTEXT_HINTS_OPTIMAL = [
        " Tenemos nueva información sobre el incidente. Pensá cuál es la prioridad ahora.",
        " Esto nos abre el panorama. ¿Qué nos falta para tener el cuadro completo?",
        " Buen progreso. Revisá lo que descubrimos y decidí cómo seguimos.",
        " La situación evoluciona. ¿Qué necesitamos saber antes de actuar?",
      ]
      const CONTEXT_HINTS_PREMATURE = [
        " Todavía hay piezas que no encajan. Necesitamos más datos antes de avanzar.",
        " Sin el contexto completo podemos empeorar la situación. ¿Qué nos falta?",
        " El equipo necesita que prioricemos la investigación antes de tomar acción.",
      ]
      const CONTEXT_HINTS_ACCEPTABLE = [
        " No era la movida ideal, pero seguimos en juego. Pensá qué priorizar ahora.",
        " Avanzamos, aunque el enfoque podría haber sido otro. ¿Cómo continuamos?",
      ]

      // Pick a pseudo-random hint based on action log length (deterministic per action)
      const hintIdx = state.actionLog.length

      if (quality === "premature" && !penaltyEffects.some((e) => e.type === "chat")) {
        const msg = actionFeedback?.prematureFeedback ?? "Nos adelantamos. Necesitábamos más contexto antes de esta acción."
        const hint = CONTEXT_HINTS_PREMATURE[hintIdx % CONTEXT_HINTS_PREMATURE.length]!
        feedbackEffects.push({
          type: "chat",
          message: { role: "security-lead", text: `⚠ ${msg}${hint}`, timestamp: "now" },
        })
      } else if (quality === "optimal") {
        const msg = actionFeedback?.correctFeedback ?? "Buen movimiento, justo lo que necesitábamos."
        const hint = CONTEXT_HINTS_OPTIMAL[hintIdx % CONTEXT_HINTS_OPTIMAL.length]!
        feedbackEffects.push({
          type: "chat",
          message: { role: "security-lead", text: `✓ ${msg}${hint}`, timestamp: "now" },
        })
      } else if (quality === "acceptable") {
        const base = actionFeedback
          ? actionFeedback.correctFeedback
          : "Avanzamos, aunque había una opción más efectiva."
        const hint = CONTEXT_HINTS_ACCEPTABLE[hintIdx % CONTEXT_HINTS_ACCEPTABLE.length]!
        feedbackEffects.push({
          type: "chat",
          message: { role: "security-lead", text: `${base}${hint}`, timestamp: "now" },
        })
      }

      simLog("ACTION", {
        actionId:           actionId,
        quality:            quality,
        wasPremature:       wasPremature,
        penaltyApplied:     penaltyApplied,
        responseTimeSec:    Math.round(responseTimeMs / 100) / 10,
        decisionCategory:   decisionTimeCategory,
        alternatives:       availableAlternatives.join(", ") || "—",
        isOptimal:          isOptimal,
        trapArchetype:      trapArchetype ?? "—",
        stageId:            currentStageId,
        scoreBeforeAction:  get().score,
        totalEffects:       effects.length + penaltyEffects.length + speedBonusEffects.length + feedbackEffects.length,
        scoreEffects:       [...effects, ...penaltyEffects, ...speedBonusEffects]
          .filter((e) => e.type === "score")
          .map((e) => (e as { type: "score"; delta: number }).delta)
          .join(", ") || "none",
        unlocks:            effects.filter((e) => e.type === "unlock-action").map((e) => (e as { type: "unlock-action"; actionId: string }).actionId).join(", ") || "—",
        nodeStateChanges:   effects.filter((e) => e.type === "node-state").map((e) => { const n = e as { type: "node-state"; nodeId: string; state: string }; return `${n.nodeId}→${n.state}` }).join(", ") || "—",
        edgeStateChanges:   effects.filter((e) => e.type === "edge-state").map((e) => { const n = e as { type: "edge-state"; edgeId: string; state: string }; return `${n.edgeId}→${n.state}` }).join(", ") || "—",
      })

      // Pass action label as source so score entries show the action name
      get().applyEffects([...effects, ...penaltyEffects, ...speedBonusEffects, ...feedbackEffects], action.label)

      // ── Pivot moment trigger ──────────────────────────────────────────────
      // Fires once when the player has executed N actions and the scenario
      // has a pivotMoment defined. Injects a narrative twist into the chat.
      const postState = get()
      const pivot = postState.scenario?.challengeDesign?.pivotMoment
      const pivotExecCount = postState.actionLog.length
      if (pivot && !postState.pivotTriggered && pivotExecCount >= pivot.triggerAfterActions) {
        set((s) => {
          s.pivotTriggered = true
          const msg: ChatMessage = {
            id: nextMsgId(),
            role: pivot.chatMessage.role,
            roleLabel: pivot.chatMessage.roleLabel,
            text: pivot.chatMessage.text,
            timestamp: nowTimestamp(),
            highlight: pivot.chatMessage.highlight ?? [],
          }
          s.chatMessages.push(msg)
        })
        simLog("ACTION", { pivot: "fired", effect: pivot.effect, reveal: pivot.reveal })
      }

      // Track actions executed after pivot (for debrief analytics)
      if (postState.pivotTriggered) {
        set((s) => { s.pivotResponseActions.push(actionId) })
      }
    },

    // ─── Execute terminal command ─────────────────────────────────────────────

    executeCommand: (input: string) => {
      const state = get()
      const executedIds = state.actionLog.map((e) => e.actionId)
      const { actionId, output, evidenceId, evidenceBonus } = parseCommand(
        input,
        state.actions,
        state.scenario?.queryableEvidence,
        executedIds,
        state.discoveredEvidenceIds,
      )

      // Classify the terminal command for technicalDepth measurement
      let cmdType: TerminalCommandLog["type"] = "exploratory"
      if (actionId === "status") cmdType = "status"
      else if (input.trim().toLowerCase() === "help") cmdType = "help"
      else if (actionId) cmdType = "action"

      // Always show the command immediately
      set((s) => {
        s.terminalHistory.push({ kind: "command", text: input })
        s.terminalCommandCount += 1
        s.terminalCommandLog.push({ input: input.trim(), type: cmdType, timestamp: s.elapsedSeconds })
      })

      // ── status command ──────────────────────────────────────────────────────
      if (actionId === "status") {
        set((s) => {
          const stage = s.scenario?.stages[s.currentStageIndex]
          s.terminalHistory.push({ kind: "output", text: `Stage:       ${stage?.label ?? "—"}` })
          s.terminalHistory.push({ kind: "output", text: `Threat:      ${s.threatLevel.toUpperCase()}` })
          s.terminalHistory.push({ kind: "output", text: `Score:       ${s.score} pts` })
          s.terminalHistory.push({ kind: "output", text: `Objective:   ${stage?.objective ?? "—"}` })
          const found = Object.values(s.nodeStates).filter((ns) => ns !== "hidden").length
          const total = s.scenario?.nodes.length ?? 0
          s.terminalHistory.push({ kind: "output", text: `Nodes found: ${found} / ${total}` })
          s.terminalHistory.push({ kind: "blank", text: "" })
        })
        const scenarioStatusEffects = get().scenario?.actionEffects?.["status"]
        if (scenarioStatusEffects && scenarioStatusEffects.length > 0) {
          const nonChatEffects = scenarioStatusEffects.filter((e) => e.type !== "chat")
          if (nonChatEffects.length > 0) get().applyEffects(nonChatEffects)
        }
        return
      }

      // ── queryable evidence match ────────────────────────────────────────────
      if (!actionId && evidenceId) {
        set((s) => {
          for (const line of output) s.terminalHistory.push(line)
          // Track as discovered (first time only)
          if (!s.discoveredEvidenceIds.includes(evidenceId)) {
            s.discoveredEvidenceIds.push(evidenceId)
          }
        })
        // Apply score bonus if this is the first discovery
        if (evidenceBonus && evidenceBonus > 0) {
          get().applyEffects(
            [{ type: "score", delta: evidenceBonus }],
            `evidencia: ${evidenceId}`
          )
        }
        return
      }

      // ── unknown command ─────────────────────────────────────────────────────
      if (!actionId) {
        set((s) => {
          for (const line of output) s.terminalHistory.push(line)
          s.terminalHistory.push({ kind: "blank", text: "" })
        })
        return
      }

      // ── known action command ─────────────────────────────────────────────────
      const action = get().actions.find((a) => a.id === actionId)

      if (!action || action.state === "locked") {
        set((s) => {
          s.terminalHistory.push({ kind: "warn", text: "⚠ Acción no disponible aún. Necesitás más contexto antes de intentar esto." })
          s.terminalHistory.push({ kind: "output", text: "Continuá investigando con los comandos disponibles. Escribí 'help' para ver opciones." })
          s.terminalHistory.push({ kind: "blank", text: "" })
        })
        return
      }

      if (action.state === "executed") {
        set((s) => {
          s.terminalHistory.push({ kind: "output", text: "✓ Esta acción ya fue ejecutada anteriormente." })
          s.terminalHistory.push({ kind: "blank", text: "" })
        })
        return
      }

      // ── synchronization sequence for valid actions ──────────────────────────

      // T+0ms: set target node to ANALYZING (from action's targetNodeId)
      const targetNodeId = action.targetNodeId ?? null
      if (targetNodeId) {
        set((s) => { s.nodeStates[targetNodeId] = "analyzing" })
      }

      // Print output lines one by one with staggered delays
      const LINE_DELAY_MS  = 160
      const FIRST_LINE_MS  = 200

      output.forEach((line, i) => {
        setTimeout(() => {
          set((s) => { s.terminalHistory.push(line) })
        }, FIRST_LINE_MS + i * LINE_DELAY_MS)
      })

      // After all lines + buffer: apply effects
      const totalDelayMs = FIRST_LINE_MS + output.length * LINE_DELAY_MS + 200
      setTimeout(() => {
        set((s) => {
          s.terminalHistory.push({ kind: "blank", text: "" })
          s.pendingTerminalAction = actionId  // mark as terminal-initiated for executeAction
        })
        get().executeAction(actionId)
      }, totalDelayMs)
    },

    // ─── Hint action (from action panel click) ────────────────────────────────

    hintAction: (actionId: ActionId) => {
      const state = get()
      const action = state.actions.find((a) => a.id === actionId)
      const command = action?.command ?? actionId
      const scenario = state.scenario
      const trapMap = scenario?.challengeDesign?.trapMap ?? {}
      const isTrap = actionId in trapMap
      const trapDef = trapMap[actionId]
      simLog("HINT", {
        actionId,
        label:          action?.label ?? "—",
        state:          action?.state ?? "—",
        command,
        isTrap,
        trapArchetype:  trapDef?.archetype ?? null,
        deliveryMode:   trapDef?.deliveryMode ?? null,
        terminalLines:  action?.terminalOutput?.length ?? 0,
        terminalPreview: action?.terminalOutput?.slice(0, 3).map((t) => t.text).join(" | ") ?? "—",
        isInOptimalSeq: (scenario?.optimalSequence ?? []).includes(actionId),
        executedSoFar:  state.actions.filter((a) => a.state === "executed").map((a) => a.id),
      })
      set((s) => {
        s.terminalHistory.push({ kind: "output", text: "→ Para ejecutar esta acción, ingresá en el terminal:" })
        s.terminalHistory.push({ kind: "highlight", text: `   ${command}` })
        s.terminalHistory.push({ kind: "blank", text: "" })
        s.terminalFocusTick += 1
        s.hintCount += 1
      })
    },

    // ─── Apply effects ────────────────────────────────────────────────────────

    applyEffects: (effects: Effect[], source?: string) => {
      set((s) => {
        for (const effect of effects) {
          switch (effect.type) {
            case "node-state":
              s.nodeStates[effect.nodeId] = effect.state
              break

            case "edge-state":
              s.edgeStates[effect.edgeId] = effect.state
              break

            case "score": {
              const prevScore = s.score
              s.score = Math.max(0, s.score + effect.delta)
              const entry: ScoreEntry = {
                label: source ?? `Score ${effect.delta > 0 ? "+" : ""}${effect.delta}`,
                delta: effect.delta,
                timestamp: Date.now(),
              }
              s.scoreLog.push(entry)
              simLog("SCORE", {
                delta:    `${effect.delta > 0 ? "+" : ""}${effect.delta}`,
                before:   prevScore,
                after:    s.score,
                source:   source ?? "unknown",
              })
              break
            }

            case "threat": {
              const prev = s.threatLevel
              s.threatLevel = clampThreat(s.threatLevel, effect.delta)
              // Track when threat first becomes critical
              if (s.threatLevel === "critical" && prev !== "critical") {
                s.criticalSinceSeconds = s.elapsedSeconds
              } else if (s.threatLevel !== "critical") {
                s.criticalSinceSeconds = null
              }
              break
            }

            case "chat": {
              const msg: ChatMessage = {
                ...effect.message,
                id: nextMsgId(),
                timestamp: effect.message.timestamp === "now" ? nowTimestamp() : effect.message.timestamp,
              }
              s.chatMessages.push(msg)
              break
            }

            case "unlock-action": {
              const a = s.actions.find((x: GameAction) => x.id === effect.actionId)
              const wasLocked = a?.state === "locked"
              if (a && a.state === "locked") a.state = "available"
              // Track when action was unlocked for response time calculation
              if (!s.actionUnlockedAt[effect.actionId]) {
                s.actionUnlockedAt[effect.actionId] = s.elapsedSeconds
              }
              if (wasLocked) {
                simLog("UNLOCK", {
                  actionId:  effect.actionId,
                  unlockedBy: source ?? "effect",
                  atSecond:   s.elapsedSeconds,
                  nowAvailable: s.actions.filter((x: GameAction) => x.state === "available" || x.state === "recommended").map((x: GameAction) => x.id).join(", "),
                })
              }
              break
            }

            case "lock-action": {
              const a = s.actions.find((x: GameAction) => x.id === effect.actionId)
              if (a) a.state = "locked"
              break
            }

            case "recommend-action": {
              // Remove previous recommendation
              for (const a of s.actions) {
                if (a.state === "recommended") a.state = "available"
              }
              const a = s.actions.find((x: GameAction) => x.id === effect.actionId)
              if (a && a.state !== "executed" && a.state !== "locked") a.state = "recommended"
              break
            }

            case "unlock-artifact":
              s.visibleArtifactIds.add(effect.artifactId)
              break

            case "advance-stage": {
              const prevStage = s.scenario?.stages[s.currentStageIndex]?.id
              const maxStage = (s.scenario?.stages.length ?? 1) - 1
              if (s.currentStageIndex < maxStage) {
                s.currentStageIndex += 1
              }
              const nextStage = s.scenario?.stages[s.currentStageIndex]?.id
              simLog("STAGE", {
                from:    prevStage ?? "—",
                to:      nextStage ?? "—",
                atSec:   s.elapsedSeconds,
                score:   s.score,
              })
              if (s.scenario?.stages[s.currentStageIndex]?.id === "debrief") {
                s.screen = "debrief"
              }
              break
            }

            case "game-over":
              simLog("GAME_OVER", {
                reason:        effect.reason,
                finalScore:    s.score,
                elapsedSec:    s.elapsedSeconds,
                actionsTotal:  s.actionLog.length,
                prematureCount: s.actionLog.filter((e) => e.wasPremature).length,
                optimalCount:   s.actionLog.filter((e) => e.quality === "optimal").length,
                actualSequence: s.actionLog.map((e) => e.actionId).join(" → "),
              })
              s.isGameOver = true
              s.gameOverReason = effect.reason
              s.screen = "debrief"
              s.debriefData = buildDebriefData(s)
              // Log full debrief for QA review
              const d = s.debriefData
              const optSeq  = s.scenario?.optimalSequence ?? []
              const actSeq  = s.actionLog.map((e) => e.actionId)
              const trapMap = s.scenario?.challengeDesign?.trapMap ?? {}
              const trapsHit = s.actionLog.filter((e) => e.actionId in trapMap)
              simLog("DEBRIEF", {
                outcome:         effect.reason,
                finalScore:      s.score,
                elapsedSec:      s.elapsedSeconds,
                maxPossibleScore: optSeq.reduce((sum, id) => {
                  const ef = s.scenario?.actionEffects?.[id] ?? []
                  const scoreEf = ef.find((e) => e.type === "score")
                  return sum + (scoreEf && scoreEf.type === "score" && scoreEf.delta > 0 ? scoreEf.delta : 0)
                }, 0),
                skillProfile: {
                  speed:         Math.round(d.skillProfile.speed),
                  methodology:   Math.round(d.skillProfile.methodology),
                  riskAssessment:  Math.round(d.skillProfile.riskAssessment),
                  technicalDepth:  Math.round(d.skillProfile.technicalDepth),
                  communication: Math.round(d.skillProfile.communication),
                },
                optimalSequence:  optSeq.join(" → "),
                actualSequence:   actSeq.join(" → "),
                sequenceMatch:    JSON.stringify(optSeq) === JSON.stringify(actSeq) ? "✓ EXACT MATCH" : `${actSeq.filter((id, i) => optSeq[i] === id).length}/${optSeq.length} in-position`,
                trapsEncountered: trapsHit.length,
                trapsHit:         trapsHit.map((e) => ({
                  actionId:  e.actionId,
                  archetype: trapMap[e.actionId]?.archetype ?? "?",
                  atSecond:  Math.round(e.executedAtSeconds),
                })),
                hintCount:       s.hintCount,
                totalActions:    s.actionLog.length,
                prematureCount:  s.actionLog.filter((e) => e.wasPremature).length,
                actionDetail:    s.actionLog.map((e) => ({
                  id:          e.actionId,
                  quality:     e.quality,
                  premature:   e.wasPremature,
                  responseMs:  Math.round(e.responseTimeMs),
                  scoreSnap:   Math.round(e.scoreSnapshot),
                  isTrap:      e.actionId in trapMap,
                  isOptimal:   e.isOptimal,
                })),
              })
              break
          }
        }
      })
    },

    // ─── Track artifact views ──────────────────────────────────────────────

    trackArtifactView: (artifactId: string) => {
      set((s) => {
        if (!s.artifactsViewedIds.includes(artifactId)) {
          s.artifactsViewedIds.push(artifactId)
        }
      })
    },

    // ─── Tick (called every second by timer) ─────────────────────────────────

    tick: () => {
      const state = get()
      if (state.screen !== "playing" || state.isGameOver) return

      set((s) => {
        s.elapsedSeconds += 1
      })

      // Check attacker events
      const { elapsedSeconds, scenario, currentStageIndex } = get()
      if (!scenario) return

      const currentStage = scenario.stages[currentStageIndex]
      for (const event of scenario.attackerEvents) {
        if (event.triggerAfterSeconds === elapsedSeconds) {
          if (!event.triggerIfStageIs || event.triggerIfStageIs === currentStage?.id) {
            simLog("ATTACKER_EVENT", {
              eventId:   event.id,
              atSecond:  elapsedSeconds,
              stage:     currentStage?.id ?? "—",
              effects:   event.effects.map((e) => e.type).join(", "),
            })
            get().applyEffects(event.effects)
          }
        }
      }

      // Check total time exhausted → game over
      const { nodeStates, isGameOver, threatLevel, actionLog } = get()
      const totalDuration = scenario.stages
        .filter((st) => st.id !== "debrief")
        .reduce((sum, st) => sum + st.durationSeconds, 0)

      if (!isGameOver && elapsedSeconds >= totalDuration) {
        get().applyEffects([{ type: "game-over", reason: "Tiempo agotado. El incidente no fue contenido a tiempo." }])
        return
      }

      // ── Threat level consequences (critical = clock is ticking) ──────────
      // Thresholds scale with difficulty: easy gives more time to recover
      const { criticalSinceSeconds } = get()
      if (!isGameOver && threatLevel === "critical" && criticalSinceSeconds !== null) {
        const secondsAtCritical = elapsedSeconds - criticalSinceSeconds
        const diff = scenario.difficulty
        const criticalTimeout = diff === "easy" ? 180 : diff === "hard" ? 60 : 90
        const warn1At = diff === "easy" ? 60 : diff === "hard" ? 20 : 30
        const warn2At = diff === "easy" ? 120 : diff === "hard" ? 40 : 60

        if (secondsAtCritical >= criticalTimeout) {
          get().applyEffects([
            { type: "game-over", reason: "Threat level CRITICAL por demasiado tiempo. El atacante tomó control total." },
          ])
          return
        }

        // Warnings fire exactly once each (=== prevents double-fire on consecutive ticks)
        if (secondsAtCritical === warn1At) {
          get().applyEffects([
            { type: "score", delta: -15 },
            { type: "chat", message: { role: "security-lead", text: "⚠ El atacante sigue avanzando. Necesitamos actuar YA.", timestamp: "now" } },
          ])
        }
        if (secondsAtCritical === warn2At) {
          get().applyEffects([
            { type: "score", delta: -20 },
            { type: "chat", message: { role: "security-lead", text: "🔴 Estamos perdiendo el control del incidente. Actuá inmediatamente o perderemos el sistema.", timestamp: "now" } },
          ])
        }
      }

      // ── Inactivity penalty (45s without any action — fires once per idle period) ──
      if (!isGameOver) {
        const lastActionAt = actionLog.length > 0
          ? actionLog[actionLog.length - 1]!.executedAtSeconds
          : 0
        const idleSeconds = elapsedSeconds - lastActionAt
        const idleWarningFired = get().idleWarningFired
        if (idleSeconds >= 45 && !idleWarningFired) {
          set((s) => { s.idleWarningFired = true })
          get().applyEffects([
            { type: "score", delta: -10 },
            { type: "chat", message: { role: "security-lead", text: "Necesitamos avanzar. ¿Cuál es el próximo paso?", timestamp: "now" } },
          ])
        }
        // Reset flag when user takes an action (idleSeconds resets)
        if (idleSeconds < 10 && idleWarningFired) {
          set((s) => { s.idleWarningFired = false })
        }
      }

      // Check if attacker reached critical node and held it too long → accelerated game over
      const criticalNode = scenario.criticalNodeId
      if (!isGameOver && criticalNode && nodeStates[criticalNode] === "compromised") {
        if (elapsedSeconds >= totalDuration * 0.75) {
          const criticalLabel = scenario.nodes.find((n) => n.id === criticalNode)?.label ?? "sistema crítico"
          get().applyEffects([{ type: "game-over", reason: `El atacante comprometió ${criticalLabel} sin ser contenido. Incident failed.` }])
        }
      }
    },

    // ─── Reset ───────────────────────────────────────────────────────────────

    resetSimulation: () => {
      set(() => ({ ...initialState }))
    },
  })),
  {
    name: "cyb3r-simulation",
    // Only persist scenario and screen — transient gameplay state rehydrates from scenario
    partialize: (state) => ({
      scenario: state.scenario,
      screen: state.screen,
      currentStageIndex: state.currentStageIndex,
      score: state.score,
      scoreLog: state.scoreLog,
      threatLevel: state.threatLevel,
      elapsedSeconds: state.elapsedSeconds,
      isGameOver: state.isGameOver,
      gameOverReason: state.gameOverReason,
      nodeStates: state.nodeStates,
      edgeStates: state.edgeStates,
      actions: state.actions,
      chatMessages: state.chatMessages,
      terminalHistory: state.terminalHistory,
      terminalFocusTick: state.terminalFocusTick,
      // Decision tracking
      actionLog: state.actionLog,
      actionUnlockedAt: state.actionUnlockedAt,
      debriefData: state.debriefData,
      terminalCommandCount: state.terminalCommandCount,
      terminalCommandLog: state.terminalCommandLog,
      pendingTerminalAction: state.pendingTerminalAction,
      artifactsViewedIds: state.artifactsViewedIds,
      criticalSinceSeconds: state.criticalSinceSeconds,
    }),
    // Set is not serializable — exclude visibleArtifactIds and reconstruct on rehydrate
    storage: {
      getItem: (name) => {
        const str = typeof window !== "undefined" ? localStorage.getItem(name) : null
        if (!str) return null
        const parsed = JSON.parse(str) as { state: Record<string, unknown>; version?: number }
        // Reconstruct Set from array
        if (parsed.state && Array.isArray(parsed.state._visibleArtifactIds)) {
          parsed.state.visibleArtifactIds = new Set(parsed.state._visibleArtifactIds as string[])
          delete parsed.state._visibleArtifactIds
        } else {
          parsed.state.visibleArtifactIds = new Set<string>()
        }
        return parsed
      },
      setItem: (name, value) => {
        const raw = value as { state: Record<string, unknown> }
        // Serialize Set to array
        if (raw.state.visibleArtifactIds instanceof Set) {
          raw.state._visibleArtifactIds = Array.from(raw.state.visibleArtifactIds as Set<string>)
          delete raw.state.visibleArtifactIds
        }
        if (typeof window !== "undefined") {
          localStorage.setItem(name, JSON.stringify(raw))
        }
      },
      removeItem: (name) => {
        if (typeof window !== "undefined") {
          localStorage.removeItem(name)
        }
      },
    },
  }
  )
)
