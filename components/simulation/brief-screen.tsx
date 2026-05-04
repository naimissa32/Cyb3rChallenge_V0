"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import { simLog, SIM_DEBUG } from "@/store/simulation-store"
import type { Scenario, StageId, AttackChainStep } from "@/types/simulation"

const STAGE_DOT_COLORS: Record<StageId, string> = {
  alert: "bg-red-500",
  investigation: "bg-amber-500",
  discovery: "bg-amber-500",
  containment: "bg-green-500",
  debrief: "bg-blue-500",
}

const DIFFICULTY_BADGE: Record<Scenario["difficulty"], string> = {
  easy: "text-green-400 border-green-500/30",
  medium: "text-amber-400 border-amber-500/30",
  hard: "text-red-400 border-red-500/30",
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
    <div className="min-h-screen w-full bg-[#0a0a0a] flex flex-col">

      {/* ── TOP STATUS BAR ─────────────────────────────── */}
      <div className="border-b border-white/[0.05] bg-[#0c0c0c] flex-shrink-0">
        <div className="max-w-3xl mx-auto px-6 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="relative flex h-1.5 w-1.5 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
              Incoming Transmission
            </span>
            <span className="font-mono text-[10px] text-white/15 hidden sm:block">38-17.APG</span>
            <span className="font-mono text-[10px] text-white/15 hidden sm:block">AES-256</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-[10px] text-white/15 hidden md:block tracking-widest">SIGNAL LOCK</span>
            <span className="font-mono text-[10px] text-white/20">
              {new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })} UTC
            </span>
            <span className="font-mono text-[10px] text-white/15 hidden sm:block">E3-0027-1</span>
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-green-400 tracking-widest">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-500" />
              </span>
              LIVE
            </span>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ───────────────────────────────── */}
      <div className="flex-1 max-w-3xl mx-auto w-full px-6 py-10 md:py-14">

        {/* Case file row */}
        <div className="flex items-center justify-between mb-5">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/25">
            Case File{" "}
            <span className="text-white/45">{scenario.id?.slice(0, 14).toUpperCase() ?? "CVE38-8417-A"}</span>
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/25">Classified</span>
            <span className="font-mono text-[10px] text-white/10">·</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-500/50">Operation AVSS</span>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <span className="font-mono text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 border border-red-500/30 text-red-400 rounded-[2px]">
            #recon
          </span>
          <span className={cn(
            "font-mono text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 border rounded-[2px]",
            DIFFICULTY_BADGE[scenario.difficulty]
          )}>
            {scenario.difficulty}
          </span>
          <span className="font-mono text-[10px] tracking-widest uppercase px-2 py-0.5 border border-white/10 text-white/30 rounded-[2px]">
            #{scenario.category.replace(/[\s/]+/g, "").toLowerCase()}
          </span>
          <span className="font-mono text-[10px] text-white/25 tracking-wide">
            +{scenario.estimatedMinutes}–{scenario.estimatedMinutes + 1} min
          </span>
        </div>

        {/* Title */}
        <h1 className="font-mono text-4xl md:text-5xl font-bold leading-[1.1] tracking-tight mb-4">
          <span className="text-white">{leadWords} </span>
          <span className="text-green-400">{lastWord}</span>
        </h1>

        {/* Threat label + subtitle */}
        <p className="font-mono text-xs text-white/30 tracking-wide mb-10 leading-relaxed">
          <span className="text-green-500/60">— THREAT.006</span>
          <span className="mx-2 text-white/10">—</span>
          {scenario.subtitle}
        </p>

        {/* ── SECTION 00: THREAT INTELLIGENCE (conditional) ─── */}
        {scenario.attackChain && scenario.attackChain.length > 0 && (
          <div className="mb-14">
            <div className="flex items-center gap-3 mb-7">
              <span className="font-mono text-[10px] font-bold text-green-500/60">00</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/30">Threat Intelligence</span>
              <div className="flex-1 h-px bg-white/[0.05]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-red-400/40">Intel Clasificado</span>
            </div>

            {/* CVE + CVSS badges */}
            {(scenario.cveReferences && scenario.cveReferences.length > 0) && (
              <div className="flex flex-wrap items-center gap-2 mb-5">
                {scenario.cveReferences.map((cve) => (
                  <span
                    key={cve}
                    className="font-mono text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 border border-red-500/40 text-red-400 rounded-[2px]"
                  >
                    {cve}
                  </span>
                ))}
                {scenario.cvssScore && (
                  <span className={cn(
                    "font-mono text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 border rounded-[2px]",
                    scenario.cvssScore.startsWith("9") || scenario.cvssScore.toUpperCase().includes("CRITICAL")
                      ? "border-red-500/40 text-red-400"
                      : "border-amber-500/40 text-amber-400"
                  )}>
                    CVSS {scenario.cvssScore}
                  </span>
                )}
              </div>
            )}

            {/* Attack chain */}
            <div className="mb-5">
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/20 mb-3">
                Anatomía del ataque
              </p>
              <div className="space-y-2">
                {scenario.attackChain.map((step: AttackChainStep) => (
                  <div key={step.step} className="flex items-start gap-3">
                    <span className="font-mono text-[10px] text-white/20 flex-shrink-0 mt-0.5 w-4">
                      {step.step}.
                    </span>
                    {step.techniqueId && (
                      <span className="font-mono text-[9px] px-1.5 py-0.5 rounded-[2px] bg-green-500/10 text-green-400/70 flex-shrink-0 mt-0.5">
                        {step.techniqueId}
                      </span>
                    )}
                    <span className="font-mono text-xs text-white/55 leading-snug">
                      {step.description}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Exploit mechanism */}
            {scenario.exploitMechanism && (
              <div className="mb-5 border border-white/[0.06] rounded-[2px] bg-white/[0.02] px-4 py-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/20 mb-1.5">
                  Mecanismo técnico
                </p>
                <p className="font-sans text-xs text-white/50 leading-relaxed">
                  {scenario.exploitMechanism}
                </p>
              </div>
            )}

            {/* Real incident context */}
            {scenario.realIncidentContext && (
              <div className="border-l-2 border-green-500/20 pl-4 py-1">
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/20 mb-1.5">
                  Este challenge
                </p>
                <p className="font-sans text-xs text-white/45 leading-relaxed">
                  {scenario.realIncidentContext}
                </p>
              </div>
            )}

            {/* Divider before mission briefing */}
            <div className="mt-10 h-px bg-white/[0.05]" />
          </div>
        )}

        {/* ── SECTION 01: MISSION BRIEFING ─────────────── */}
        <div className="mb-14">
          <div className="flex items-center gap-3 mb-7">
            <span className="font-mono text-[10px] font-bold text-green-500/60">01</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/30">Mission Briefing</span>
            <div className="flex-1 h-px bg-white/[0.05]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/15">Artifacts</span>
          </div>

          <p className="font-sans text-sm text-white/65 leading-[1.95] mb-8">
            {scenario.narrative}
          </p>

          {/* Security lead callout */}
          <div className="border-l-2 border-amber-500/35 pl-5 py-1">
            <p className="font-mono text-xs text-white/50 leading-[1.7]">
              El Security Lead espera que lideres la respuesta y tomes decisiones rápidas
              bajo presión.
            </p>
          </div>
        </div>

        {/* ── SECTION 02: OPERATION TIMELINE ───────────── */}
        <div className="mb-12">
          <div className="flex items-center gap-3 mb-7">
            <span className="font-mono text-[10px] font-bold text-green-500/60">02</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/30">Operation Timeline</span>
            <div className="flex-1 h-px bg-white/[0.05]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/15">
              {scenario.stages.filter((s) => s.id !== "debrief").length} Stages
            </span>
          </div>

          <div className="relative">
            {/* Vertical connector line */}
            <div className="absolute left-[52px] top-5 bottom-5 w-px bg-white/[0.07]" />

            <div className="space-y-0">
              {scenario.stages
                .filter((s) => s.id !== "debrief")
                .map((stage, i) => (
                  <div key={stage.id} className="flex items-start gap-0 py-4">
                    {/* Stage label column */}
                    <div className="flex-shrink-0 w-[52px]">
                      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/20 block leading-none mb-0.5">
                        Stage
                      </span>
                      <span className="font-mono text-[9px] font-bold text-white/25 leading-none">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>

                    {/* Dot (z-above the line) */}
                    <div className="flex-shrink-0 flex items-center justify-center w-5 mt-1 relative z-10">
                      <span className={cn("h-1.5 w-1.5 rounded-full", STAGE_DOT_COLORS[stage.id])} />
                    </div>

                    {/* Stage content */}
                    <div className="flex-1 min-w-0 pl-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-mono text-sm font-semibold text-white/80 leading-snug">
                          {stage.label}
                        </span>
                        <span className="font-mono text-[10px] text-red-400/60 flex-shrink-0 tracking-wider">
                          T+{String(Math.floor(stage.durationSeconds / 60)).padStart(2, "0")}:
                          {String(stage.durationSeconds % 60).padStart(2, "0")}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-white/25 mt-1 leading-snug">
                        {stage.objective}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* ── CTA ──────────────────────────────────────── */}
        <button
          onClick={handleBegin}
          className={cn(
            "w-full font-mono text-sm font-bold tracking-widest uppercase",
            "bg-green-500 hover:bg-green-400",
            "text-black",
            "px-6 py-4 rounded-[2px]",
            "transition-all duration-200",
            "flex items-center justify-center gap-2",
            "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-green-500/50",
            "hover:shadow-[0_0_40px_rgba(34,197,94,0.2)]"
          )}
        >
          Begin Incident
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
