"use client"

import { useEffect, useState, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { ExternalLink } from "lucide-react"

import { cn } from "@/lib/utils"
import { Navbar } from "@/components/navbar"
import { CATALOG_CATEGORIES, CATEGORY_MAP } from "@/lib/catalog/categories"
import type { CatalogChallenge, CatalogCategory } from "@/types/catalog"

// ─── Constants ───────────────────────────────────────────────────────────────

const DIFFICULTY_CONFIG = {
  easy: { label: "Fácil", color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20" },
  medium: { label: "Medio", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  hard: { label: "Difícil", color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" },
} as const

type DifficultyFilter = "all" | "easy" | "medium" | "hard"

// ─── Inspired-By Badge ──────────────────────────────────────────────────────

function InspiredBadge({ challenge }: { challenge: CatalogChallenge }): React.ReactElement | null {
  const { inspiredBy } = challenge
  if (!inspiredBy.source && !inspiredBy.cve) return null

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {inspiredBy.cve && (
        <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">
          {inspiredBy.cve}
        </span>
      )}
      {inspiredBy.source && inspiredBy.sourceUrl ? (
        <a
          href={inspiredBy.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 font-mono text-[9px] text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          {inspiredBy.source}
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      ) : inspiredBy.source ? (
        <span className="font-mono text-[9px] text-zinc-500">{inspiredBy.source}</span>
      ) : null}
    </div>
  )
}

// ─── Featured Scenario Card ─────────────────────────────────────────────────

function FeaturedCard({ challenge, onPlay }: { challenge: CatalogChallenge; onPlay: () => void }): React.ReactElement {
  const diff = DIFFICULTY_CONFIG[challenge.difficulty]
  const catMeta = CATEGORY_MAP[challenge.category]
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
        {catMeta && (
          <span className={cn("font-mono text-[9px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10", catMeta.color)}>
            {catMeta.label}
          </span>
        )}
      </div>

      <h2 className="font-mono text-lg text-zinc-100 font-bold group-hover:text-white transition-colors mb-1">
        {challenge.title}
      </h2>
      <p className="font-sans text-sm text-zinc-500 line-clamp-2 leading-relaxed mb-3">
        {challenge.subtitle}
      </p>

      <InspiredBadge challenge={challenge} />

      <div className="flex items-center gap-4 mt-3">
        <span className="font-mono text-[10px] text-zinc-600">~{challenge.estimatedMinutes} min</span>
        {challenge.playCount > 0 && (
          <span className="font-mono text-[10px] text-zinc-600">
            {challenge.playCount} {challenge.playCount === 1 ? "sesión" : "sesiones"}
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

function ScenarioCard({ challenge, onPlay }: { challenge: CatalogChallenge; onPlay: () => void }): React.ReactElement {
  const diff = DIFFICULTY_CONFIG[challenge.difficulty]
  const catMeta = CATEGORY_MAP[challenge.category]
  return (
    <button
      type="button"
      onClick={onPlay}
      className="text-left bg-[#0d0d0f] border border-white/5 rounded-lg p-5 flex flex-col gap-3 hover:border-green-500/20 hover:bg-[#0e0e12] transition-all duration-200 group"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-mono text-sm text-zinc-200 font-medium leading-snug group-hover:text-zinc-100 line-clamp-2">
          {challenge.title}
        </h3>
        <span className={cn("font-mono text-[9px] px-1.5 py-0.5 rounded border flex-shrink-0", diff.color, diff.bg, diff.border)}>
          {diff.label}
        </span>
      </div>

      <p className="font-sans text-[11px] text-zinc-500 line-clamp-2 leading-relaxed">
        {challenge.subtitle}
      </p>

      <InspiredBadge challenge={challenge} />

      <div className="flex items-center gap-3 mt-auto flex-wrap">
        {catMeta && (
          <span className={cn("font-mono text-[10px]", catMeta.color)}>{catMeta.label}</span>
        )}
        <span className="font-mono text-[10px] text-zinc-600">~{challenge.estimatedMinutes} min</span>
        {challenge.playCount > 0 && (
          <span className="font-mono text-[10px] text-zinc-600">
            {challenge.playCount} {challenge.playCount === 1 ? "sesión" : "sesiones"}
          </span>
        )}
        {challenge.avgScore !== null && (
          <span className="font-mono text-[10px] text-zinc-500">
            ~{Math.round(challenge.avgScore)} pts
          </span>
        )}
      </div>
    </button>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ScenarioLibraryPage(): React.ReactElement {
  const router = useRouter()
  const [challenges, setChallenges] = useState<CatalogChallenge[]>([])
  const [loading, setLoading] = useState(true)
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("all")
  const [categoryFilter, setCategoryFilter] = useState<CatalogCategory | "all">("all")
  const [nextCursor, setNextCursor] = useState<string | undefined>()

  const fetchChallenges = useCallback(async (cursor?: string): Promise<void> => {
    try {
      const params = new URLSearchParams({ limit: "20" })
      if (difficultyFilter !== "all") params.set("difficulty", difficultyFilter)
      if (categoryFilter !== "all") params.set("category", categoryFilter)
      if (cursor) params.set("cursor", cursor)

      const res = await fetch(`/api/catalog?${params}`)
      if (!res.ok) return

      const data = await res.json()
      if (data.data) {
        setChallenges((prev) => cursor ? [...prev, ...data.data.challenges] : data.data.challenges)
        setNextCursor(data.data.nextCursor)
      }
    } finally {
      setLoading(false)
    }
  }, [difficultyFilter, categoryFilter])

  useEffect(() => {
    setLoading(true)
    setChallenges([])
    fetchChallenges()
  }, [fetchChallenges])

  // Pick featured: most played, or first
  const featured = useMemo(() => {
    if (challenges.length === 0) return null
    return challenges.reduce((best, c) => (c.playCount > best.playCount ? c : best), challenges[0]!)
  }, [challenges])

  const remainingChallenges = useMemo(() => {
    if (!featured) return challenges
    return challenges.filter((c) => c.id !== featured.id)
  }, [challenges, featured])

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
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 pt-24 pb-12 flex flex-col gap-8">

        {/* Header */}
        <header className="flex flex-col gap-2">
          <p className="font-mono text-[10px] text-zinc-600 tracking-[3px] uppercase">
            Scenario Library
          </p>
          <h1 className="font-mono text-3xl font-bold text-zinc-100">
            Challenges disponibles
          </h1>
          <p className="font-sans text-sm text-zinc-500 mt-1">
            Escenarios de ciberseguridad basados en ataques reales. Elegí uno para practicar Incident Response.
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

          {/* Category filter — 8 fixed catalog categories */}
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
            {CATALOG_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={cn(
                  "font-mono text-[10px] px-2 py-1 rounded-sm transition-colors",
                  categoryFilter === cat.id
                    ? cat.color
                    : "text-zinc-600 hover:text-zinc-400"
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="py-20 text-center">
            <span className="font-mono text-sm text-zinc-500 animate-pulse">Cargando escenarios...</span>
          </div>
        ) : challenges.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center gap-4">
            <p className="font-mono text-sm text-zinc-500">
              No hay escenarios con estos filtros.
            </p>
            <button
              onClick={() => { setCategoryFilter("all"); setDifficultyFilter("all") }}
              className="font-mono text-sm text-green-400 border border-green-500/30 rounded-sm px-5 py-2 hover:bg-green-500/10 transition-colors"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <>
            {/* Featured */}
            {featured && (
              <FeaturedCard challenge={featured} onPlay={() => handlePlay(featured.slug)} />
            )}

            {/* Grid */}
            {remainingChallenges.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {remainingChallenges.map((c) => (
                  <ScenarioCard key={c.id} challenge={c} onPlay={() => handlePlay(c.slug)} />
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
              onClick={() => fetchChallenges(nextCursor)}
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
            + Crear challenge (Pro)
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
