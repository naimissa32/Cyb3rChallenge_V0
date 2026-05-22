"use client"

import { useState, useCallback } from "react"
import { useSimulationStore } from "@/store/simulation-store"
import { BriefScreen } from "@/components/simulation/brief-screen"
import { DebriefScreen } from "@/components/simulation/debrief-screen"
import { SocRoomCanvas } from "@/components/soc-room/SocRoomCanvas"
import { AgentPopover } from "@/components/soc-room/AgentPopover"
import { AttackerAlert } from "@/components/soc-room/AttackerAlert"
import { useSocRoom } from "@/components/soc-room/hooks/useSocRoom"
import { SOC_AGENTS } from "@/components/soc-room/config/soc-layout"
import type { SocAgentId } from "@/components/soc-room/config/soc-layout"
import type { ActionId } from "@/types/simulation"
import { cn } from "@/lib/utils"

// Threat level badge colors — defined outside to avoid recreation on every render
const THREAT_COLORS: Record<string, string> = {
  low:      "text-green-400 border-green-500/30",
  medium:   "text-amber-400 border-amber-500/30",
  high:     "text-orange-400 border-orange-500/30",
  critical: "text-red-400 border-red-500/60 animate-pulse",
}

export function SocShell() {
  const screen = useSimulationStore((s) => s.screen)
  const scenario = useSimulationStore((s) => s.scenario)
  const threatLevel = useSimulationStore((s) => s.threatLevel)
  const elapsedSeconds = useSimulationStore((s) => s.elapsedSeconds)
  const score = useSimulationStore((s) => s.score)

  // Brief panel state (collapsible full brief)
  const [briefOpen, setBriefOpen] = useState(false)
  // Popover state: which agent is selected
  const [selectedAgent, setSelectedAgent] = useState<SocAgentId | null>(null)
  // Rivera speech bubble shown on entry
  const [riveraBubbleDismissed, setRiveraBubbleDismissed] = useState(false)

  const socRoom = useSocRoom()

  const handleAgentClick = useCallback(
    (agentId: number) => {
      const agentKey = socRoom.handleAgentClick(agentId)
      if (agentKey) setSelectedAgent(agentKey)
    },
    [socRoom],
  )

  const handleExecuteAction = useCallback(
    (actionId: ActionId) => {
      socRoom.handleExecuteAction(actionId)
      setSelectedAgent(null)
    },
    [socRoom],
  )

  // Format elapsed time as MM:SS
  const elapsed = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(elapsedSeconds % 60).padStart(2, "0")}`

  if (screen === "brief") return <BriefScreen />
  if (screen === "debrief") return <DebriefScreen />

  // Playing screen
  return (
    <div className="relative flex flex-col h-screen bg-[#0D0D0D] overflow-hidden">

      {/* ── Top bar ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-green-500/10 bg-black/40 z-10">
        <div className="flex items-center gap-3">
          <span className="font-mono text-green-500/50 text-xs uppercase tracking-wider">
            INCIDENT RESPONSE
          </span>
          {scenario && (
            <span className="font-mono text-green-500/70 text-xs truncate max-w-[200px]">
              {scenario.title}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Threat level */}
          <span
            className={cn(
              "font-mono text-xs border rounded px-2 py-0.5",
              THREAT_COLORS[threatLevel] ?? "text-green-500/50 border-green-500/20",
            )}
          >
            {threatLevel.toUpperCase()}
          </span>

          {/* Timer */}
          <span className="font-mono text-green-500/60 text-xs tabular-nums">{elapsed}</span>

          {/* Score */}
          <span className="font-mono text-green-400 text-xs tabular-nums">{score} pts</span>

          {/* Brief toggle */}
          <button
            onClick={() => setBriefOpen((v) => !v)}
            className="font-mono text-green-500/50 hover:text-green-500 text-xs transition-colors border border-green-500/20 hover:border-green-500/40 rounded px-2 py-0.5"
          >
            {briefOpen ? "HIDE BRIEF" : "READ BRIEF"}
          </button>
        </div>
      </div>

      {/* ── Main area ──────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* SOC Room canvas */}
        <div className="relative flex-1">
          <SocRoomCanvas
            officeStateRef={socRoom.officeStateRef}
            controls={{
              ...socRoom,
              handleAgentClick,
            }}
          />

          {/* Attacker event alert overlay */}
          <AttackerAlert />

          {/* Rivera speech bubble — shown on entry until dismissed */}
          {!riveraBubbleDismissed && scenario && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 max-w-sm w-full px-4 z-20">
              <div className="bg-black/90 border border-green-500/40 rounded-lg p-3 font-mono text-xs">
                <p className="text-green-500/60 text-xs mb-1">
                  {SOC_AGENTS.tier1.name} · {SOC_AGENTS.tier1.role}
                </p>
                <p className="text-green-400 leading-relaxed line-clamp-3">
                  {scenario.narrative.slice(0, 180)}
                  {scenario.narrative.length > 180 ? "..." : ""}
                </p>
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => setRiveraBubbleDismissed(true)}
                    className="text-green-500/50 hover:text-green-500 transition-colors"
                  >
                    Got it
                  </button>
                  <button
                    onClick={() => { setBriefOpen(true); setRiveraBubbleDismissed(true) }}
                    className="text-green-400 hover:text-green-300 transition-colors"
                  >
                    Read full brief →
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Full brief panel — collapsible sidebar */}
        {briefOpen && scenario && (
          <div className="w-80 border-l border-green-500/10 bg-black/60 overflow-y-auto p-4 flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-green-500/60 text-xs uppercase tracking-wider">
                Incident Brief
              </span>
              <button
                onClick={() => setBriefOpen(false)}
                className="font-mono text-green-500/40 hover:text-green-500 text-xs transition-colors"
              >
                [close]
              </button>
            </div>
            <h2 className="font-mono text-green-400 text-sm font-semibold mb-2 leading-snug">
              {scenario.title}
            </h2>
            <p className="font-mono text-green-500/60 text-xs leading-relaxed whitespace-pre-wrap">
              {scenario.narrative}
            </p>
            {scenario.objectives && scenario.objectives.length > 0 && (
              <div className="mt-4">
                <p className="font-mono text-green-500/40 text-xs uppercase tracking-wider mb-2">
                  Objectives
                </p>
                <ul className="space-y-1">
                  {scenario.objectives.map((obj, i) => (
                    <li key={i} className="font-mono text-green-500/60 text-xs flex gap-2">
                      <span className="text-green-500/30">›</span>
                      {obj}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Agent popover ──────────────────────────────────────────────────── */}
      {selectedAgent && (
        <AgentPopover
          agentKey={selectedAgent}
          actions={socRoom.agentActions[selectedAgent]}
          onExecute={handleExecuteAction}
          onClose={() => setSelectedAgent(null)}
        />
      )}
    </div>
  )
}
