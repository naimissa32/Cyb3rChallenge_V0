"use client"

import Link from "next/link"
import { Sparkles, Lock } from "lucide-react"
import { cn } from "@/lib/utils"

interface CustomGenerationCtaProps {
  tier: "free" | "pro" | "team"
  generationsUsed?: number
  generationsLimit?: number
}

export function CustomGenerationCta({ tier, generationsUsed = 0, generationsLimit = 1 }: CustomGenerationCtaProps) {
  const isPro = tier !== "free"
  const remaining = Math.max(0, generationsLimit - generationsUsed)
  const usagePct = generationsLimit > 0 ? Math.min(100, (generationsUsed / generationsLimit) * 100) : 0
  const isExhausted = isPro && remaining === 0

  return (
    <section>
      <div
        className="flex flex-col gap-4 rounded-lg border border-green-500/20 bg-[#0d0d0f] p-5 sm:flex-row sm:items-center sm:justify-between"
        style={{ boxShadow: "0 0 40px rgba(34,197,94,0.04) inset" }}
      >
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="mt-0.5 rounded-md bg-green-500/10 p-2 flex-shrink-0">
            <Sparkles className="h-4 w-4 text-green-400" />
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
              Generación con IA
            </p>
            <h2 className="font-mono text-base text-white">Challenge personalizado</h2>
            <p className="text-sm text-zinc-500">
              Describí un tema y la IA genera un escenario de IR en 60 segundos.
            </p>
            {isPro && (
              <div className="flex flex-col gap-1 mt-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-zinc-600">
                    {generationsUsed}/{generationsLimit} generaciones este mes
                  </span>
                  <span className={cn(
                    "font-mono text-[10px]",
                    remaining === 0 ? "text-red-400" : remaining <= 3 ? "text-amber-400" : "text-zinc-500"
                  )}>
                    {remaining} restantes
                  </span>
                </div>
                <div className="h-0.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      usagePct >= 100 ? "bg-red-500/60" : usagePct >= 80 ? "bg-amber-500/60" : "bg-green-500/40"
                    )}
                    style={{ width: `${usagePct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {isPro ? (
          isExhausted ? (
            <Link
              href="/billing"
              className="flex-shrink-0 rounded-lg border border-white/10 bg-white/5 px-5 py-2.5 font-mono text-sm text-zinc-500 transition-colors hover:border-amber-500/20 hover:text-amber-400"
            >
              Límite alcanzado
            </Link>
          ) : (
            <Link
              href="/simulation/create"
              className="flex-shrink-0 rounded-lg border border-green-500/30 bg-green-500/10 px-5 py-2.5 font-mono text-sm text-green-400 transition-colors hover:bg-green-500/15 hover:text-green-300"
            >
              Generar &rarr;
            </Link>
          )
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
