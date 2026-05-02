"use client"

import type React from "react"
import { Terminal, LayoutDashboard } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ExperienceLevel, ExperienceOption, PreferredFormat } from "@/types/onboarding"

interface SeniorityConfig extends ExperienceOption {
  mode: string        // what the scorer unlocks
  diffColor: string   // color for the difficulty badge
}

const EXPERIENCE_OPTIONS: SeniorityConfig[] = [
  {
    id: "junior",
    label: "Junior",
    description: "Primeros pasos en seguridad. Challenges con contexto completo y hints habilitados.",
    defaultDifficulty: "easy",
    mode: "Full Context Mode — todos los indicadores visibles",
    diffColor: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  },
  {
    id: "ssr",
    label: "Semi Senior",
    description: "Maneja incidentes reales. El ruido empieza a aparecer en los logs.",
    defaultDifficulty: "medium",
    mode: "Standard Mode — algunos indicadores ocultos",
    diffColor: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  },
  {
    id: "sr",
    label: "Senior",
    description: "Toma decisiones complejas bajo presión con información mínima.",
    defaultDifficulty: "hard",
    mode: "Minimal Mode — información reducida, decisiones críticas",
    diffColor: "text-orange-400 border-orange-500/30 bg-orange-500/10",
  },
  {
    id: "expert",
    label: "Expert",
    description: "Diseña estrategias, lidera equipos. Señal/ruido al máximo.",
    defaultDifficulty: "hard",
    mode: "Signal/Noise Mode — separás la señal del ruido vos mismo",
    diffColor: "text-red-400 border-red-500/30 bg-red-500/10",
  },
]

const FORMAT_OPTIONS: {
  id: PreferredFormat
  label: string
  description: string
  Icon: React.ComponentType<{ className?: string }>
}[] = [
  {
    id: "terminal",
    label: "Terminal",
    description: "CLI, logs en crudo, outputs técnicos",
    Icon: Terminal,
  },
  {
    id: "panel",
    label: "Panel",
    description: "Vista ejecutiva, sin terminal",
    Icon: LayoutDashboard,
  },
]

interface StepExperienceProps {
  selected: ExperienceLevel | undefined
  selectedFormat: PreferredFormat | undefined
  onSelect: (exp: ExperienceLevel) => void
  onSelectFormat: (format: PreferredFormat) => void
}

export function StepExperience({
  selected,
  selectedFormat,
  onSelect,
  onSelectFormat,
}: StepExperienceProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-mono text-2xl font-bold tracking-tight text-white">
          ¿Cuál es tu nivel de seniority?
        </h2>
        <p className="mt-1.5 font-mono text-xs text-zinc-500">
          Activa el modo de información correcto. Podés ajustarlo en cada challenge.
        </p>
      </div>

      {/* Seniority cards — full width rows */}
      <div className="flex flex-col gap-2">
        {EXPERIENCE_OPTIONS.map((option) => {
          const isSelected = selected === option.id

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option.id)}
              className={cn(
                "flex items-center gap-4 p-4 text-left",
                "border transition-all duration-200",
                isSelected
                  ? "border-green-500 bg-green-500/[0.06]"
                  : "border-white/[0.07] bg-white/[0.015] hover:border-green-500/30 hover:bg-green-500/[0.03]"
              )}
            >
              {/* Seniority label — large */}
              <div className="w-28 shrink-0">
                <p className={cn(
                  "font-mono text-lg font-bold leading-none",
                  isSelected ? "text-white" : "text-zinc-300"
                )}>
                  {option.label}
                </p>
                <span className={cn(
                  "mt-1 inline-block font-mono text-[9px] uppercase tracking-[2px] px-1.5 py-0.5 border",
                  isSelected ? "border-green-500/40 text-green-400 bg-green-500/10" : option.diffColor
                )}>
                  {option.defaultDifficulty}
                </span>
              </div>

              {/* Description + mode */}
              <div className="flex-1 min-w-0">
                <p className={cn(
                  "font-mono text-xs leading-snug",
                  isSelected ? "text-zinc-200" : "text-zinc-400"
                )}>
                  {option.description}
                </p>
                <p className={cn(
                  "mt-1 font-mono text-[10px]",
                  isSelected ? "text-green-500/70" : "text-zinc-600"
                )}>
                  {">"} {option.mode}
                </p>
              </div>

              {/* Selection indicator */}
              <div className={cn(
                "h-2 w-2 rounded-full shrink-0 transition-all",
                isSelected ? "bg-green-500" : "bg-white/10"
              )} />
            </button>
          )
        })}
      </div>

      {/* Format preference */}
      <div className="space-y-3 pt-1">
        <p className="font-mono text-[10px] uppercase tracking-[3px] text-zinc-600">
          Interfaz preferida
        </p>
        <div className="grid grid-cols-2 gap-2">
          {FORMAT_OPTIONS.map(({ id, label, description, Icon }) => {
            const isSelected = (selectedFormat ?? "terminal") === id

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectFormat(id)}
                className={cn(
                  "flex items-center gap-3 p-3.5 text-left",
                  "border transition-all duration-200",
                  isSelected
                    ? "border-green-500/60 bg-green-500/[0.06]"
                    : "border-white/[0.07] bg-white/[0.015] hover:border-green-500/20"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", isSelected ? "text-green-400" : "text-zinc-600")} />
                <div>
                  <p className={cn("font-mono text-xs font-semibold", isSelected ? "text-white" : "text-zinc-400")}>
                    {label}
                  </p>
                  <p className="font-mono text-[10px] text-zinc-600">{description}</p>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
