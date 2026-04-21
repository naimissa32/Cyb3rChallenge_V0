"use client"

// 1. React/Next.js
import { useState, useEffect } from "react"

// 2. Third-party
import { toast } from "sonner"

// 3. Internal
import { cn } from "@/lib/utils"
import type { TeamAnalytics } from "@/types/team"
import type { ApiResponse } from "@/types/api"

// ─── Types ────────────────────────────────────────────────────────────────────

interface TeamBasic {
  id: string
  name: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

function truncateId(id: string): string {
  return id.slice(0, 8).toUpperCase()
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonBlock({ className }: { className?: string }): React.ReactElement {
  return <div className={cn("animate-pulse rounded bg-white/5", className)} />
}

function AnalyticsSkeleton(): React.ReactElement {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <SkeletonBlock key={i} className="h-24" />
        ))}
      </div>
      <SkeletonBlock className="h-48" />
      <SkeletonBlock className="h-56" />
      <SkeletonBlock className="h-48" />
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: string
  sub?: string
}

function StatCard({ label, value, sub }: StatCardProps): React.ReactElement {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-white/5 bg-[#0d0d0f] p-6">
      <span className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">{label}</span>
      <span className="font-mono text-2xl text-white leading-none">{value}</span>
      {sub && <span className="font-sans text-xs text-zinc-500">{sub}</span>}
    </div>
  )
}

// ─── Skill Bar ────────────────────────────────────────────────────────────────

function SkillBar({ label, value }: { label: string; value: number }): React.ReactElement {
  return (
    <div className="flex items-center gap-4">
      <span className="font-mono text-xs text-zinc-500 w-40 flex-shrink-0">{label}</span>
      <div className="flex-1 h-1 bg-white/5 rounded-full overflow-hidden">
        <div className="h-full bg-green-500/60 rounded-full" style={{ width: `${value}%` }} />
      </div>
      <span className="font-mono text-xs text-zinc-400 w-10 text-right">{value}%</span>
    </div>
  )
}

// ─── Main View ────────────────────────────────────────────────────────────────

export function TeamAnalyticsView(): React.ReactElement {
  const [analytics, setAnalytics] = useState<TeamAnalytics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    async function load(): Promise<void> {
      try {
        // Step 1: get teamId from /api/team
        const teamRes = await fetch("/api/team")
        if (!teamRes.ok) {
          setHasError(true)
          return
        }
        const teamJson = (await teamRes.json()) as ApiResponse<TeamBasic>
        if (!teamJson.success) {
          setHasError(true)
          return
        }
        const teamId = teamJson.data.id

        // Step 2: fetch analytics
        const analyticsRes = await fetch(`/api/team/${teamId}/analytics`)
        if (!analyticsRes.ok) {
          setHasError(true)
          return
        }
        const analyticsJson = (await analyticsRes.json()) as ApiResponse<TeamAnalytics>
        if (!analyticsJson.success) {
          setHasError(true)
          return
        }
        setAnalytics(analyticsJson.data)
      } catch {
        toast.error("No se pudo cargar el analytics del equipo")
        setHasError(true)
      } finally {
        setIsLoading(false)
      }
    }

    void load()
  }, [])

  const skillLabels: Record<keyof TeamAnalytics["avgSkills"], string> = {
    speed: "Velocidad",
    methodology: "Metodología",
    riskAssessment: "Evaluación de Riesgo",
    technicalDepth: "Profundidad Técnica",
    communication: "Comunicación",
  }

  return (
    <div className="min-h-screen bg-[#060608]">
      <main className="mx-auto max-w-5xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8 flex flex-col gap-1">
          <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">Equipo</p>
          <h1 className="font-mono text-2xl text-white leading-tight">Analytics</h1>
          <p className="font-sans text-sm text-zinc-500">
            Métricas de rendimiento y actividad del equipo.
          </p>
        </div>

        {isLoading ? (
          <AnalyticsSkeleton />
        ) : hasError ? (
          <div className="rounded-lg border border-white/5 bg-[#0d0d0f] px-4 py-12 text-center">
            <p className="font-mono text-sm text-zinc-500">No se pudo cargar el analytics.</p>
            <p className="mt-1 font-sans text-xs text-zinc-700">
              Verificá que pertenecés a un equipo y volvé a intentarlo.
            </p>
          </div>
        ) : analytics === null || (analytics.totalAssignments === 0 && analytics.recentActivity.length === 0) ? (
          <div className="rounded-lg border border-white/5 bg-[#0d0d0f] px-4 py-12 text-center">
            <p className="font-mono text-sm text-zinc-500">
              No hay datos de analytics aún.
            </p>
            <p className="mt-1 font-sans text-xs text-zinc-700">
              Los datos aparecen cuando los miembros completan challenges asignados.
            </p>
          </div>
        ) : (
          <div className="space-y-6">

            {/* ── Stats row ── */}
            <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard
                label="Miembros"
                value={String(analytics.totalMembers)}
                sub="en el equipo"
              />
              <StatCard
                label="Assignments"
                value={String(analytics.totalAssignments)}
                sub="total asignados"
              />
              <StatCard
                label="Completion"
                value={`${Math.round(analytics.completionRate)}%`}
                sub="tasa de completitud"
              />
              <StatCard
                label="Avg Score"
                value={`${Math.round(analytics.avgScore)}%`}
                sub="puntaje promedio"
              />
            </section>

            {/* ── Skill Averages ── */}
            <section className="rounded-lg border border-white/5 bg-[#0d0d0f] p-6">
              <p className="mb-5 font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
                Habilidades del equipo
              </p>
              <div className="flex flex-col gap-4">
                {(Object.keys(skillLabels) as Array<keyof TeamAnalytics["avgSkills"]>).map((key) => (
                  <SkillBar
                    key={key}
                    label={skillLabels[key]}
                    value={Math.round(analytics.avgSkills[key])}
                  />
                ))}
              </div>
            </section>

            {/* ── Top Performers ── */}
            {analytics.topScorers.length > 0 && (
              <section className="rounded-lg border border-white/5 bg-[#0d0d0f] p-6">
                <p className="mb-4 font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
                  Top Performers
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/5">
                        <th className="pb-3 text-left font-mono text-[10px] tracking-[2px] uppercase text-zinc-700">
                          Usuario
                        </th>
                        <th className="pb-3 text-right font-mono text-[10px] tracking-[2px] uppercase text-zinc-700">
                          Completions
                        </th>
                        <th className="pb-3 text-right font-mono text-[10px] tracking-[2px] uppercase text-zinc-700">
                          Avg Score
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {analytics.topScorers
                        .slice(0, 5)
                        .sort((a, b) => b.avgScore - a.avgScore)
                        .map((scorer, index) => (
                          <tr key={scorer.userId} className="group">
                            <td className="py-3">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] text-zinc-700 w-4 flex-shrink-0">
                                  {index + 1}
                                </span>
                                <span className="font-mono text-xs text-zinc-300">
                                  {scorer.email ?? truncateId(scorer.userId)}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 text-right font-mono text-xs text-zinc-400">
                              {scorer.completions}
                            </td>
                            <td className="py-3 text-right">
                              <span
                                className={cn(
                                  "font-mono text-xs",
                                  scorer.avgScore >= 70
                                    ? "text-green-400"
                                    : scorer.avgScore >= 40
                                    ? "text-amber-400"
                                    : "text-red-400"
                                )}
                              >
                                {Math.round(scorer.avgScore)}%
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ── Actividad Reciente ── */}
            {analytics.recentActivity.length > 0 && (
              <section className="rounded-lg border border-white/5 bg-[#0d0d0f] p-6">
                <p className="mb-4 font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
                  Actividad reciente
                </p>
                <ul className="flex flex-col gap-2">
                  {analytics.recentActivity.slice(0, 10).map((activity, index) => (
                    <li
                      key={index}
                      className="flex items-center gap-3 rounded border border-white/5 bg-white/[0.02] px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1 flex items-center gap-3">
                        <span className="font-mono text-[11px] text-zinc-600 flex-shrink-0">
                          {truncateId(activity.userId)}
                        </span>
                        <span className="font-mono text-[10px] text-zinc-700 hidden sm:inline">
                          asignación {truncateId(activity.assignmentId)}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "font-mono text-xs flex-shrink-0",
                          activity.score >= 70
                            ? "text-green-400"
                            : activity.score >= 40
                            ? "text-amber-400"
                            : "text-red-400"
                        )}
                      >
                        {activity.score} pts
                      </span>
                      <span className="font-mono text-[11px] text-zinc-700 flex-shrink-0 hidden sm:inline">
                        {formatDate(activity.completedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

          </div>
        )}
      </main>
    </div>
  )
}
