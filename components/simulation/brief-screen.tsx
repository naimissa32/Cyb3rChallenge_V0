"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Clock, Target, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import { simLog, SIM_DEBUG } from "@/store/simulation-store"
import type { Scenario, StageId } from "@/types/simulation"

const STAGE_COLORS: Record<StageId, string> = {
  alert: "text-red-400 border-red-500/30 bg-red-500/8",
  investigation: "text-amber-400 border-amber-500/30 bg-amber-500/8",
  discovery: "text-amber-400 border-amber-500/30 bg-amber-500/8",
  containment: "text-green-400 border-green-500/30 bg-green-500/8",
  debrief: "text-blue-400 border-blue-500/30 bg-blue-500/8",
}

const STAGE_DOT_COLORS: Record<StageId, string> = {
  alert: "bg-red-500",
  investigation: "bg-amber-500",
  discovery: "bg-amber-500",
  containment: "bg-green-500",
  debrief: "bg-blue-500",
}

const DIFFICULTY_BADGE: Record<Scenario["difficulty"], string> = {
  easy: "text-green-400 bg-green-500/10 border-green-500/20",
  medium: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  hard: "text-red-400 bg-red-500/10 border-red-500/20",
}

export function BriefScreen() {
  const scenario = useSimulationStore((s) => s.scenario)
  const startScenario = useSimulationStore((s) => s.startScenario)
  const router = useRouter()

  // Log what the user sees on the brief screen — full scenario context for QA
  useEffect(() => {
    if (!scenario || !SIM_DEBUG) return
    simLog("SCENARIO_BRIEF", {
      scenarioId:        scenario.id,
      title:             scenario.title,
      difficulty:        scenario.difficulty,
      category:          scenario.category,
      estimatedMinutes:  scenario.estimatedMinutes,
      scope:             scenario.scope ?? "—",
      narrative:         scenario.narrative,
      objectives:        scenario.objectives,
      stages:            scenario.stages.map((s) => ({
        id: s.id, label: s.label, durationSec: s.durationSeconds, objective: s.objective,
      })),
      optimalSequence:   scenario.optimalSequence ?? [],
      totalActions:      scenario.actions.length,
      attackerEvents:    scenario.attackerEvents.length,
      nodes:             scenario.nodes.map((n) => ({ id: n.id, label: n.label, state: n.state })),
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario?.id])

  function handleBegin(): void {
    if (!scenario) return
    startScenario(scenario)
    router.push(`/simulation/${scenario.id}/play`)
  }

  if (!scenario) return null

  const titleWords = scenario.title.split(" ")
  const lastWord = titleWords[titleWords.length - 1]
  const leadWords = titleWords.slice(0, -1).join(" ")

  return (
    <div className="min-h-screen w-full bg-[#060608] flex flex-col">
      {/* Header */}
      <div className="relative overflow-hidden flex-shrink-0">
        {/* Glow background */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 60% 50%, rgba(239,68,68,0.15) 0%, rgba(245,158,11,0.08) 30%, transparent 60%)",
          }}
        />
        {/* Noise texture overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-12 md:py-16">
          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            {/* HIGH badge */}
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-widest uppercase px-2.5 py-1 rounded-sm border border-red-500/30 bg-red-500/10 text-red-400">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500" />
              </span>
              HIGH
            </span>

            {/* Difficulty */}
            <span
              className={cn(
                "inline-flex items-center font-mono text-xs font-semibold tracking-widest uppercase px-2.5 py-1 rounded-sm border",
                DIFFICULTY_BADGE[scenario.difficulty]
              )}
            >
              {scenario.difficulty}
            </span>

            {/* Category */}
            <span className="inline-flex items-center font-mono text-xs tracking-wide px-2.5 py-1 rounded-sm border border-white/5 bg-white/[0.03] text-white/40">
              {scenario.category}
            </span>

            {/* Time */}
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-white/40">
              <Clock className="h-3 w-3" />
              {scenario.estimatedMinutes} min
            </span>
          </div>

          {/* Title */}
          <h1 className="font-mono text-3xl md:text-4xl lg:text-5xl font-bold leading-tight tracking-tight mb-3">
            <span className="text-white/90">{leadWords} </span>
            <span className="text-green-400">{lastWord}</span>
          </h1>

          {/* Subtitle */}
          <p className="font-mono text-sm md:text-base text-white/40 tracking-wide">
            — {scenario.subtitle}
          </p>
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-white/5 flex-shrink-0" />

      {/* Body */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-6 lg:px-8 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Mission Briefing */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-6 flex flex-col gap-8">

            {/* Narrative */}
            <div>
              {/* Section label — same treatment as "Live Threat Intelligence" */}
              <div className="flex items-center gap-2 mb-5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
                </span>
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-white/50">
                  Mission Briefing
                </span>
              </div>

              {/* Narrative with left accent border */}
              <div className="relative pl-4 border-l border-white/10">
                <p className="font-sans text-sm text-white/75 leading-[1.8]">
                  {scenario.narrative}
                </p>
              </div>
            </div>

            {/* Mission Parameters */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Target className="h-3 w-3 text-green-500/60" />
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-white/50">
                  Mission Parameters
                </span>
              </div>
              <ul className="space-y-3">
                {scenario.objectives.map((obj, i) => (
                  <li key={i} className="flex items-start gap-3 group">
                    <span className="font-mono text-xs font-bold text-green-500/70 mt-0.5 flex-shrink-0 w-5">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="font-sans text-xs text-white/60 leading-relaxed group-hover:text-white/80 transition-colors duration-200">
                      {obj}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* CTA */}
            <div className="mt-auto pt-4">
              <button
                onClick={handleBegin}
                className={cn(
                  "w-full font-mono text-sm font-bold tracking-widest uppercase",
                  "bg-green-500 hover:bg-green-400",
                  "text-black",
                  "px-6 py-4 rounded-sm",
                  "transition-all duration-200",
                  "flex items-center justify-center gap-2",
                  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-green-500/50",
                  "hover:shadow-[0_0_30px_rgba(34,197,94,0.25)]"
                )}
              >
                Begin Incident
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right: Operation Stages */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-6">
            <div className="flex items-center gap-2 mb-5">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-white/50">
                Operation Stages
              </span>
              <span className="ml-auto font-mono text-[10px] text-amber-500/60 border border-amber-500/20 px-1.5 py-0.5 rounded-sm tracking-widest">
                INCIDENT ACTIVE
              </span>
            </div>

            <div className="space-y-3">
              {scenario.stages
                .filter((s) => s.id !== "debrief")
                .map((stage, i) => (
                  <div
                    key={stage.id}
                    className={cn(
                      "flex items-start gap-3 px-3.5 py-3 rounded-sm border",
                      STAGE_COLORS[stage.id]
                    )}
                  >
                    <div className="flex items-center gap-2 flex-shrink-0 pt-0.5">
                      <span className="font-mono text-xs text-white/20">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full flex-shrink-0",
                          STAGE_DOT_COLORS[stage.id]
                        )}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-mono text-xs font-semibold tracking-wide">
                          {stage.label}
                        </span>
                        <span className="font-mono text-xs text-white/25 flex-shrink-0">
                          {Math.floor(stage.durationSeconds / 60)}:
                          {String(stage.durationSeconds % 60).padStart(2, "0")}
                        </span>
                      </div>
                      <p className="font-sans text-xs text-white/40 leading-relaxed">
                        {stage.objective}
                      </p>
                    </div>
                  </div>
                ))}
            </div>

            {/* Warning notice */}
            <div className="mt-5 flex items-start gap-3 px-3.5 py-3.5 bg-amber-500/[0.06] border border-amber-500/25 rounded-sm">
              <span className="font-mono text-xs font-bold text-amber-400 flex-shrink-0 mt-0.5">!</span>
              <p className="font-sans text-xs text-white/55 leading-relaxed">
                El atacante está activo. Cada acción incorrecta o tardía aumenta el threat level y
                reduce tu score. <span className="text-amber-400/80 font-medium">Actúa con precisión.</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
