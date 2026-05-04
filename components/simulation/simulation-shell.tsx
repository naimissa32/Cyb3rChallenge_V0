"use client"

import { useState, useCallback, useRef } from "react"

import { TopBar } from "@/components/simulation/top-bar"
import { ThreatFeed } from "@/components/simulation/threat-feed"
import { IncidentChat } from "@/components/simulation/incident-chat"
import { WorkspaceTabs } from "@/components/simulation/workspace-tabs"
import { AttackGraph } from "@/components/simulation/attack-graph"

const MIN_TERMINAL_H = 120
const MAX_TERMINAL_H = 500
const DEFAULT_TERMINAL_H = 200

export function SimulationShell(): React.ReactElement {
  const [terminalHeight, setTerminalHeight] = useState(DEFAULT_TERMINAL_H)
  const draggingRef = useRef(false)

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    draggingRef.current = true

    const startY = e.clientY
    const startH = terminalHeight

    const onMouseMove = (ev: MouseEvent): void => {
      if (!draggingRef.current) return
      const delta = startY - ev.clientY
      const newH = Math.max(MIN_TERMINAL_H, Math.min(MAX_TERMINAL_H, startH + delta))
      setTerminalHeight(newH)
    }

    const onMouseUp = (): void => {
      draggingRef.current = false
      document.removeEventListener("mousemove", onMouseMove)
      document.removeEventListener("mouseup", onMouseUp)
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
    }

    document.body.style.cursor = "row-resize"
    document.body.style.userSelect = "none"
    document.addEventListener("mousemove", onMouseMove)
    document.addEventListener("mouseup", onMouseUp)
  }, [terminalHeight])

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#060608]">
      {/* Fixed top bar */}
      <TopBar />

      {/* Adversary ticker — appears once the first threat feed entry triggers */}
      <ThreatFeed />

      {/* Main content area */}
      <div className="flex flex-1 min-h-0">
        {/* Left panel: Incident Chat + Action Cards */}
        <aside className="w-[360px] flex-shrink-0 flex flex-col bg-[#0a0a0c] border-r border-white/5 min-h-0">
          <IncidentChat />
        </aside>

        {/* Center: Attack Graph + Terminal */}
        <div className="flex-1 flex flex-col min-w-0">
          <div id="graph-container" className="flex-1 relative bg-[#060608] min-h-0">
            <AttackGraph />
          </div>

          {/* Resizable divider */}
          <div
            role="separator"
            aria-orientation="horizontal"
            onMouseDown={handleMouseDown}
            className="h-1.5 flex-shrink-0 cursor-row-resize bg-[#060608] hover:bg-green-500/10 transition-colors duration-150 border-t border-white/5 flex items-center justify-center group"
          >
            <div className="w-8 h-0.5 rounded-full bg-white/10 group-hover:bg-green-500/30 transition-colors" />
          </div>

          <div className="flex-shrink-0" style={{ height: terminalHeight }}>
            <WorkspaceTabs />
          </div>
        </div>
      </div>
    </div>
  )
}
