"use client"

import { useState, useEffect, useRef } from "react"

import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import { useGameAudio } from "@/hooks/use-game-audio"
import type { ThreatLevel, StageId } from "@/types/simulation"

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

function formatCountdown(elapsedSeconds: number, durationSeconds: number): string {
  const remaining = Math.max(0, durationSeconds - elapsedSeconds)
  const m = Math.floor(remaining / 60)
  const s = remaining % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

const THREAT_CONFIG: Record<ThreatLevel, { label: string; classes: string; pulse: boolean }> = {
  low: {
    label: "LOW",
    classes: "text-green-400",
    pulse: false,
  },
  medium: {
    label: "MEDIUM",
    classes: "text-amber-400",
    pulse: false,
  },
  high: {
    label: "HIGH",
    classes: "text-red-400",
    pulse: false,
  },
  critical: {
    label: "CRITICAL",
    classes: "text-red-400",
    pulse: true,
  },
}

const STAGE_BADGE_CONFIG: Record<StageId, { classes: string }> = {
  alert: { classes: "text-amber-400 bg-amber-500/10 border-amber-500/25" },
  investigation: { classes: "text-blue-400 bg-blue-500/10 border-blue-500/25" },
  discovery: { classes: "text-amber-400 bg-amber-500/10 border-amber-500/25" },
  containment: { classes: "text-green-400 bg-green-500/10 border-green-500/25" },
  debrief: { classes: "text-white/40 bg-white/5 border-white/10" },
}

export function TopBar() {
  const scenario = useSimulationStore((s) => s.scenario)
  const currentStageIndex = useSimulationStore((s) => s.currentStageIndex)
  const score = useSimulationStore((s) => s.score)
  const threatLevel = useSimulationStore((s) => s.threatLevel)
  const elapsedSeconds = useSimulationStore((s) => s.elapsedSeconds)
  const screen = useSimulationStore((s) => s.screen)

  const { isMuted, toggleMute } = useGameAudio(screen)

  const [scoreDelta, setScoreDelta] = useState<number | null>(null)
  const prevScoreRef = useRef<number>(score)

  useEffect(() => {
    const delta = score - prevScoreRef.current
    prevScoreRef.current = score
    if (delta > 0) {
      setScoreDelta(delta)
      const id = setTimeout(() => setScoreDelta(null), 900)
      return () => clearTimeout(id)
    }
  }, [score])

  const currentStage = scenario?.stages[currentStageIndex]
  const threat = THREAT_CONFIG[threatLevel]
  const stageBadge = currentStage ? STAGE_BADGE_CONFIG[currentStage.id] : null

  const totalDuration = scenario?.stages
    .filter((s) => s.id !== "debrief")
    .reduce((sum, s) => sum + s.durationSeconds, 0) ?? 0

  const remaining = Math.max(0, totalDuration - elapsedSeconds)

  const countdown = totalDuration > 0
    ? formatCountdown(elapsedSeconds, totalDuration)
    : formatElapsed(elapsedSeconds)

  const timerClass = remaining < 60
    ? "text-red-400 animate-pulse tabular-nums"
    : remaining < 180
      ? "text-amber-400 tabular-nums"
      : "text-white/70 tabular-nums"

  return (
    <>
    <header
      className={cn(
        "h-12 flex-shrink-0 flex items-center bg-[#080810] border-b font-mono text-xs transition-colors duration-700",
        threatLevel === "critical"
          ? "border-red-500/30 shadow-[0_2px_20px_rgba(239,68,68,0.08)]"
          : "border-white/5"
      )}
    >
      {/* Brand */}
      <div className="flex items-center px-4 h-full border-r border-white/5 flex-shrink-0">
        <span className="text-green-400 font-bold tracking-widest">◈ CYB3R</span>
      </div>

      {/* Scenario title */}
      <div className="flex items-center px-4 h-full border-r border-white/5 min-w-0 flex-1 lg:flex-none">
        <span className="text-white/50 truncate">
          {scenario?.title ?? "—"}
          {scenario?.subtitle ? (
            <span className="text-white/25"> — {scenario.subtitle}</span>
          ) : null}
        </span>
      </div>

      {/* Stage badge */}
      {currentStage && stageBadge && (
        <div className="flex items-center px-4 h-full border-r border-white/5 flex-shrink-0">
          <span className="text-white/25 mr-2">STAGE:</span>
          <span
            className={cn(
              "px-2 py-0.5 rounded-sm border text-xs font-semibold tracking-wide uppercase",
              stageBadge.classes
            )}
          >
            {currentStage.label}
          </span>
        </div>
      )}

      {/* Timer */}
      <div className="flex items-center gap-1.5 px-4 h-full border-r border-white/5 flex-shrink-0">
        <span className="text-white/25">⏱</span>
        <span className={timerClass}>{countdown}</span>
      </div>

      {/* Threat level */}
      <div className="flex items-center gap-1.5 px-4 h-full border-r border-white/5 flex-shrink-0">
        <span className="relative flex h-1.5 w-1.5 flex-shrink-0">
          {threat.pulse && (
            <span
              className={cn(
                "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                threatLevel === "critical" ? "bg-red-400" : "bg-amber-400"
              )}
            />
          )}
          <span
            className={cn(
              "relative inline-flex rounded-full h-1.5 w-1.5",
              threatLevel === "low" && "bg-green-500",
              threatLevel === "medium" && "bg-amber-500",
              (threatLevel === "high" || threatLevel === "critical") && "bg-red-500"
            )}
          />
        </span>
        <span className={cn("font-semibold tracking-widest", threat.classes)}>{threat.label}</span>
      </div>

      {/* Score */}
      <div className="relative flex items-center gap-1.5 px-4 h-full border-r border-white/5 flex-shrink-0">
        <span className="text-white/25">◆</span>
        <span className="text-green-400 font-bold tabular-nums">{score} pts</span>
        {scoreDelta !== null && scoreDelta > 0 && (
          <span className="absolute -top-4 left-1/2 -translate-x-1/2 font-mono text-[10px] text-green-400 animate-score-pop pointer-events-none whitespace-nowrap">
            +{scoreDelta} pts
          </span>
        )}
      </div>

      {/* Mute toggle */}
      <div className="flex items-center px-3 h-full flex-shrink-0 ml-auto">
        <button
          onClick={toggleMute}
          className="font-mono text-[10px] text-white/30 hover:text-white/60 transition-colors duration-200 tracking-widest"
          aria-label={isMuted ? "Activar música" : "Silenciar música"}
        >
          {isMuted ? "♪ OFF" : "♪ ON"}
        </button>
      </div>
    </header>

    <style>{`
      @keyframes scorePop {
        0% { opacity: 1; transform: translateX(-50%) translateY(0); }
        100% { opacity: 0; transform: translateX(-50%) translateY(-12px); }
      }
      .animate-score-pop { animation: scorePop 900ms ease-out forwards; }
    `}</style>
    </>
  )
}
