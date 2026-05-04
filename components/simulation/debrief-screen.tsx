"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import type React from "react"

import { toast } from "sonner"

import { useSimulationStore } from "@/store/simulation-store"
import { cn } from "@/lib/utils"
import { SkillRadar } from "@/components/simulation/skill-radar"
import { DecisionTimeline } from "@/components/simulation/decision-timeline"
import { PerformanceCard } from "@/components/simulation/performance-card"
import { useSaveSession } from "@/hooks/use-save-session"
import { useSubscription } from "@/hooks/use-subscription"
import { shareCertificate } from "@/lib/simulation/certificate-renderer"
import type { CertificateData } from "@/lib/simulation/certificate-renderer"
import type { ActionId, ActionExecutionLog, DecisionQuality, SkillProfile, TrapArchetype, DebriefNarrative, PreventionControls } from "@/types/simulation"

// ─── Helpers ─────────────────────────────────────────────────────────────────

const QUALITY_CONFIG: Record<DecisionQuality, { label: string; color: string; bg: string }> = {
  optimal: { label: "ÓPTIMA", color: "text-green-400", bg: "bg-green-500/10" },
  acceptable: { label: "ACEPTABLE", color: "text-amber-400", bg: "bg-amber-500/10" },
  premature: { label: "PREMATURA", color: "text-red-400", bg: "bg-red-500/10" },
}

function getLevelBadge(pct: number): { label: string; color: string; border: string } {
  if (pct >= 80) return { label: "EXPERT", color: "text-green-400", border: "border-green-500/40" }
  if (pct >= 60) return { label: "PROFICIENT", color: "text-amber-400", border: "border-amber-500/40" }
  return { label: "DEVELOPING", color: "text-zinc-400", border: "border-zinc-500/40" }
}

const SKILL_LABELS: Record<keyof SkillProfile, string> = {
  speed: "Velocidad",
  methodology: "Metodología",
  riskAssessment: "Evaluación de Riesgo",
  technicalDepth: "Profundidad Técnica",
  communication: "Comunicación",
  correctness: "Corrección de Ataque",
  pressureResilience: "Resiliencia bajo Presión",
}

function getDominantSkill(profile: SkillProfile): string {
  const entries = Object.entries(profile) as [keyof SkillProfile, number][]
  const best = entries.reduce((a, b) => (b[1] > a[1] ? b : a))
  return SKILL_LABELS[best[0]]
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

// ─── Trap Archetype labels ────────────────────────────────────────────────────

const TRAP_LABELS: Record<TrapArchetype, { name: string; color: string }> = {
  T1: { name: "Urgency Override",   color: "text-orange-400" },
  T2: { name: "Scope Blindspot",    color: "text-red-400" },
  T3: { name: "Evidence Destroyer", color: "text-red-500" },
  T4: { name: "False Recovery",     color: "text-amber-400" },
  T5: { name: "Analysis Paralysis", color: "text-yellow-400" },
  T6: { name: "Partial Closure",    color: "text-zinc-400" },
}

// ─── Counterfactual item ──────────────────────────────────────────────────────

interface CounterfactualItemProps {
  entry: ActionExecutionLog
  actionLabel: string
}

function CounterfactualItem({ entry, actionLabel }: CounterfactualItemProps): React.ReactElement | null {
  if (!entry.trapArchetype) return null
  const trap = TRAP_LABELS[entry.trapArchetype]
  const penalty = entry.penaltyApplied  // already negative

  return (
    <div className="border border-red-500/10 rounded-sm bg-red-500/[0.03] px-4 py-3 flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-400">
            {entry.trapArchetype}
          </span>
          <span className={cn("font-mono text-[10px]", trap.color)}>{trap.name}</span>
          <span className="font-mono text-xs text-zinc-300 truncate">{actionLabel}</span>
        </div>
        <span className="font-mono text-[10px] text-red-400 flex-shrink-0">
          {penalty} pts
        </span>
      </div>
      <p className="font-sans text-xs text-zinc-500 leading-relaxed">
        Si hubieras esperado el contexto correcto antes de ejecutar esta acción, habrías conservado{" "}
        <span className="text-zinc-400">{Math.abs(penalty)} puntos</span> y mantenido la integridad forense del caso.
      </p>
    </div>
  )
}

// ─── Skill Certificate ───────────────────────────────────────────────────────

interface CertificateProps {
  level: string
  levelColor: string
  category: string
  title: string
  dominantSkill: string
  score: number
  maxScore: number
}

function SkillCertificate({ level, levelColor, category, title, dominantSkill, score, maxScore }: CertificateProps): React.ReactElement {
  const pct = Math.round((score / maxScore) * 100)
  return (
    <div className="border border-white/10 rounded-lg bg-gradient-to-br from-[#0d0d0f] to-[#080810] p-6 text-center relative overflow-hidden">
      {/* Subtle accent line */}
      <div className={cn("absolute top-0 left-0 right-0 h-[2px]", levelColor === "text-green-400" ? "bg-green-500/40" : levelColor === "text-amber-400" ? "bg-amber-500/40" : "bg-zinc-500/40")} />

      <p className="font-mono text-[9px] text-zinc-600 tracking-[4px] uppercase mb-3">Certificado de competencia</p>

      <p className={cn("font-mono text-2xl font-bold mb-1", levelColor)}>{level}</p>
      <p className="font-mono text-sm text-zinc-200 font-medium mb-1">{title}</p>
      <p className="font-mono text-xs text-zinc-500 mb-4">Incident Response · {category}</p>

      <div className="flex justify-center gap-8 border-t border-white/5 pt-4">
        <div>
          <p className="font-mono text-[9px] text-zinc-600 uppercase">Score</p>
          <p className="font-mono text-sm text-zinc-300">{score}<span className="text-zinc-600">/{maxScore}</span></p>
        </div>
        <div>
          <p className="font-mono text-[9px] text-zinc-600 uppercase">Rendimiento</p>
          <p className="font-mono text-sm text-zinc-300">{pct}%</p>
        </div>
        <div>
          <p className="font-mono text-[9px] text-zinc-600 uppercase">Fortaleza</p>
          <p className="font-mono text-sm text-green-400">{dominantSkill}</p>
        </div>
      </div>

      <p className="font-mono text-[9px] text-zinc-700 mt-4">
        {new Date().toLocaleDateString("es-AR", { year: "numeric", month: "long", day: "numeric" })} · cyb3rchallenge.com
      </p>
    </div>
  )
}

// ─── Incident Narrative Card ──────────────────────────────────────────────────

interface IncidentNarrativeCardProps {
  narrative: DebriefNarrative
  pivotWasTriggered: boolean
  realIncidentContext?: string
}

function IncidentNarrativeCard({ narrative, pivotWasTriggered, realIncidentContext }: IncidentNarrativeCardProps): React.ReactElement {
  const outcomeConfig = {
    success:  { label: "CONTENIDO", color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20" },
    partial:  { label: "PARCIAL",   color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
    failure:  { label: "FALLIDO",   color: "text-red-400",   bg: "bg-red-500/10",   border: "border-red-500/20" },
  }[narrative.outcome]

  return (
    <div className="flex flex-col gap-4">
      {/* Headline */}
      <div className={cn("rounded-sm border px-4 py-3", outcomeConfig.bg, outcomeConfig.border)}>
        <div className="flex items-center gap-2 mb-1.5">
          <span className={cn("font-mono text-[9px] tracking-[3px] uppercase", outcomeConfig.color)}>
            {outcomeConfig.label}
          </span>
          {narrative.attackerAchievedGoal && (
            <span className="font-mono text-[9px] tracking-[2px] uppercase text-red-500 bg-red-500/10 border border-red-500/20 px-1.5 py-0.5 rounded">
              Objetivo del atacante: logrado
            </span>
          )}
          {pivotWasTriggered && (
            <span className="font-mono text-[9px] tracking-[2px] uppercase text-purple-400 bg-purple-500/10 border border-purple-500/20 px-1.5 py-0.5 rounded">
              Pivot detectado
            </span>
          )}
        </div>
        <p className={cn("font-mono text-sm font-semibold leading-snug", outcomeConfig.color)}>
          {narrative.headline}
        </p>
      </div>

      {/* Real incident connection */}
      {realIncidentContext && (
        <div className="border border-green-500/15 rounded-sm bg-green-500/[0.03] px-4 py-3 flex flex-col gap-1.5">
          <p className="font-mono text-[9px] text-green-500/50 tracking-[2px] uppercase">
            Conexión con el incidente real
          </p>
          <p className="font-sans text-xs text-zinc-400 leading-relaxed">{realIncidentContext}</p>
        </div>
      )}

      {/* Consequences */}
      {narrative.propagatedConsequences.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="font-mono text-[9px] text-zinc-600 tracking-[2px] uppercase">
            Consecuencias
          </p>
          {narrative.propagatedConsequences.map((c, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="font-mono text-[10px] text-zinc-600 mt-0.5 flex-shrink-0">→</span>
              <p className="font-sans text-xs text-zinc-400 leading-relaxed">{c}</p>
            </div>
          ))}
        </div>
      )}

      {/* Missed evidence */}
      {narrative.missedEvidence.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="font-mono text-[9px] text-zinc-600 tracking-[2px] uppercase">
            Evidencia no encontrada
          </p>
          {narrative.missedEvidence.map((e, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="font-mono text-[10px] text-amber-600 mt-0.5 flex-shrink-0">⚠</span>
              <p className="font-sans text-xs text-zinc-500 leading-relaxed">{e}</p>
            </div>
          ))}
        </div>
      )}

      {/* Alternative path */}
      {narrative.alternativePath && (
        <div className="border-l-2 border-green-500/20 pl-3">
          <p className="font-mono text-[9px] text-zinc-600 tracking-[2px] uppercase mb-1">
            Ruta óptima
          </p>
          <p className="font-sans text-xs text-zinc-500 leading-relaxed italic">
            {narrative.alternativePath}
          </p>
        </div>
      )}
    </div>
  )
}

// ─── Learnings Section ────────────────────────────────────────────────────────

interface LearningsSectionProps {
  keyLearnings: NonNullable<DebriefNarrative["keyLearnings"]>
}

function LearningsSection({ keyLearnings }: LearningsSectionProps): React.ReactElement {
  return (
    <div className="flex flex-col gap-4">
      {keyLearnings.techniquesExercised.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[9px] text-zinc-600 tracking-[2px] uppercase">
            Técnicas practicadas
          </p>
          <div className="border border-white/5 rounded-sm overflow-hidden">
            {keyLearnings.techniquesExercised.map((t, i) => (
              <div
                key={t.id}
                className={cn(
                  "flex items-start gap-3 px-4 py-3",
                  i > 0 && "border-t border-white/5"
                )}
              >
                <span className="font-mono text-[9px] px-1.5 py-0.5 rounded-[2px] bg-green-500/10 text-green-400/70 flex-shrink-0 mt-0.5">
                  {t.id}
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-mono text-xs text-zinc-300">{t.name}</span>
                  <span className="font-sans text-xs text-zinc-500 leading-snug">{t.observation}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {keyLearnings.conceptKey && (
        <div className="border-l-2 border-green-500/30 pl-4 py-1">
          <p className="font-mono text-[9px] text-zinc-600 tracking-[2px] uppercase mb-1.5">
            Concepto clave
          </p>
          <p className="font-sans text-sm text-zinc-300 leading-relaxed">
            {keyLearnings.conceptKey}
          </p>
        </div>
      )}
    </div>
  )
}

// ─── Prevention Section ───────────────────────────────────────────────────────

interface PreventionSectionProps {
  controls: PreventionControls
}

function PreventionSection({ controls }: PreventionSectionProps): React.ReactElement {
  const categories: { label: string; items: string[]; color: string; cisColor: string }[] = [
    { label: "Patch inmediato", items: controls.immediatePatches, color: "text-red-400", cisColor: "border-red-500/20" },
    { label: "Hardening", items: controls.hardeningSteps, color: "text-amber-400", cisColor: "border-amber-500/20" },
    { label: "Detección", items: controls.detectionRules, color: "text-blue-400", cisColor: "border-blue-500/20" },
    ...(controls.credentialHygiene && controls.credentialHygiene.length > 0
      ? [{ label: "Credenciales", items: controls.credentialHygiene, color: "text-purple-400", cisColor: "border-purple-500/20" }]
      : []),
  ]

  const phaseEntries = Object.entries(controls.frameworkPhaseMapping)

  return (
    <div className="flex flex-col gap-5">
      {categories.map(({ label, items, color, cisColor }) =>
        items.length > 0 ? (
          <div key={label} className="flex flex-col gap-2">
            <p className={cn("font-mono text-[9px] tracking-[2px] uppercase", color)}>{label}</p>
            <div className={cn("border-l-2 pl-4 flex flex-col gap-1.5", cisColor)}>
              {items.map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="font-mono text-[10px] text-zinc-600 mt-0.5 flex-shrink-0">→</span>
                  <p className="font-sans text-xs text-zinc-400 leading-relaxed">{item}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null
      )}

      {phaseEntries.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[9px] text-zinc-600 tracking-[2px] uppercase">NIST 800-61</p>
          <div className="flex flex-wrap gap-2">
            {phaseEntries.map(([phase, action]) => (
              <div
                key={phase}
                className="border border-white/[0.06] rounded-[2px] bg-white/[0.02] px-3 py-2 flex flex-col gap-0.5 min-w-0"
              >
                <span className="font-mono text-[9px] text-zinc-600 uppercase tracking-widest">{phase}</span>
                <span className="font-sans text-xs text-zinc-400 leading-snug">{action}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Pro Gate — blurred teaser for locked sections ───────────────────────────

function ProGate({ featureName }: { featureName: string }): React.ReactElement {
  return (
    <div className="relative rounded-sm border border-white/5 bg-[#0d0d0f] overflow-hidden">
      {/* Blurred content placeholder */}
      <div className="h-32 flex items-center justify-center select-none" aria-hidden>
        <div className="w-full h-full bg-gradient-to-b from-transparent via-[#0d0d0f]/60 to-[#0d0d0f]" />
      </div>

      {/* Lock overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0d0d0f]/80 backdrop-blur-[2px]">
        <span className="font-mono text-[10px] text-zinc-600 tracking-[3px] uppercase">Pro</span>
        <p className="font-mono text-sm text-zinc-300 text-center px-4">
          {featureName} disponible en Plan Pro
        </p>
        <Link
          href="/billing"
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2",
            "font-mono text-xs text-green-400",
            "border border-green-500/30 rounded-sm",
            "bg-green-500/5",
            "transition-all duration-200",
            "hover:bg-green-500/10 hover:border-green-500/50"
          )}
        >
          Upgrade a Pro — $9/mes
        </Link>
      </div>
    </div>
  )
}

// ─── Section wrapper with green accent border ────────────────────────────────

function DebriefSection({
  title,
  id,
  children,
}: {
  title: string
  id: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <section
      className="border-l-2 border-green-500/30 pl-6 flex flex-col gap-4"
      aria-labelledby={id}
    >
      <h2 id={id} className="font-mono text-[11px] text-zinc-500 tracking-[3px] uppercase">
        {title}
      </h2>
      {children}
    </section>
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

  // Auto-save session to DB (best-effort, fires once)
  useSaveSession()

  // Tier gate — Pro users get full debrief analytics, Team users can assign
  const { hasProAccess, isTeam, isLoading: tierLoading } = useSubscription()

  const isFailed = isGameOver && gameOverReason !== null && gameOverReason !== "success"

  // Compute max possible score from score log positives
  const totalPositive = scoreLog.filter((e) => e.delta > 0).reduce((sum, e) => sum + e.delta, 0)
  const maxPossibleScore = Math.max(totalPositive, score, 800)

  const scorePct = Math.round((score / maxPossibleScore) * 100)
  const badge = getLevelBadge(scorePct)

  const profile = debriefData?.skillProfile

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
    if (!scenario || !profile) { toast.info("Datos no disponibles"); return }
    try {
      const certData: CertificateData = {
        playerName: "Challenger",
        scenarioTitle: scenario.title,
        category: scenario.category ?? "Security",
        level: badge.label as CertificateData["level"],
        score,
        maxScore: maxPossibleScore,
        timeSec: debriefData?.totalTimeSeconds ?? 0,
        dominantSkill: getDominantSkill(profile),
        date: new Date().toLocaleDateString("es-AR", { year: "numeric", month: "long", day: "numeric" }),
      }
      const result = await shareCertificate(certData)
      toast.success(result === "shared" ? "Resultado compartido" : "Certificado descargado")
    } catch {
      toast.info("No se pudo generar el certificado")
    }
  }, [scenario, profile, badge.label, score, maxPossibleScore, debriefData?.totalTimeSeconds])

  return (
    <div
      className="min-h-screen w-full bg-[#060608] overflow-y-auto"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 90% 10%, rgba(34,197,94,0.06) 0%, transparent 50%)",
      }}
    >
      <div className="max-w-3xl mx-auto px-6 py-12 flex flex-col gap-12">

        {/* Header — clear hierarchy */}
        <header className="flex flex-col gap-2">
          <p className="font-mono text-[10px] text-zinc-600 tracking-[3px] uppercase">
            Incident Debrief
          </p>
          <h1 className="font-mono text-3xl font-bold text-zinc-100 leading-tight">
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
            <p className="font-sans text-sm text-red-400/80 mt-1">{gameOverReason}</p>
          )}
        </header>

        {/* 1. Performance Card — full-width */}
        {profile && (
          <DebriefSection title="Rendimiento" id="perf-heading">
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
          </DebriefSection>
        )}

        {/* 2. Incident Narrative — what actually happened */}
        {debriefData?.narrative && (
          <DebriefSection title="Qué pasó realmente" id="narrative-heading">
            <IncidentNarrativeCard
              narrative={debriefData.narrative}
              pivotWasTriggered={debriefData.pivotWasTriggered}
              realIncidentContext={scenario?.realIncidentContext}
            />
          </DebriefSection>
        )}

        {/* 2b. Lo Que Aprendiste — visible para todos */}
        {debriefData?.narrative?.keyLearnings && (
          <DebriefSection title="Lo que aprendiste" id="learnings-heading">
            <LearningsSection keyLearnings={debriefData.narrative.keyLearnings} />
          </DebriefSection>
        )}

        {/* 2c. Controles de Prevención — visible para todos */}
        {scenario?.preventionControls && (
          <DebriefSection title="Controles de prevención" id="prevention-heading">
            <PreventionSection controls={scenario.preventionControls} />
          </DebriefSection>
        )}

        {/* 3. Decision Timeline — Pro only */}
        {debriefData && debriefData.actionLog.length > 0 && (
          <DebriefSection title="Timeline de Decisiones" id="timeline-heading">
            {!tierLoading && hasProAccess ? (
              <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-6">
                <DecisionTimeline
                  actionLog={debriefData.actionLog}
                  optimalSequence={debriefData.optimalSequence}
                  totalTimeSeconds={debriefData.totalTimeSeconds}
                />
              </div>
            ) : !tierLoading ? (
              <ProGate featureName="Timeline de Decisiones" />
            ) : null}
          </DebriefSection>
        )}

        {/* 4. Skill Radar — Pro only */}
        {profile && (
          <DebriefSection title="Perfil de Habilidades" id="radar-heading">
            {!tierLoading && hasProAccess ? (
              <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-6">
                <SkillRadar profile={profile} />
              </div>
            ) : !tierLoading ? (
              <ProGate featureName="Skill Radar" />
            ) : null}
          </DebriefSection>
        )}

        {/* 5. Feedback por Acción — Pro only */}
        {debriefData && debriefData.actionLog.length > 0 && (
          <DebriefSection title="Feedback por Acción" id="feedback-heading">
            {!tierLoading && hasProAccess ? (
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
            ) : !tierLoading ? (
              <ProGate featureName="Análisis detallado de decisiones" />
            ) : null}
          </DebriefSection>
        )}

        {/* 6. Counterfactuals — Pro only */}
        {debriefData && debriefData.actionLog.some((e) => e.wasPremature && e.trapArchetype) && (
          <DebriefSection title="Análisis Contrafactual" id="counterfactual-heading">
            {!tierLoading && hasProAccess ? (
              <div className="flex flex-col gap-2">
                <p className="font-sans text-xs text-zinc-600">
                  Decisiones prematuras detectadas. Esto muestra cuánto costaría cada error y por qué ocurrió.
                </p>
                {debriefData.actionLog
                  .filter((e) => e.wasPremature && e.trapArchetype)
                  .map((entry) => (
                    <CounterfactualItem
                      key={entry.actionId}
                      entry={entry}
                      actionLabel={actionLabelMap[entry.actionId] ?? entry.actionId}
                    />
                  ))}
              </div>
            ) : !tierLoading ? (
              <ProGate featureName="Análisis Contrafactual" />
            ) : null}
          </DebriefSection>
        )}

        {/* 6. Skill Certificate */}
        <DebriefSection title="Certificación" id="cert-heading">
          <SkillCertificate
            level={badge.label}
            levelColor={badge.color}
            category={scenario?.category ?? "Security"}
            title={scenario?.title ?? "Challenge"}
            dominantSkill={profile ? getDominantSkill(profile) : "—"}
            score={score}
            maxScore={maxPossibleScore}
          />
        </DebriefSection>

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

          <Link
            href="/simulation/create"
            className={cn(
              "inline-flex items-center gap-2 px-5 py-2.5",
              "font-mono text-sm text-zinc-300",
              "border border-white/10 rounded-sm",
              "bg-white/[0.03]",
              "transition-all duration-200",
              "hover:bg-white/[0.06] hover:border-white/20"
            )}
          >
            Nuevo challenge
          </Link>

          {isTeam && scenario && (
            <Link
              href={`/team/assign?scenarioId=${scenario.id}`}
              className={cn(
                "inline-flex items-center gap-2 px-5 py-2.5",
                "font-mono text-sm text-zinc-300",
                "border border-white/10 rounded-sm",
                "bg-white/[0.03]",
                "transition-all duration-200",
                "hover:bg-white/[0.06] hover:border-white/20"
              )}
            >
              Asignar al equipo
            </Link>
          )}

          <Link
            href="/simulation/dashboard"
            className={cn(
              "inline-flex items-center gap-2 px-5 py-2.5",
              "font-mono text-sm text-zinc-500",
              "border border-white/5 rounded-sm",
              "transition-all duration-200",
              "hover:text-zinc-300 hover:border-white/10"
            )}
          >
            Dashboard
          </Link>
        </footer>
      </div>
    </div>
  )
}
