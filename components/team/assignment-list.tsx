"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Calendar, ChevronRight, Plus, Users } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { TeamAssignment, AssignmentStatus, TeamWithMembers } from "@/types/team"
import type { ApiResponse } from "@/types/api"

type FilterTab = "all" | AssignmentStatus

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "active", label: "Activos" },
  { key: "completed", label: "Completados" },
  { key: "expired", label: "Vencidos" },
]

const STATUS_LABELS: Record<AssignmentStatus, string> = {
  active: "ACTIVO",
  completed: "COMPLETADO",
  expired: "VENCIDO",
}

const STATUS_STYLES: Record<AssignmentStatus, string> = {
  active: "text-green-400 bg-green-500/10 border border-green-500/30",
  completed: "text-white/60 bg-white/5 border border-white/10",
  expired: "text-red-400 bg-red-500/10 border border-red-500/20",
}

function formatDueDate(dueAt: string): string {
  const date = new Date(dueAt)
  return date.toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" })
}

function AssignmentCardSkeleton() {
  return (
    <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2 flex-1">
          <Skeleton className="h-4 w-48 bg-white/5" />
          <Skeleton className="h-3 w-24 bg-white/5" />
        </div>
        <Skeleton className="h-5 w-20 bg-white/5 rounded-full" />
      </div>
      <Skeleton className="h-2 w-full bg-white/5 rounded-full" />
      <div className="flex items-center justify-between">
        <Skeleton className="h-3 w-32 bg-white/5" />
        <Skeleton className="h-3 w-16 bg-white/5" />
      </div>
    </div>
  )
}

interface AssignmentCardProps {
  assignment: TeamAssignment
}

function AssignmentCard({ assignment }: AssignmentCardProps) {
  const total = assignment.totalTargets ?? 0
  const completed = assignment.completedTargets ?? 0
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <Link
      href={`/team/assignments/${assignment.id}`}
      className="block bg-[#0d0d0f] border border-white/5 rounded-lg p-6 hover:border-green-500/30 transition-colors duration-200 group"
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-mono text-sm font-medium text-white truncate group-hover:text-green-400 transition-colors duration-200">
            {assignment.title ?? assignment.scenarioTitle ?? "Sin título"}
          </h3>
          {assignment.scenarioCategory && (
            <span className="inline-block mt-1 text-xs font-mono text-white/40 bg-white/5 border border-white/8 px-2 py-0.5 rounded">
              {assignment.scenarioCategory}
            </span>
          )}
        </div>
        <span
          className={cn(
            "shrink-0 text-xs font-mono font-medium px-2 py-0.5 rounded",
            STATUS_STYLES[assignment.status]
          )}
        >
          {STATUS_LABELS[assignment.status]}
        </span>
      </div>

      {total > 0 && (
        <div className="mb-4 space-y-1.5">
          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center gap-1 text-xs font-sans text-white/40">
            <Users className="w-3 h-3" />
            <span>
              {completed}/{total} completaron
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        {assignment.dueAt ? (
          <div className="flex items-center gap-1 text-xs font-sans text-white/40">
            <Calendar className="w-3 h-3" />
            <span>Vence {formatDueDate(assignment.dueAt)}</span>
          </div>
        ) : (
          <span className="text-xs font-sans text-white/20">Sin fecha límite</span>
        )}
        <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-green-400 transition-colors duration-200" />
      </div>
    </Link>
  )
}

export function TeamAssignmentsView() {
  const [assignments, setAssignments] = useState<TeamAssignment[]>([])
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all")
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
        const params = activeFilter !== "all" ? `?status=${activeFilter}` : ""
        const assignRes = await fetch(`/api/team/${teamId}/assignments${params}`)
        const assignJson = (await assignRes.json()) as ApiResponse<TeamAssignment[]>

        if (!assignJson.success) {
          setError("No se pudieron cargar los assignments.")
          return
        }

        setAssignments(assignJson.data)
      } catch {
        setError("Error de conexión. Intentá de nuevo.")
      } finally {
        setIsLoading(false)
      }
    }

    void load()
  }, [activeFilter])

  const filtered =
    activeFilter === "all"
      ? assignments
      : assignments.filter((a) => a.status === activeFilter)

  return (
    <div className="min-h-screen bg-[#060608]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-mono text-xl font-semibold text-white">Assignments del equipo</h1>
            <p className="font-sans text-sm text-white/40 mt-1">
              Challenges asignados a los miembros de tu equipo
            </p>
          </div>
          <Button
            asChild
            className="bg-green-500 hover:bg-green-400 text-black font-mono text-sm font-semibold transition-colors duration-200"
          >
            <Link href="/team/assign">
              <Plus className="w-4 h-4 mr-2" />
              Asignar challenge
            </Link>
          </Button>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 mb-6 border-b border-white/5 pb-0">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={cn(
                "px-4 py-2 font-mono text-xs font-medium transition-colors duration-200 border-b-2 -mb-px",
                activeFilter === tab.key
                  ? "text-green-400 border-green-500"
                  : "text-white/40 border-transparent hover:text-white/70"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <AssignmentCardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="bg-[#0d0d0f] border border-red-500/20 rounded-lg p-6 text-center">
            <p className="font-sans text-sm text-red-400">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#0d0d0f] border border-white/5 rounded-lg p-12 text-center">
            <p className="font-sans text-sm text-white/40">
              No hay challenges asignados aún. Asigná un challenge desde la biblioteca.
            </p>
            <Button
              asChild
              variant="outline"
              className="mt-4 font-mono text-xs border-white/10 text-white/60 hover:border-green-500/30 hover:text-green-400"
            >
              <Link href="/team/assign">Asignar challenge</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((assignment) => (
              <AssignmentCard key={assignment.id} assignment={assignment} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
