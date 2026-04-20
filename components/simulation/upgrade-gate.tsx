"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Sparkles, ArrowRight, Library, Play } from "lucide-react"
import { cn } from "@/lib/utils"
import type { CatalogChallenge } from "@/types/catalog"

interface UpgradeGateProps {
  topic?: string
  stack?: string
  category?: string
}

export function UpgradeGate({ topic, stack, category }: UpgradeGateProps): React.ReactElement {
  const router = useRouter()
  const [suggestions, setSuggestions] = useState<CatalogChallenge[]>([])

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
  }, [stack, category])

  const hasContext = topic || stack || category

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#060608] px-4">
      <div className="w-full max-w-lg space-y-8 text-center">
        {/* Icon */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-green-500/20 bg-green-500/5">
          <Sparkles className="h-7 w-7 text-green-500" />
        </div>

        {/* Copy */}
        <div className="space-y-3">
          <h1 className="font-mono text-2xl font-bold text-white">
            Generación con IA
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Ya usaste tu generación gratuita. Upgrade a Pro para crear
            challenges personalizados con IA, adaptados a tu stack e industria.
          </p>
        </div>

        {/* Features */}
        <div className="space-y-2 text-left">
          {[
            "15 generaciones custom por mes",
            "Generá challenges desde noticias en tiempo real",
            "Basados en amenazas e incidentes reales",
            "Debrief completo: Skill Radar + Decision Timeline",
          ].map((feature) => (
            <div key={feature} className="flex items-center gap-2.5 px-4 py-2 rounded-lg border border-white/5 bg-white/[0.02]">
              <span className="h-1 w-1 rounded-full bg-green-500 flex-shrink-0" />
              <span className="font-mono text-xs text-zinc-400">{feature}</span>
            </div>
          ))}
        </div>

        {/* CTAs */}
        <div className="flex flex-col gap-3">
          <Link
            href="/billing"
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-6 py-3",
              "bg-green-500 text-black font-mono text-sm font-semibold",
              "hover:bg-green-400 transition-colors"
            )}
          >
            Upgrade a Pro — $9/mes
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            href="/simulation/library"
            className="flex items-center justify-center gap-2 font-mono text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <Library className="h-3.5 w-3.5" />
            Explorar challenges gratuitos del catálogo
          </Link>
        </div>

        {/* Contextual suggestions */}
        {suggestions.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-white/5">
            <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
              {hasContext ? "Challenges gratuitos relacionados" : "Challenges populares"}
            </p>
            <div className="space-y-2">
              {suggestions.map((challenge) => (
                <button
                  key={challenge.id}
                  type="button"
                  onClick={() => router.push(`/simulation/${challenge.slug}/brief`)}
                  className="flex w-full items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3 text-left transition-colors hover:border-green-500/20 hover:bg-green-500/[0.03]"
                >
                  <Play className="h-3.5 w-3.5 flex-shrink-0 text-green-500" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-mono text-sm text-zinc-200">
                      {challenge.title}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-600">
                      {challenge.category} · {challenge.difficulty}
                      {challenge.inspiredBy.cve && ` · ${challenge.inspiredBy.cve}`}
                    </span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 flex-shrink-0 text-zinc-700" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
