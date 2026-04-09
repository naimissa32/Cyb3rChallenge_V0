"use client"

import Link from "next/link"
import { Sparkles, Lock } from "lucide-react"
import type { SubscriptionTier } from "@/types/catalog"

interface CustomGenerationCtaProps {
  tier: SubscriptionTier
}

export function CustomGenerationCta({ tier }: CustomGenerationCtaProps) {
  const isPro = tier !== "free"

  return (
    <section>
      <div
        className="flex flex-col gap-4 rounded-lg border border-green-500/20 bg-[#0d0d0f] p-5 sm:flex-row sm:items-center sm:justify-between"
        style={{ boxShadow: "0 0 40px rgba(34,197,94,0.04) inset" }}
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-md bg-green-500/10 p-2">
            <Sparkles className="h-4 w-4 text-green-400" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
              Generación con IA
            </p>
            <h2 className="font-mono text-base text-white">Challenge personalizado</h2>
            <p className="text-sm text-zinc-500">
              Describí un tema y la IA genera un escenario de IR en 60 segundos.
            </p>
          </div>
        </div>

        {isPro ? (
          <Link
            href="/simulation/create"
            className="flex-shrink-0 rounded-lg border border-green-500/30 bg-green-500/10 px-5 py-2.5 font-mono text-sm text-green-400 transition-colors hover:bg-green-500/15 hover:text-green-300"
          >
            Generar &rarr;
          </Link>
        ) : (
          <Link
            href="/billing"
            className="flex flex-shrink-0 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-5 py-2.5 font-mono text-sm text-zinc-400 transition-colors hover:border-green-500/20 hover:text-green-400"
          >
            <Lock className="h-3.5 w-3.5" />
            Pro
          </Link>
        )}
      </div>
    </section>
  )
}
