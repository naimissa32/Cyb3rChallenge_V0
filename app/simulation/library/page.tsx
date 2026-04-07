"use client"

import { useEffect, useState, useCallback, useMemo } from "react"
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

// ─── Featured Scenario Card ─────────────────────────────────────────────────

function FeaturedCard({ scenario, onPlay }: { scenario: ScenarioSummary; onPlay: () => void }): React.ReactElement {
  const diff = DIFFICULTY_CONFIG[scenario.difficulty]
  return (
    <button
      type="button"
      onClick={onPlay}
      className={cn(
        "w-full text-left rounded-lg p-6",
        "bg-gradient-to-br from-green-500/5 via-[#0d0d0f] to-[#0a0a0c]",
        "border border-green-500/20",
        "hover:border-green-500/40 hover:shadow-[0_0_32px_rgba(34,197,94,0.06)]",
        "transition-all duration-300 group"
      )}
    >
      <div className="flex items-center gap-2 mb-3">
        <span className="font-mono text-[9px] text-green-500/60 tracking-[2px] uppercase">Challenge destacado</span>
        <span className={cn("font-mono text-[9px] px-1.5 py-0.5 rounded border", diff.color, diff.bg, diff.border)}>
          {diff.label}
        </span>
      </div>

      <h2 className="font-mono text-lg text-zinc-100 font-bold group-hover:text-white transition-colors mb-1">
        {scenario.title}
      </h2>
      <p className="font-sans text-sm text-zinc-500 line-clamp-2 leading-relaxed mb-4">
        {scenario.subtitle}
      </p>

      <div className="flex items-center gap-4">
        <span className="font-mono text-[10px] text-zinc-600">{scenario.category}</span>
        {scenario.role && <span className="font-mono text-[10px] text-zinc-600">{scenario.role}</span>}
        {scenario.playCount > 0 && (
          <span className="font-mono text-[10px] text-zinc-600">
            {scenario.playCount} {scenario.playCount === 1 ? "sesión" : "sesiones"}
          </span>
        )}
        <span className="font-mono text-[10px] text-green-500/70 ml-auto group-hover:text-green-400 transition-colors">
          Jugar &rarr;
        </span>
      </div>
    </button>
  )
}

// ─── Scenario Card ──────────────────────────────────────────────────────────

function ScenarioCard({ scenario, onPlay }: { scenario: ScenarioSummary; onPlay: () => void }): React.ReactElement {
  const diff = DIFFICULTY_CONFIG[scenario.difficulty]
  return (
    <button
      type="button"
      onClick={onPlay}
      className="text-left bg-[#0d0d0f] border border-white/5 rounded-lg p-5 flex flex-col gap-3 hover:border-green-500/20 hover:bg-[#0e0e12] transition-all duration-200 group"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-mono text-sm text-zinc-200 font-medium leading-snug group-hover:text-zinc-100 line-clamp-2">
          {scenario.title}
        </h3>
        <span className={cn("font-mono text-[9px] px-1.5 py-0.5 rounded border flex-shrink-0", diff.color, diff.bg, diff.border)}>
          {diff.label}
        </span>
      </div>

      <p className="font-sans text-[11px] text-zinc-500 line-clamp-2 leading-relaxed">
        {scenario.subtitle}
      </p>

      <div className="flex items-center gap-3 mt-auto flex-wrap">
        <span className="font-mono text-[10px] text-zinc-600">{scenario.category}</span>
        {scenario.role && (
          <span className="font-mono text-[10px] text-zinc-600">{scenario.role}</span>
        )}
        {scenario.playCount > 0 && (
          <span className="font-mono text-[10px] text-zinc-600">
            {scenario.playCount} {scenario.playCount === 1 ? "sesión" : "sesiones"}
          </span>
        )}
        {scenario.avgScore !== null && (
          <span className="font-mono text-[10px] text-zinc-500">
            ~{Math.round(scenario.avgScore)} pts
          </span>
        )}
      </div>
    </button>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ScenarioLibraryPage(): React.ReactElement {
  const router = useRouter()
  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("all")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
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

  // Extract unique categories from loaded scenarios
  const categories = useMemo(() => {
    const cats = new Set(scenarios.map((s) => s.category))
    return Array.from(cats).sort()
  }, [scenarios])

  // Filter by category client-side (difficulty is server-side)
  const filteredScenarios = useMemo(() => {
    if (categoryFilter === "all") return scenarios
    return scenarios.filter((s) => s.category === categoryFilter)
  }, [scenarios, categoryFilter])

  // Pick featured scenario: most played curated, or most played overall
  const featured = useMemo(() => {
    if (filteredScenarios.length === 0) return null
    const curated = filteredScenarios.filter((s) => s.status === "curated")
    const pool = curated.length > 0 ? curated : filteredScenarios
    return pool.reduce((best, s) => (s.playCount > best.playCount ? s : best), pool[0]!)
  }, [filteredScenarios])

  const remainingScenarios = useMemo(() => {
    if (!featured) return filteredScenarios
    return filteredScenarios.filter((s) => s.id !== featured.id)
  }, [filteredScenarios, featured])

  function handlePlay(slug: string): void {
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
            Escenarios de ciberseguridad generados por IA. Elegí uno para practicar Incident Response.
          </p>
        </header>

        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          {/* Difficulty filter */}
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

          {/* Category filter */}
          {categories.length > 1 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[9px] text-zinc-600">|</span>
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className={cn(
                  "font-mono text-[10px] px-2 py-1 rounded-sm transition-colors",
                  categoryFilter === "all" ? "text-green-400" : "text-zinc-600 hover:text-zinc-400"
                )}
              >
                Todas
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    "font-mono text-[10px] px-2 py-1 rounded-sm transition-colors",
                    categoryFilter === cat ? "text-green-400" : "text-zinc-600 hover:text-zinc-400"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="py-20 text-center">
            <span className="font-mono text-sm text-zinc-500 animate-pulse">Cargando escenarios...</span>
          </div>
        ) : filteredScenarios.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center gap-4">
            <p className="font-mono text-sm text-zinc-500">
              {scenarios.length === 0 ? "No hay escenarios disponibles." : "No hay escenarios con estos filtros."}
            </p>
            <a
              href="/simulation/create"
              className="font-mono text-sm text-green-400 border border-green-500/30 rounded-sm px-5 py-2 hover:bg-green-500/10 transition-colors"
            >
              Crear challenge
            </a>
          </div>
        ) : (
          <>
            {/* Featured */}
            {featured && (
              <FeaturedCard scenario={featured} onPlay={() => handlePlay(featured.slug)} />
            )}

            {/* Grid */}
            {remainingScenarios.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {remainingScenarios.map((s) => (
                  <ScenarioCard key={s.id} scenario={s} onPlay={() => handlePlay(s.slug)} />
                ))}
              </div>
            )}
          </>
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

        {/* Quick links */}
        <footer className="flex items-center gap-4 pt-4 border-t border-white/5">
          <a
            href="/simulation/create"
            className="font-mono text-[11px] text-green-500/70 hover:text-green-400 transition-colors"
          >
            + Crear challenge
          </a>
          <a
            href="/simulation/tutorial"
            className="font-mono text-[11px] text-zinc-600 hover:text-zinc-400 transition-colors"
          >
            Tutorial
          </a>
          <a
            href="/simulation/profile"
            className="font-mono text-[11px] text-zinc-600 hover:text-zinc-400 transition-colors"
          >
            Mi perfil
          </a>
        </footer>
      </div>
    </div>
  )
}
