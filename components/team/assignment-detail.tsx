"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ArrowLeft, Calendar, Shield, Users } from "lucide-react"

import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import type { TeamAssignment, AssignmentResult, AssignmentOutcome, TeamWithMembers } from "@/types/team"
import type { ApiResponse } from "@/types/api"

interface AssignmentDetailData extends TeamAssignment {
  results: AssignmentResult[]
}

interface Props {
  assignmentId: string
}

const DIFFICULTY_STYLES: Record<string, string> = {
  easy: "text-green-400 bg-green-500/10 border-green-500/30",
  medium: "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
  hard: "text-red-400 bg-red-500/10 border-red-500/30",
}

const OUTCOME_LABELS: Record<AssignmentOutcome, string> = {
  success: "Exitoso",
  failed: "Fallido",
  timeout: "Tiempo agotado",
}

const OUTCOME_STYLES: Record<AssignmentOutcome, string> = {
  success: "text-green-400 bg-green-500/10 border border-green-500/30",
  failed: "text-red-400 bg-red-500/10 border border-red-500/20",
  timeout: "text-yellow-400 bg-yellow-500/10 border border-yellow-500/20",
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

function formatDueDate(dueAt: string): string {
  return new Date(dueAt).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-6 space-y-3">
        <Skeleton className="h-5 w-64 bg-white/5" />
        <Skeleton className="h-3 w-40 bg-white/5" />
        <Skeleton className="h-3 w-full bg-white/5" />
      </div>
      <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-6 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-3 w-40 bg-white/5 flex-1" />
            <Skeleton className="h-3 w-16 bg-white/5" />
            <Skeleton className="h-3 w-16 bg-white/5" />
            <Skeleton className="h-5 w-20 bg-white/5 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function AssignmentDetail({ assignmentId }: Props) {
  const [data, setData] = useState<AssignmentDetailData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setIsLoading(true)
      setError(null)

      try {
        const teamRes = await fetch("/api/team")
        const teamJson = (await teamRes.json()) as ApiResponse<TeamWithMembers>

        if (!teamJson.success) {
          setError("No se encontró un equipo asociado a tu cuenta.")
          return
        }

        const teamId = teamJson.data.id
        const assignRes = await fetch(`/api/team/${teamId}/assignments/${assignmentId}`)
        const assignJson = (await assignRes.json()) as ApiResponse<AssignmentDetailData>

        if (!assignJson.success) {
          setError("No se encontró el assignment o no tenés acceso.")
          return
        }

        setData(assignJson.data)
      } catch {
        setError("Error de conexión. Intentá de nuevo.")
      } finally {
        setIsLoading(false)
      }
    }

    void load()
  }, [assignmentId])

  const total = data?.totalTargets ?? 0
  const completed = data?.completedTargets ?? 0
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <div className="min-h-screen bg-[#060608]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Back link */}
        <Link
          href="/team/assignments"
          className="inline-flex items-center gap-2 text-xs font-mono text-white/40 hover:text-white/70 transition-colors duration-200 mb-8"
        >
          <ArrowLeft className="w-3 h-3" />
          Volver a assignments
        </Link>

        {isLoading ? (
          <DetailSkeleton />
        ) : error ? (
          <div className="bg-[#0d0d0f] border border-red-500/20 rounded-lg p-6 text-center">
            <p className="font-sans text-sm text-red-400">{error}</p>
          </div>
        ) : data ? (
          <div className="space-y-6">
            {/* Assignment info card */}
            <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="min-w-0 flex-1">
                  <h1 className="font-mono text-lg font-semibold text-white">
                    {data.title ?? data.scenarioTitle ?? "Sin título"}
                  </h1>
                  {data.description && (
                    <p className="font-sans text-sm text-white/50 mt-1">{data.description}</p>
                  )}
                </div>
              </div>

              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-3 mb-5">
                {data.scenarioCategory && (
                  <span className="text-xs font-mono text-white/40 bg-white/5 border border-white/8 px-2 py-0.5 rounded">
                    {data.scenarioCategory}
                  </span>
                )}
                {data.scenarioDifficulty && (
                  <span
                    className={cn(
                      "text-xs font-mono px-2 py-0.5 rounded border",
                      DIFFICULTY_STYLES[data.scenarioDifficulty] ?? "text-white/40 bg-white/5 border-white/10"
                    )}
                  >
                    <Shield className="w-3 h-3 inline mr-1" />
                    {data.scenarioDifficulty}
                  </span>
                )}
                {data.dueAt && (
                  <span className="flex items-center gap-1 text-xs font-sans text-white/40">
                    <Calendar className="w-3 h-3" />
                    Vence {formatDueDate(data.dueAt)}
                  </span>
                )}
              </div>

              {/* Progress */}
              {total > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-sans text-white/40">
                    <div className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>Completado por {completed} de {total} miembros</span>
                    </div>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Results table */}
            <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-6">
              <h2 className="font-mono text-sm font-medium text-white mb-4">
                Resultados por miembro
              </h2>

              {data.results.length === 0 ? (
                <p className="font-sans text-sm text-white/40 text-center py-8">
                  Ningún miembro ha completado este challenge todavía.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-sans">
                    <thead>
                      <tr className="border-b border-white/5">
                        <th className="text-left font-mono text-white/40 font-medium pb-3 pr-4">
                          Miembro
                        </th>
                        <th className="text-right font-mono text-white/40 font-medium pb-3 px-4">
                          Score
                        </th>
                        <th className="text-right font-mono text-white/40 font-medium pb-3 px-4">
                          Tiempo
                        </th>
                        <th className="text-right font-mono text-white/40 font-medium pb-3 pl-4">
                          Resultado
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {data.results.map((result) => {
                        const scorePct =
                          result.maxScore > 0
                            ? Math.round((result.score / result.maxScore) * 100)
                            : 0

                        return (
                          <tr key={result.id} className="group">
                            <td className="py-3 pr-4">
                              <span className="text-white/70 group-hover:text-white transition-colors duration-200">
                                {result.userDisplayName ?? result.userEmail ?? result.userId}
                              </span>
                              {result.userEmail && result.userDisplayName && (
                                <span className="block text-white/30 text-xs mt-0.5">
                                  {result.userEmail}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className="font-mono text-white/70">
                                {scorePct}%
                              </span>
                              <span className="block text-white/30 text-xs">
                                {result.score}/{result.maxScore}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-white/50">
                              {formatTime(result.timeSec)}
                            </td>
                            <td className="py-3 pl-4 text-right">
                              <span
                                className={cn(
                                  "inline-block text-xs font-mono px-2 py-0.5 rounded",
                                  OUTCOME_STYLES[result.outcome]
                                )}
                              >
                                {OUTCOME_LABELS[result.outcome]}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
