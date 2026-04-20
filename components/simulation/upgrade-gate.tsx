"use client"

import Link from "next/link"
import { Sparkles, ArrowRight, Library } from "lucide-react"
import { cn } from "@/lib/utils"

export function UpgradeGate(): React.ReactElement {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#060608] px-4">
      <div className="w-full max-w-md space-y-8 text-center">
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
            Creá challenges personalizados con inteligencia artificial,
            adaptados a tu stack e industria. Disponible en el plan Pro.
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
      </div>
    </div>
  )
}
