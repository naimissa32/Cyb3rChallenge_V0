"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Calendar, ChevronRight, Play } from "lucide-react"

import type { TeamAssignment } from "@/types/team"
import type { ApiResponse } from "@/types/api"

const MAX_VISIBLE = 3

function formatDueDate(dueAt: string): string {
  const date = new Date(dueAt)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return "Vencido"
  if (diffDays === 0) return "Vence hoy"
  if (diffDays === 1) return "Vence mañana"
  return `${diffDays}d restantes`
}

export function PendingAssignments() {
  const [assignments, setAssignments] = useState<TeamAssignment[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/assignments")
        const json = (await res.json()) as ApiResponse<TeamAssignment[]>

        if (json.success) {
          setAssignments(json.data)
        }
      } catch {
        // Silently fail — this is a non-critical widget
      } finally {
        setIsLoading(false)
      }
    }

    void load()
  }, [])

  if (isLoading || assignments.length === 0) {
    return null
  }

  const visible = assignments.slice(0, MAX_VISIBLE)
  const hasMore = assignments.length > MAX_VISIBLE

  return (
    <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-mono text-xs font-medium text-white/40 uppercase tracking-wider">
          Challenges asignados
        </h3>
        <Link
          href="/team/assignments"
          className="text-xs font-mono text-white/30 hover:text-green-400 transition-colors duration-200"
        >
          Ver todos
        </Link>
      </div>

      {/* Assignment list */}
      <ul className="space-y-2">
        {visible.map((assignment) => (
          <li key={assignment.id}>
            <div className="flex items-center gap-3 group py-1.5">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs text-white/70 truncate group-hover:text-white transition-colors duration-200">
                  {assignment.title ?? assignment.scenarioTitle ?? "Challenge sin título"}
                </p>
                {assignment.dueAt && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <Calendar className="w-2.5 h-2.5 text-white/20" />
                    <span className="font-sans text-xs text-white/30">
                      {formatDueDate(assignment.dueAt)}
                    </span>
                  </div>
                )}
              </div>

              <Link
                href={`/simulation/${assignment.scenarioId}/brief`}
                className="shrink-0 flex items-center gap-1 text-xs font-mono text-green-400/70 hover:text-green-400 transition-colors duration-200"
                aria-label={`Jugar ${assignment.title ?? assignment.scenarioTitle ?? "challenge"}`}
              >
                <Play className="w-3 h-3" />
                Jugar
              </Link>
            </div>
          </li>
        ))}
      </ul>

      {/* More link */}
      {hasMore && (
        <Link
          href="/team/assignments"
          className="flex items-center gap-1 mt-3 pt-3 border-t border-white/5 text-xs font-sans text-white/30 hover:text-white/60 transition-colors duration-200"
        >
          <ChevronRight className="w-3 h-3" />
          {assignments.length - MAX_VISIBLE} más pendientes
        </Link>
      )}
    </div>
  )
}
