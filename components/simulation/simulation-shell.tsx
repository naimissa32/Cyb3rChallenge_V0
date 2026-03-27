"use client"

import { TopBar } from "@/components/simulation/top-bar"
import { IncidentChat } from "@/components/simulation/incident-chat"
import { WorkspaceTabs } from "@/components/simulation/workspace-tabs"
import { AttackGraph } from "@/components/simulation/attack-graph"

export function SimulationShell() {
  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#060608]">
      {/* Fixed top bar */}
      <TopBar />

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
          <div className="h-[170px] flex-shrink-0">
            <WorkspaceTabs />
          </div>
        </div>
      </div>
    </div>
  )
}
