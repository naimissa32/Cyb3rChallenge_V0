"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { useSimulationStore } from "@/store/simulation-store"
import type { ActionId, GameAction } from "@/types/simulation"
import { SOC_AGENTS, ACTION_TO_AGENT, SOC_LAYOUT_PATH, type SocAgentId } from "@/components/soc-room/config/soc-layout"
import { OfficeState } from "@/components/soc-room/office/engine/officeState"
import { setProviderCapabilities } from "@/components/soc-room/office/toolUtils"
import { deserializeLayout } from "@/components/soc-room/office/layout/layoutSerializer"
import { loadAndRegisterCharacterSprites, loadAndRegisterFurnitureCatalog } from "@/components/soc-room/office/sprites/spriteLoader"

// Tool names that trigger the "reading" animation vs "typing"
// Register once so isReadingToolName() works correctly in the engine
const READING_TOOL_NAMES = ["ReadLogs", "Analyze", "InvestigateIndicators", "AssessImpact"]
const TYPING_TOOL_NAME = "Execute"

// How long an agent stays "busy" after an action fires (ms)
const AGENT_BUSY_DURATION_MS = 4000

export interface SocRoomControls {
  /** The OfficeState instance — passed to SocRoomCanvas to drive the game loop */
  officeStateRef: RefObject<OfficeState | null>
  /** True once OfficeState has been initialized — canvas should not start until this is true */
  isReady: boolean
  /** Available (non-locked, non-executed) actions grouped by SOC agent */
  agentActions: Record<SocAgentId, GameAction[]>
  /** Execute an IR action — wraps store.executeAction */
  handleExecuteAction: (actionId: ActionId) => void
  /** Called when user clicks on an agent sprite in the canvas */
  handleAgentClick: (agentId: number) => SocAgentId | null
  /** Trigger full-room alert (all agents show permission bubble) */
  triggerRoomAlert: () => void
}

export function useSocRoom(): SocRoomControls {
  const officeStateRef = useRef<OfficeState | null>(null)
  const [isReady, setIsReady] = useState(false)

  // Store subscriptions — granular selectors to minimize re-renders
  const actions = useSimulationStore((s) => s.actions)
  const threatLevel = useSimulationStore((s) => s.threatLevel)
  const executeAction = useSimulationStore((s) => s.executeAction)
  const lastExecutedActionId = useSimulationStore((s) =>
    s.actionLog.length > 0 ? s.actionLog[s.actionLog.length - 1]?.actionId ?? null : null
  )

  // ─── Initialize OfficeState once ─────────────────────────────────────────

  useEffect(() => {
    let cancelled = false

    async function init() {
      // Register reading tools so the engine knows which animations to use
      setProviderCapabilities({
        readingTools: READING_TOOL_NAMES,
        subagentToolNames: [],
      })

      // Load sprites + furniture catalog + layout in parallel.
      // Furniture catalog MUST be loaded before new OfficeState() so layoutToSeats()
      // can find chairs via getCatalogEntry(). Character sprites can load concurrently.
      const [, layoutResult] = await Promise.allSettled([
        Promise.all([
          loadAndRegisterCharacterSprites("/assets/soc-room/characters", 6),
          loadAndRegisterFurnitureCatalog("/assets/soc-room/furniture"),
        ]),
        // Load the SOC room layout — provides desks, chairs, and furniture
        fetch(SOC_LAYOUT_PATH)
          .then((res) => (res.ok ? res.text() : null))
          .then((json) => (json ? (deserializeLayout(json) ?? undefined) : undefined))
          .catch(() => undefined),
      ])

      const layout = layoutResult.status === "fulfilled" ? layoutResult.value : undefined

      if (cancelled) return

      const state = new OfficeState(layout)
      officeStateRef.current = state

      // Add 4 SOC agents — they auto-assign to available seats in the layout
      // Palette 0-5 are the character variants from pixel-agents assets
      state.addAgent(SOC_AGENTS.tier1.id,     0, 0, undefined, true)
      state.addAgent(SOC_AGENTS.forensics.id, 1, 0, undefined, true)
      state.addAgent(SOC_AGENTS.teamlead.id,  2, 0, undefined, true)
      state.addAgent(SOC_AGENTS.ops.id,       3, 0, undefined, true)

      // All agents start active (seated at their workstations)
      for (const agent of Object.values(SOC_AGENTS)) {
        state.setAgentActive(agent.id, true)
      }

      setIsReady(true)
    }

    void init()

    return () => {
      cancelled = true
      officeStateRef.current = null
    }
  }, [])

  // ─── React to last executed action ──────────────────────────────────────

  useEffect(() => {
    const state = officeStateRef.current
    if (!state || !lastExecutedActionId) return

    const agentKey = ACTION_TO_AGENT[lastExecutedActionId]
    if (!agentKey) return

    const agentId = SOC_AGENTS[agentKey].id

    // Determine animation: reading or typing
    const isReading = (
      lastExecutedActionId === "collect-evidence" ||
      lastExecutedActionId === "analyze-indicators" ||
      lastExecutedActionId === "assess-impact" ||
      lastExecutedActionId === "assess-alert" ||
      lastExecutedActionId === "verify-recover"
    )

    const toolName = isReading ? READING_TOOL_NAMES[0] : TYPING_TOOL_NAME
    state.setAgentTool(agentId, toolName)

    // Reset agent to idle after AGENT_BUSY_DURATION_MS
    const timeout = setTimeout(() => {
      officeStateRef.current?.setAgentTool(agentId, null)
    }, AGENT_BUSY_DURATION_MS)

    return () => clearTimeout(timeout)
  }, [lastExecutedActionId])

  // ─── React to threat level escalation ───────────────────────────────────

  useEffect(() => {
    const state = officeStateRef.current
    if (!state) return

    if (threatLevel === "critical") {
      // Show alert bubble on all agents
      for (const agent of Object.values(SOC_AGENTS)) {
        state.showPermissionBubble(agent.id)
      }
    }
  }, [threatLevel])

  // ─── Available actions per agent ────────────────────────────────────────

  const agentActions = useMemo<Record<SocAgentId, GameAction[]>>(() => {
    const available = actions.filter(
      (a) => a.state === "available" || a.state === "recommended"
    )

    const result: Record<SocAgentId, GameAction[]> = {
      tier1:     [],
      forensics: [],
      teamlead:  [],
      ops:       [],
    }

    for (const action of available) {
      const agentKey = ACTION_TO_AGENT[action.id as ActionId]
      if (agentKey && result[agentKey]) {
        result[agentKey].push(action)
      }
    }

    return result
  }, [actions])

  // ─── Handlers ────────────────────────────────────────────────────────────

  const handleExecuteAction = useCallback((actionId: ActionId) => {
    executeAction(actionId)
  }, [executeAction])

  /** Map canvas agent ID (number) back to SocAgentId key */
  const handleAgentClick = useCallback((agentId: number): SocAgentId | null => {
    const entry = Object.entries(SOC_AGENTS).find(([, v]) => v.id === agentId)
    return entry ? (entry[0] as SocAgentId) : null
  }, [])

  const triggerRoomAlert = useCallback(() => {
    const state = officeStateRef.current
    if (!state) return
    for (const agent of Object.values(SOC_AGENTS)) {
      state.showPermissionBubble(agent.id)
    }
  }, [])

  return {
    officeStateRef,
    isReady,
    agentActions,
    handleExecuteAction,
    handleAgentClick,
    triggerRoomAlert,
  }
}
