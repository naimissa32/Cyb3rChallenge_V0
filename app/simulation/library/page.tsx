"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"

import { cn } from "@/lib/utils"
import type { ScenarioSummary } from "@/types/simulation-api"

// ─── Constants ───────────────────────────────────────────────────────────────

const DIFFICULTY_CONFIG = {
  easy: { label: "Fácil", color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20" },
  medium: { label: "Medio", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  hard: { label: "Difícil", color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" },
} as const

type DifficultyFilter = "all" | "easy" | "medium" | "hard"

// ─── Component ───────────────────────────────────────────────────────────────

export default function ScenarioLibraryPage(): React.ReactElement {
  const router = useRouter()
  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("all")
  const [nextCursor, setNextCursor] = useState<string | undefined>()

  const fetchScenarios = useCallback(async (cursor?: string): Promise<void> => {
    try {
      const params = new URLSearchParams({ limit: "20" })
      if (difficultyFilter !== "all") params.set("difficulty", difficultyFilter)
      if (cursor) params.set("cursor", cursor)

      const res = await fetch(`/api/simulation/scenarios?${params}`)
      if (!res.ok) return

      const data = await res.json()
      if (data.data) {
        setScenarios((prev) => cursor ? [...prev, ...data.data.scenarios] : data.data.scenarios)
        setNextCursor(data.data.nextCursor)
      }
    } finally {
      setLoading(false)
    }
  }, [difficultyFilter])

  useEffect(() => {
    setLoading(true)
    setScenarios([])
    fetchScenarios()
  }, [fetchScenarios])

  function handlePlay(slug: string): void {
    // Navigate to the scenario brief page
    router.push(`/simulation/${slug}/brief`)
  }

  return (
    <div
      className="min-h-screen w-full bg-[#060608] overflow-y-auto"
      style={{
        backgroundImage: "radial-gradient(ellipse at 50% 0%, rgba(34,197,94,0.03) 0%, transparent 50%)",
      }}
    >
      <div className="max-w-4xl mx-auto px-6 py-12 flex flex-col gap-8">

        {/* Header */}
        <header className="flex flex-col gap-2">
          <p className="font-mono text-[10px] text-zinc-600 tracking-[3px] uppercase">
            Scenario Library
          </p>
          <h1 className="font-mono text-3xl font-bold text-zinc-100">
            Challenges disponibles
          </h1>
          <p className="font-sans text-sm text-zinc-500 mt-1">
            Escenarios generados por la comunidad. Elegí uno para practicar.
          </p>
        </header>

        {/* Filters */}
        <div className="flex items-center gap-2">
          {(["all", "easy", "medium", "hard"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDifficultyFilter(d)}
              className={cn(
                "font-mono text-[10px] px-3 py-1.5 rounded-sm border transition-colors",
                difficultyFilter === d
                  ? "border-green-500/40 bg-green-500/10 text-green-400"
                  : "border-white/5 text-zinc-500 hover:text-zinc-300 hover:border-white/10"
              )}
            >
              {d === "all" ? "Todos" : DIFFICULTY_CONFIG[d].label}
            </button>
          ))}
        </div>

        {/* Scenarios grid */}
        {loading ? (
          <div className="py-20 text-center">
            <span className="font-mono text-sm text-zinc-500 animate-pulse">Cargando escenarios...</span>
          </div>
        ) : scenarios.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center gap-4">
            <p className="font-mono text-sm text-zinc-500">No hay escenarios disponibles.</p>
            <a
              href="/simulation/create"
              className="font-mono text-sm text-green-400 border border-green-500/30 rounded-sm px-5 py-2 hover:bg-green-500/10 transition-colors"
            >
              Crear el primero
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {scenarios.map((s) => {
              const diff = DIFFICULTY_CONFIG[s.difficulty]
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handlePlay(s.slug)}
                  className="text-left bg-[#0d0d0f] border border-white/5 rounded-lg p-5 flex flex-col gap-3 hover:border-green-500/20 hover:bg-[#0e0e12] transition-all duration-200 group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-mono text-sm text-zinc-200 font-medium leading-snug group-hover:text-zinc-100 line-clamp-2">
                      {s.title}
                    </h3>
                    <span className={cn(
                      "font-mono text-[9px] px-1.5 py-0.5 rounded border flex-shrink-0",
                      diff.color, diff.bg, diff.border
                    )}>
                      {diff.label}
                    </span>
                  </div>

                  <p className="font-sans text-[11px] text-zinc-500 line-clamp-2 leading-relaxed">
                    {s.subtitle}
                  </p>

                  <div className="flex items-center gap-3 mt-auto">
                    <span className="font-mono text-[10px] text-zinc-600">
                      {s.category}
                    </span>
                    {s.playCount > 0 && (
                      <span className="font-mono text-[10px] text-zinc-600">
                        {s.playCount} {s.playCount === 1 ? "sesión" : "sesiones"}
                      </span>
                    )}
                    {s.avgScore !== null && (
                      <span className="font-mono text-[10px] text-zinc-500">
                        ~{Math.round(s.avgScore)} pts
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Load more */}
        {nextCursor && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => fetchScenarios(nextCursor)}
              className="font-mono text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Cargar más
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
