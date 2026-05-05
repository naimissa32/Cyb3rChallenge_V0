"use client"

import { useEffect } from "react"

import { ArtifactViewer } from "@/components/spike/artifact-viewer"
import { AttackGraphSpike } from "@/components/spike/attack-graph-spike"
import { AttackerHUD } from "@/components/spike/attacker-hud"
import { BriefSpike } from "@/components/spike/brief-spike"
import { CardHand } from "@/components/spike/card-hand"
import { DebriefSpike } from "@/components/spike/debrief-spike"
import { DirectorBar } from "@/components/spike/director-bar"
import { IncidentLog } from "@/components/spike/incident-log"
import { ToastStack } from "@/components/spike/toast-stack"
import { useSpikeStore } from "@/lib/spike/spike-store"

export function SpikeShell(): React.ReactElement {
  const screen = useSpikeStore((s) => s.screen)
  const reset = useSpikeStore((s) => s.reset)
  const selectCard = useSpikeStore((s) => s.selectCard)

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      reset()
    }
  }, [reset])

  // ESC deselects card
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === "Escape") selectCard(null)
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [selectCard])

  if (screen === "brief") return <BriefSpike />
  if (screen === "debrief") return <DebriefSpike />

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#060608]">
      <SpikeTopBar />
      <DirectorBar />
      <AttackerHUD />
      <div className="flex flex-1 min-h-0">
        <aside className="w-[320px] flex-shrink-0 border-r border-white/5 min-h-0">
          <IncidentLog />
        </aside>
        <main className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 min-h-0 flex">
            <div className="flex-1 relative">
              <AttackGraphSpike />
            </div>
            <div className="w-[440px] flex-shrink-0 min-h-0">
              <ArtifactViewer />
            </div>
          </div>
          <CardHand />
        </main>
      </div>
      <ToastStack />
    </div>
  )
}

function SpikeTopBar(): React.ReactElement {
  const scenario = useSpikeStore((s) => s.scenario)
  const endGame = useSpikeStore((s) => s.endGame)
  return (
    <header className="h-10 flex-shrink-0 flex items-center bg-[#080810] border-b border-white/5 font-mono text-[11px]">
      <div className="px-4 h-full flex items-center border-r border-white/5">
        <span className="text-green-400 font-bold tracking-widest">◈ CYB3R</span>
        <span className="text-white/25 mx-2">·</span>
        <span className="text-white/40">SPIKE</span>
      </div>
      <div className="px-4 h-full flex items-center text-white/55 truncate">
        {scenario?.title ?? "—"}
      </div>
      <button
        onClick={() => endGame("forensic-win")}
        className="ml-auto px-4 h-full text-white/30 hover:text-white/70 border-l border-white/5"
        title="Forzar debrief"
      >
        terminar
      </button>
    </header>
  )
}
