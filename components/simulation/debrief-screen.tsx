"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import type React from "react"

import { toast } from "sonner"

import { useSimulationStore } from "@/store/simulation-store"
import { cn } from "@/lib/utils"
import { SkillRadar } from "@/components/simulation/skill-radar"
import { DecisionTimeline } from "@/components/simulation/decision-timeline"
import { PerformanceCard } from "@/components/simulation/performance-card"
import type { ActionId, ActionExecutionLog, DecisionQuality } from "@/types/simulation"

// ─── Helpers ─────────────────────────────────────────────────────────────────

const SKILL_LABELS: Record<string, string> = {
  speed: "Velocidad",
  methodology: "Metodología",
  riskAssessment: "Evaluación de Riesgo",
  technicalDepth: "Profundidad Técnica",
  communication: "Comunicación",
}

const QUALITY_CONFIG: Record<DecisionQuality, { label: string; color: string; bg: string }> = {
  optimal: { label: "ÓPTIMA", color: "text-green-400", bg: "bg-green-500/10" },
  acceptable: { label: "ACEPTABLE", color: "text-amber-400", bg: "bg-amber-500/10" },
  premature: { label: "PREMATURA", color: "text-red-400", bg: "bg-red-500/10" },
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

function getLevelBadge(pct: number): { label: string; color: string; border: string } {
  if (pct >= 80) return { label: "EXPERT", color: "text-green-400", border: "border-green-500/40" }
  if (pct >= 60) return { label: "PROFICIENT", color: "text-amber-400", border: "border-amber-500/40" }
  return { label: "DEVELOPING", color: "text-zinc-400", border: "border-zinc-500/40" }
}

// ─── Action Feedback Item ────────────────────────────────────────────────────

interface FeedbackItemProps {
  entry: ActionExecutionLog
  actionLabel: string
  feedback?: { correctFeedback: string; prematureFeedback: string; skillTested: string }
}

function FeedbackItem({ entry, actionLabel, feedback }: FeedbackItemProps): React.ReactElement {
  const [expanded, setExpanded] = useState(false)
  const config = QUALITY_CONFIG[entry.quality]

  return (
    <div className="border border-white/5 rounded-sm bg-[#0a0a0c]">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className={cn("font-mono text-[10px] px-1.5 py-0.5 rounded", config.bg, config.color)}>
            {config.label}
          </span>
          <span className="font-mono text-xs text-zinc-200 truncate">{actionLabel}</span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="font-mono text-[10px] text-zinc-500">
            {Math.round(entry.responseTimeMs / 1000)}s
          </span>
          <span className="font-mono text-[10px] text-zinc-600">{expanded ? "▲" : "▼"}</span>
        </div>
      </button>
      {expanded && (
        <div className="px-4 pb-3 border-t border-white/5 pt-2 flex flex-col gap-1.5">
          {feedback && (
            <>
              <p className="font-sans text-xs text-zinc-400 leading-relaxed">
                {entry.wasPremature ? feedback.prematureFeedback : feedback.correctFeedback}
              </p>
              <p className="font-mono text-[10px] text-zinc-600">
                Skill testeado: {feedback.skillTested}
              </p>
            </>
          )}
          {entry.penaltyApplied !== 0 && (
            <p className="font-mono text-[10px] text-red-400">
              Penalidad: {entry.penaltyApplied} pts
            </p>
          )}
          {entry.availableAlternatives.length > 0 && (
            <p className="font-mono text-[10px] text-zinc-600">
              Alternativas disponibles: {entry.availableAlternatives.join(", ")}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Skill Certificate ───────────────────────────────────────────────────────

interface CertificateProps {
  level: string
  category: string
  title: string
}

function SkillCertificate({ level, category, title }: CertificateProps): React.ReactElement {
  return (
    <div className="border border-white/10 rounded-lg bg-gradient-to-br from-[#0d0d0f] to-[#080810] p-5 flex flex-col items-center gap-2 text-center">
      <p className="font-mono text-[9px] text-zinc-600 tracking-[3px] uppercase">Certificado</p>
      <p className="font-mono text-sm text-zinc-200 font-medium">{title}</p>
      <p className="font-mono text-xs text-green-400">Incident Response — Nivel {level}</p>
      <p className="font-mono text-[10px] text-zinc-500">{category}</p>
    </div>
  )
}

// ─── Main component ──────────────────────────────────────────────────────────

export function DebriefScreen(): React.ReactElement {
  const router = useRouter()
  const scenario = useSimulationStore((s) => s.scenario)
  const setScenario = useSimulationStore((s) => s.setScenario)
  const score = useSimulationStore((s) => s.score)
  const scoreLog = useSimulationStore((s) => s.scoreLog)
  const isGameOver = useSimulationStore((s) => s.isGameOver)
  const gameOverReason = useSimulationStore((s) => s.gameOverReason)
  const resetSimulation = useSimulationStore((s) => s.resetSimulation)
  const debriefData = useSimulationStore((s) => s.debriefData)
  const actions = useSimulationStore((s) => s.actions)

  const isFailed = isGameOver && gameOverReason !== null && gameOverReason !== "success"

  // Compute max possible score from score log positives
  const totalPositive = scoreLog.filter((e) => e.delta > 0).reduce((sum, e) => sum + e.delta, 0)
  const maxPossibleScore = Math.max(totalPositive, score, 800)

  const scorePct = Math.round((score / maxPossibleScore) * 100)
  const badge = getLevelBadge(scorePct)

  // Find dominant and weakest skill
  const profile = debriefData?.skillProfile
  const skillEntries = profile
    ? Object.entries(profile).map(([key, val]) => ({ key, val: val as number, label: SKILL_LABELS[key] ?? key }))
    : []
  const dominant = skillEntries.length > 0 ? skillEntries.reduce((a, b) => (a.val > b.val ? a : b)) : null
  const weakest = skillEntries.length > 0 ? skillEntries.reduce((a, b) => (a.val < b.val ? a : b)) : null

  // Action label lookup
  const actionLabelMap: Record<string, string> = {}
  for (const a of actions) {
    actionLabelMap[a.id] = a.label
  }

  const handleReplay = useCallback(() => {
    if (!scenario) return
    const scenarioSnapshot = scenario
    resetSimulation()
    setScenario(scenarioSnapshot)
    router.push(`/simulation/${scenarioSnapshot.id}/brief`)
  }, [scenario, resetSimulation, setScenario, router])

  const handleShare = useCallback(async () => {
    const el = document.getElementById("performance-card")
    if (!el) { toast.info("Card no disponible"); return }
    try {
      // Dynamic import — html2canvas is an optional dependency for share feature
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const html2canvas = (await import("html2canvas" as string)).default as (
        el: HTMLElement,
        opts?: Record<string, unknown>
      ) => Promise<HTMLCanvasElement>
      const canvas = await html2canvas(el, { backgroundColor: "#060608", scale: 2 })
      canvas.toBlob((blob: Blob | null) => {
        if (!blob) return
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = `cyb3r-${scenario?.id ?? "result"}.png`
        link.click()
        URL.revokeObjectURL(url)
        toast.success("Imagen descargada")
      })
    } catch {
      // html2canvas not installed or failed — graceful fallback
      toast.info("Función de compartir disponible próximamente")
    }
  }, [scenario?.id])

  return (
    <div
      className="min-h-screen w-full bg-[#060608] overflow-y-auto"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 90% 10%, rgba(34,197,94,0.06) 0%, transparent 50%)",
      }}
    >
      <div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-8">

        {/* Header */}
        <header className="flex flex-col gap-3">
          <p className="font-mono text-sm text-zinc-500 tracking-widest uppercase">
            Incident Debrief
          </p>
          <h1 className="font-mono text-2xl font-bold text-zinc-100 leading-tight">
            {scenario?.title ?? "Debrief"}
          </h1>
          {isFailed ? (
            <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-sm bg-red-500/10 border border-red-500/30 font-mono text-xs text-red-400 tracking-widest uppercase">
              FAILED
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-sm bg-green-500/10 border border-green-500/30 font-mono text-xs text-green-400 tracking-widest uppercase">
              CONTENIDO
            </span>
          )}
          {isFailed && gameOverReason && (
            <p className="font-sans text-sm text-red-400/80">{gameOverReason}</p>
          )}
        </header>

        {/* 1. Performance Card */}
        <section aria-labelledby="perf-heading">
          <h2 id="perf-heading" className="sr-only">Performance</h2>
          {profile && (
            <PerformanceCard
              score={score}
              maxPossibleScore={maxPossibleScore}
              skillProfile={profile}
              totalTimeSeconds={debriefData?.totalTimeSeconds ?? 0}
              estimatedMinutes={scenario?.estimatedMinutes ?? "10"}
              difficulty={scenario?.difficulty ?? "medium"}
              category={scenario?.category ?? "Security"}
              title={scenario?.title ?? "Challenge"}
            />
          )}
        </section>

        {/* 2. Decision Timeline */}
        {debriefData && debriefData.actionLog.length > 0 && (
          <section
            className="bg-[#0d0d0f] border border-white/5 rounded-sm p-6 flex flex-col gap-4"
            aria-labelledby="timeline-heading"
          >
            <h2 id="timeline-heading" className="font-mono text-xs text-zinc-500 tracking-widest uppercase">
              Timeline de Decisiones
            </h2>
            <DecisionTimeline
              actionLog={debriefData.actionLog}
              optimalSequence={debriefData.optimalSequence}
              totalTimeSeconds={debriefData.totalTimeSeconds}
            />
          </section>
        )}

        {/* 3. Skill Radar */}
        {profile && (
          <section
            className="bg-[#0d0d0f] border border-white/5 rounded-sm p-6 flex flex-col gap-4"
            aria-labelledby="radar-heading"
          >
            <h2 id="radar-heading" className="font-mono text-xs text-zinc-500 tracking-widest uppercase">
              Perfil de Habilidades
            </h2>
            <SkillRadar profile={profile} />
            <div className="flex flex-wrap gap-4 justify-center">
              {skillEntries.map(({ key, val, label }) => (
                <div key={key} className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-zinc-500">{label}:</span>
                  <span className={cn("font-mono text-xs", val >= 70 ? "text-green-400" : val >= 40 ? "text-amber-400" : "text-red-400")}>
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4. Feedback por Acción */}
        {debriefData && debriefData.actionLog.length > 0 && (
          <section
            className="flex flex-col gap-4"
            aria-labelledby="feedback-heading"
          >
            <h2 id="feedback-heading" className="font-mono text-xs text-zinc-500 tracking-widest uppercase">
              Feedback por Acción
            </h2>
            <div className="flex flex-col gap-2">
              {debriefData.actionLog
                .filter((entry) => entry.actionId !== "status")
                .map((entry) => (
                  <FeedbackItem
                    key={entry.actionId}
                    entry={entry}
                    actionLabel={actionLabelMap[entry.actionId] ?? entry.actionId}
                    feedback={scenario?.actionFeedback?.[entry.actionId as ActionId]}
                  />
                ))}
            </div>
          </section>
        )}

        {/* 5. Skill Certificate */}
        <section aria-labelledby="cert-heading">
          <h2 id="cert-heading" className="sr-only">Certificado</h2>
          <SkillCertificate
            level={badge.label}
            category={scenario?.category ?? "Security"}
            title={scenario?.title ?? "Challenge"}
          />
        </section>

        {/* 6. CTAs */}
        <footer className="flex flex-wrap items-center gap-3 pt-2 pb-4">
          <button
            type="button"
            onClick={handleShare}
            className={cn(
              "inline-flex items-center gap-2 px-5 py-2.5",
              "font-mono text-sm text-zinc-100",
              "border border-green-500/40 rounded-sm",
              "bg-green-500/10",
              "transition-all duration-200",
              "hover:bg-green-500/20 hover:border-green-500/70",
              "hover:shadow-[0_0_16px_rgba(34,197,94,0.15)]"
            )}
          >
            Compartir resultado
          </button>

          <button
            type="button"
            onClick={handleReplay}
            className={cn(
              "inline-flex items-center gap-2 px-5 py-2.5",
              "font-mono text-sm text-green-400",
              "border border-green-500/20 rounded-sm",
              "bg-green-500/5",
              "transition-all duration-200",
              "hover:bg-green-500/10 hover:border-green-500/40"
            )}
          >
            Jugar de nuevo
          </button>

          <button
            type="button"
            disabled
            title="Próximamente"
            aria-disabled="true"
            className={cn(
              "inline-flex items-center gap-2 px-5 py-2.5",
              "font-mono text-sm text-zinc-600",
              "border border-white/5 rounded-sm",
              "bg-zinc-900/50 cursor-not-allowed"
            )}
          >
            Próximo escenario
          </button>
        </footer>
      </div>
    </div>
  )
}
