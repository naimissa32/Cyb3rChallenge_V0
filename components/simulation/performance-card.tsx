"use client"

import { cn } from "@/lib/utils"
import type { SkillProfile } from "@/types/simulation"

// ─── Types ────────────────────────────────────────────────────────────────────

interface PerformanceCardProps {
  score: number
  maxPossibleScore: number
  skillProfile: SkillProfile
  totalTimeSeconds: number
  estimatedMinutes: string
  difficulty: "easy" | "medium" | "hard"
  category: string
  title: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SKILL_LABELS: Record<keyof SkillProfile, string> = {
  speed: "Velocidad",
  methodology: "Metodología",
  riskAssessment: "Evaluación de Riesgo",
  technicalDepth: "Profundidad Técnica",
  communication: "Comunicación",
  correctness: "Corrección de Ataque",
  pressureResilience: "Resiliencia bajo Presión",
}

const DIFFICULTY_LABELS: Record<"easy" | "medium" | "hard", string> = {
  easy: "Fácil",
  medium: "Medio",
  hard: "Difícil",
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getBadge(percentage: number): {
  label: string
  colorClass: string
  bgClass: string
  borderClass: string
  glowColor: string
} {
  if (percentage >= 80) {
    return {
      label: "Expert",
      colorClass: "text-green-400",
      bgClass: "bg-green-500/10",
      borderClass: "border-green-500/30",
      glowColor: "rgba(34,197,94,0.25)",
    }
  }
  if (percentage >= 60) {
    return {
      label: "Proficient",
      colorClass: "text-amber-400",
      bgClass: "bg-amber-500/10",
      borderClass: "border-amber-500/30",
      glowColor: "rgba(245,158,11,0.2)",
    }
  }
  return {
    label: "Developing",
    colorClass: "text-zinc-400",
    bgClass: "bg-zinc-500/10",
    borderClass: "border-zinc-500/30",
    glowColor: "rgba(161,161,170,0.12)",
  }
}

function getDominantSkill(profile: SkillProfile): keyof SkillProfile {
  const definedKeys = (Object.keys(profile) as (keyof SkillProfile)[]).filter(
    (key) => profile[key] !== undefined
  )
  return definedKeys.reduce((best, key) =>
    (profile[key] ?? 0) > (profile[best] ?? 0) ? key : best
  )
}

function getWeakestSkill(profile: SkillProfile): keyof SkillProfile {
  const definedKeys = (Object.keys(profile) as (keyof SkillProfile)[]).filter(
    (key) => profile[key] !== undefined
  )
  return definedKeys.reduce((worst, key) =>
    (profile[key] ?? 0) < (profile[worst] ?? 0) ? key : worst
  )
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

function getEstimatedSeconds(estimatedMinutes: string): number | null {
  const match = estimatedMinutes.match(/(\d+)/)
  if (!match) return null
  return parseInt(match[1], 10) * 60
}

function getMotivationalMessage(percentage: number): string {
  if (percentage >= 90) return "Rendimiento excepcional"
  if (percentage >= 75) return "Muy buen desempeño"
  if (percentage >= 60) return "Buen progreso, seguí mejorando"
  if (percentage >= 40) return "Base sólida para crecer"
  return "Cada challenge te hace más fuerte"
}

// ─── Component ────────────────────────────────────────────────────────────────

export function PerformanceCard({
  score,
  maxPossibleScore,
  skillProfile,
  totalTimeSeconds,
  estimatedMinutes,
  difficulty,
  category,
  title,
}: PerformanceCardProps): React.ReactElement {
  const percentage =
    maxPossibleScore > 0 ? Math.round((score / maxPossibleScore) * 100) : 0

  const badge = getBadge(percentage)
  const dominantKey = getDominantSkill(skillProfile)
  const weakestKey = getWeakestSkill(skillProfile)

  const estimatedSeconds = getEstimatedSeconds(estimatedMinutes)
  const timeDeltaSeconds = estimatedSeconds
    ? totalTimeSeconds - estimatedSeconds
    : null

  const formattedTime = formatTime(totalTimeSeconds)

  return (
    <div
      id="performance-card"
      className="w-full rounded-xl border border-white/10 bg-gradient-to-b from-[#0a0a0c] to-[#060608] p-8"
    >
      {/* Header — platform label */}
      <div className="mb-6 flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-green-500/70">
          Cyb3rChallenge
        </span>
      </div>

      {/* Badge — big and prominent with glow */}
      <div className="mb-6 flex justify-center">
        <div
          className={cn(
            "rounded-full border px-8 py-3",
            badge.bgClass,
            badge.borderClass
          )}
          style={{ boxShadow: `0 0 32px ${badge.glowColor}, 0 0 64px ${badge.glowColor}` }}
        >
          <span className={cn("font-mono text-3xl font-bold tracking-wide", badge.colorClass)}>
            {badge.label}
          </span>
        </div>
      </div>

      {/* Title */}
      <p className="mb-6 text-center font-mono text-xs text-zinc-500 leading-snug line-clamp-2">
        {title}
      </p>

      {/* Score — largest visual element */}
      <div className="mb-2 text-center">
        <span className="font-mono text-5xl font-bold text-white tabular-nums">
          {score}
        </span>
        <span className="ml-2 font-mono text-lg text-zinc-500">pts</span>
      </div>

      {/* Motivational message instead of raw percentage */}
      <p className="mb-1 text-center font-mono text-sm text-green-400/80">
        {getMotivationalMessage(percentage)}
      </p>
      <p className="mb-6 text-center font-mono text-[10px] text-zinc-600">
        {percentage}% del puntaje óptimo
      </p>

      {/* Fortaleza / Oportunidad with icons */}
      <div className="mb-6 space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-green-400 text-sm flex-shrink-0">▲</span>
          <span className="text-[10px] text-zinc-600 uppercase tracking-wider font-mono w-24 shrink-0">
            Fortaleza
          </span>
          <span className="text-xs font-mono text-green-400 font-medium">
            {SKILL_LABELS[dominantKey]}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-amber-400 text-sm flex-shrink-0">△</span>
          <span className="text-[10px] text-zinc-600 uppercase tracking-wider font-mono w-24 shrink-0">
            Oportunidad
          </span>
          <span className="text-xs font-mono text-zinc-400">
            {SKILL_LABELS[weakestKey]}
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="mb-6 h-px bg-white/5" />

      {/* Time */}
      <div className="mb-6 text-center">
        <span className="font-mono text-sm text-zinc-300">
          Completado en{" "}
          <span className="text-white font-medium">{formattedTime}</span>
        </span>
        {timeDeltaSeconds !== null && (
          <p className="mt-0.5 font-mono text-[10px] text-zinc-600">
            {timeDeltaSeconds > 0
              ? `+${formatTime(timeDeltaSeconds)} vs estimado`
              : timeDeltaSeconds < 0
              ? `-${formatTime(Math.abs(timeDeltaSeconds))} vs estimado`
              : "Dentro del estimado"}
          </p>
        )}
      </div>

      {/* Footer tags */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="rounded-md border border-white/8 bg-white/4 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
          {category}
        </span>
        <span
          className={cn(
            "rounded-md border px-2 py-0.5 font-mono text-[10px]",
            difficulty === "hard"
              ? "border-red-500/20 bg-red-500/8 text-red-400"
              : difficulty === "medium"
              ? "border-amber-500/20 bg-amber-500/8 text-amber-400"
              : "border-green-500/20 bg-green-500/8 text-green-400"
          )}
        >
          {DIFFICULTY_LABELS[difficulty]}
        </span>
      </div>
    </div>
  )
}
