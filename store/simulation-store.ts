"use client"

import { create } from "zustand"
import { immer } from "zustand/middleware/immer"
import { enableMapSet } from "immer"

enableMapSet()
import { ACTION_EFFECTS, PREMATURE_ACTION_PENALTIES } from "@/lib/simulation/action-effects"
import { parseCommand, ACTION_HINT_COMMANDS, COMMAND_TARGET_NODES } from "@/lib/simulation/command-parser"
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
}

export const useSimulationStore = create<State>()(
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

        // Init terminal
        state.terminalHistory = [
          { kind: "system", text: `CyberChallenge Terminal v1.0 · ${scenario.id} · Scope: ${scenario.scope ?? "Unknown"}` },
          { kind: "system", text: "Type 'help' for available commands." },
          { kind: "blank", text: "" },
        ]
      })
    },

    // ─── Execute action (from action panel) ──────────────────────────────────

    executeAction: (actionId: ActionId) => {
      const state = get()
      const action = state.actions.find((a) => a.id === actionId)
      if (!action || action.state === "locked" || action.state === "executed") return

      const scenarioEffects = state.scenario?.actionEffects?.[actionId]
      const effects = scenarioEffects ?? ACTION_EFFECTS[actionId] ?? []

      // Check for premature-action penalty
      const penaltyConfig = PREMATURE_ACTION_PENALTIES[actionId]
      const penaltyEffects: Effect[] = []
      if (penaltyConfig) {
        const executedIds = state.actions.filter((a) => a.state === "executed").map((a) => a.id)
        const missingReqs = penaltyConfig.requiredFirst.filter((req) => !executedIds.includes(req))
        if (missingReqs.length > 0) {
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

      // Mark action as executed
      set((s) => {
        const a = s.actions.find((x: GameAction) => x.id === actionId)
        if (a) a.state = "executed"
      })

      // Pass action label as source so score entries show the action name
      get().applyEffects([...effects, ...penaltyEffects], action.label)
    },

    // ─── Execute terminal command ─────────────────────────────────────────────
    // Orchestrates the synchronization sequence:
    //   T+0ms   → command shown + target node enters ANALYZING
    //   T+200ms → first output line appears
    //   +150ms  → each subsequent line
    //   +200ms after last line → effects applied (node exits ANALYZING → final state)

    executeCommand: (input: string) => {
      const { actionId, output } = parseCommand(input)

      // Always show the command immediately
      set((s) => { s.terminalHistory.push({ kind: "command", text: input }) })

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

      // T+0ms: set target node(s) to ANALYZING immediately
      const targetNodeId = COMMAND_TARGET_NODES[actionId] ?? null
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

      // After all lines + buffer: apply effects (transitions node out of ANALYZING)
      const totalDelayMs = FIRST_LINE_MS + output.length * LINE_DELAY_MS + 200
      setTimeout(() => {
        set((s) => { s.terminalHistory.push({ kind: "blank", text: "" }) })
        get().executeAction(actionId)
      }, totalDelayMs)
    },

    // ─── Hint action (from action panel click) ────────────────────────────────
    // Shows the associated terminal command without executing the action.
    // Increments terminalFocusTick so WorkspaceTabs auto-switches to terminal.

    hintAction: (actionId: ActionId) => {
      const command = ACTION_HINT_COMMANDS[actionId]
      set((s) => {
        s.terminalHistory.push({ kind: "output", text: "→ Para ejecutar esta acción, ingresá en el terminal:" })
        s.terminalHistory.push({ kind: "highlight", text: `   ${command ?? actionId}` })
        s.terminalHistory.push({ kind: "blank", text: "" })
        s.terminalFocusTick += 1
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
              s.score = Math.max(0, s.score + effect.delta)
              const entry: ScoreEntry = {
                label: source ?? `Score ${effect.delta > 0 ? "+" : ""}${effect.delta}`,
                delta: effect.delta,
                timestamp: Date.now(),
              }
              s.scoreLog.push(entry)
              break
            }

            case "threat":
              s.threatLevel = clampThreat(s.threatLevel, effect.delta)
              break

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
              if (a && a.state === "locked") a.state = "available"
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
              const maxStage = (s.scenario?.stages.length ?? 1) - 1
              if (s.currentStageIndex < maxStage) {
                s.currentStageIndex += 1
              }
              if (s.scenario?.stages[s.currentStageIndex]?.id === "debrief") {
                s.screen = "debrief"
              }
              break
            }

            case "game-over":
              s.isGameOver = true
              s.gameOverReason = effect.reason
              s.screen = "debrief"
              break
          }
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
            get().applyEffects(event.effects)
          }
        }
      }

      // Check total time exhausted → game over
      const { nodeStates, isGameOver } = get()
      const totalDuration = scenario.stages
        .filter((st) => st.id !== "debrief")
        .reduce((sum, st) => sum + st.durationSeconds, 0)

      if (!isGameOver && elapsedSeconds >= totalDuration) {
        get().applyEffects([{ type: "game-over", reason: "Tiempo agotado. El incidente no fue contenido a tiempo." }])
        return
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
  }))
)
