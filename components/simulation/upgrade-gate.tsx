"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Play, Lock, CheckCircle2, Zap, Shield, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import type { CatalogChallenge } from "@/types/catalog"

interface UpgradeGateProps {
  topic?: string
  stack?: string
  category?: string
}

const DIFFICULTY_LABEL: Record<string, string> = {
  easy: "Básico",
  medium: "Intermedio",
  hard: "Avanzado",
}

const DIFFICULTY_COLOR: Record<string, string> = {
  easy: "text-green-400",
  medium: "text-yellow-400",
  hard: "text-red-400",
}

export function UpgradeGate({ topic, stack, category }: UpgradeGateProps): React.ReactElement {
  const router = useRouter()
  const [suggestions, setSuggestions] = useState<CatalogChallenge[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params = new URLSearchParams({ limit: "3" })
    if (stack) params.set("stack", stack)
    if (category) params.set("category", category)

    fetch(`/api/catalog?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { data?: { challenges: CatalogChallenge[] } } | null) => {
        if (json?.data?.challenges) setSuggestions(json.data.challenges)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [stack, category])

  const featured = suggestions[0]
  const rest = suggestions.slice(1)

  return (
    <div className="min-h-screen bg-[#060608] px-4 py-16">
      {/* Header */}
      <div className="mx-auto mb-10 max-w-4xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/5 px-3 py-1">
          <Zap className="h-3 w-3 text-green-500" />
          <span className="font-mono text-[10px] tracking-[2px] uppercase text-green-500">
            AI Generation · Pro Feature
          </span>
        </div>
        <h1 className="font-mono text-2xl font-bold text-white">
          Ya usaste tu generación gratuita
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Encontramos el challenge más cercano a lo que buscabas. Jugalo gratis o desbloqueá generación custom.
        </p>
      </div>

      {/* Two-zone layout */}
      <div className="mx-auto grid max-w-4xl gap-4 lg:grid-cols-2">

        {/* ── Zone 1: Free challenge ──────────────────────────────────────── */}
        <div className="flex flex-col rounded-xl border border-white/8 bg-white/[0.02] p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
              Closest match · Free
            </span>
            <div className="h-px flex-1 bg-white/5" />
          </div>

          {loading ? (
            // Skeleton
            <div className="flex flex-1 flex-col gap-3">
              <div className="h-5 w-3/4 animate-pulse rounded bg-white/5" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-white/5" />
              <div className="mt-2 h-12 animate-pulse rounded bg-white/5" />
              <div className="mt-auto h-10 animate-pulse rounded bg-white/5" />
            </div>
          ) : featured ? (
            <div className="flex flex-1 flex-col">
              {/* Challenge info */}
              <div className="mb-4 flex-1">
                <h2 className="font-mono text-lg font-semibold leading-snug text-white">
                  {featured.title}
                </h2>
                <p className="mt-1 text-xs text-zinc-500">{featured.subtitle}</p>

                {/* Metadata */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className={cn("font-mono text-[11px] font-semibold", DIFFICULTY_COLOR[featured.difficulty] ?? "text-zinc-400")}>
                    {DIFFICULTY_LABEL[featured.difficulty] ?? featured.difficulty}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-600">·</span>
                  <span className="font-mono text-[11px] text-zinc-500 capitalize">{featured.category}</span>
                  <span className="font-mono text-[11px] text-zinc-600">·</span>
                  <span className="flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                    <Clock className="h-2.5 w-2.5" />
                    ~10 min
                  </span>
                </div>

                {/* Badges */}
                <div className="mt-4 space-y-1.5">
                  {featured.inspiredBy.cve && (
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-3 w-3 flex-shrink-0 text-green-500" />
                      <span className="font-mono text-[11px] text-zinc-400">
                        Basado en {featured.inspiredBy.cve}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3 w-3 flex-shrink-0 text-green-500" />
                    <span className="font-mono text-[11px] text-zinc-400">
                      Framework NIST 800-61
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3 w-3 flex-shrink-0 text-green-500" />
                    <span className="font-mono text-[11px] text-zinc-400">
                      Skill Profile incluido
                    </span>
                  </div>
                </div>
              </div>

              {/* Play CTA */}
              <button
                type="button"
                onClick={() => router.push(`/simulation/${featured.slug}/brief`)}
                className={cn(
                  "mt-6 flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3",
                  "border border-white/10 bg-white/[0.03] font-mono text-sm text-zinc-200",
                  "transition-colors hover:border-green-500/30 hover:bg-green-500/[0.05] hover:text-white"
                )}
              >
                <Play className="h-3.5 w-3.5 text-green-500" />
                Jugar este challenge gratis
                <ArrowRight className="h-3.5 w-3.5 text-zinc-600" />
              </button>
            </div>
          ) : (
            // No catalog challenges found
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-8">
              <Shield className="h-8 w-8 text-zinc-700" />
              <p className="text-center font-mono text-xs text-zinc-600">
                Aún no hay challenges en el catálogo.
                <br />
                Volvé pronto o upgrade a Pro.
              </p>
            </div>
          )}
        </div>

        {/* ── Zone 2: Locked custom challenge ─────────────────────────────── */}
        <div className="flex flex-col rounded-xl border border-green-500/15 bg-green-500/[0.02] p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="font-mono text-[10px] tracking-[3px] uppercase text-green-600">
              Tu challenge custom
            </span>
            <div className="h-px flex-1 bg-green-500/10" />
            <div className="flex items-center gap-1 rounded-full border border-green-500/20 bg-green-500/10 px-2 py-0.5">
              <Lock className="h-2.5 w-2.5 text-green-500" />
              <span className="font-mono text-[9px] uppercase tracking-widest text-green-500">Pro</span>
            </div>
          </div>

          {/* Ghost content */}
          <div className="relative flex-1 overflow-hidden rounded-lg border border-white/5 bg-white/[0.01]">
            {/* Blurred / faded content */}
            <div className="pointer-events-none select-none p-5 blur-[3px] opacity-30">
              <div className="mb-2 h-4 w-5/6 rounded bg-white/20" />
              <div className="mb-4 h-3 w-2/3 rounded bg-white/10" />
              <div className="space-y-2">
                <div className="h-2 w-full rounded bg-white/10" />
                <div className="h-2 w-4/5 rounded bg-white/10" />
                <div className="h-2 w-3/5 rounded bg-white/10" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="h-8 rounded bg-green-500/20" />
                <div className="h-8 rounded bg-white/5" />
                <div className="h-8 rounded bg-white/5" />
              </div>
            </div>

            {/* Overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-transparent via-[#060608]/60 to-[#060608]/90 p-6 text-center">
              <Lock className="h-5 w-5 text-green-500/60" />
              {topic ? (
                <>
                  <p className="font-mono text-xs text-zinc-400 leading-relaxed">
                    Generado para:{" "}
                    <span className="text-white">
                      &ldquo;{topic.length > 60 ? `${topic.slice(0, 60)}...` : topic}&rdquo;
                    </span>
                  </p>
                  <p className="font-mono text-[10px] text-zinc-600">
                    Adaptado a tu stack · sector · nivel de seniority
                  </p>
                </>
              ) : (
                <p className="font-mono text-xs text-zinc-400">
                  Challenges generados con IA,
                  <br />
                  anclados a tu perfil y amenazas actuales.
                </p>
              )}
            </div>
          </div>

          {/* Pro features */}
          <div className="my-5 space-y-2">
            {[
              "15 generaciones custom por mes",
              "Threat intel en tiempo real (CVEs + MITRE)",
              "Adaptado a tu stack, rol y sector",
              "Skill Radar + Decision Timeline completo",
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-2">
                <span className="h-1 w-1 flex-shrink-0 rounded-full bg-green-500" />
                <span className="font-mono text-[11px] text-zinc-400">{feature}</span>
              </div>
            ))}
          </div>

          {/* Upgrade CTA */}
          <Link
            href="/billing"
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-5 py-3",
              "bg-green-500 font-mono text-sm font-semibold text-black",
              "transition-colors hover:bg-green-400"
            )}
          >
            Unlock con Pro — $9/mes
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* More free challenges */}
      {rest.length > 0 && (
        <div className="mx-auto mt-8 max-w-4xl">
          <p className="mb-3 font-mono text-[10px] tracking-[3px] uppercase text-zinc-700">
            Más challenges gratuitos
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {rest.map((challenge) => (
              <button
                key={challenge.id}
                type="button"
                onClick={() => router.push(`/simulation/${challenge.slug}/brief`)}
                className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3 text-left transition-colors hover:border-green-500/20 hover:bg-green-500/[0.03]"
              >
                <Play className="h-3.5 w-3.5 flex-shrink-0 text-green-500" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-mono text-sm text-zinc-200">
                    {challenge.title}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-600">
                    {challenge.category} · {DIFFICULTY_LABEL[challenge.difficulty] ?? challenge.difficulty}
                    {challenge.inspiredBy.cve ? ` · ${challenge.inspiredBy.cve}` : ""}
                  </span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 flex-shrink-0 text-zinc-700" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
