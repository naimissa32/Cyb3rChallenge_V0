"use client"

import { Terminal, LayoutDashboard } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ExperienceLevel, ExperienceOption, PreferredFormat } from "@/types/onboarding"

const EXPERIENCE_OPTIONS: ExperienceOption[] = [
  {
    id: "junior",
    label: "Junior",
    description: "Primeros pasos en seguridad — challenges guiados",
    defaultDifficulty: "easy",
  },
  {
    id: "ssr",
    label: "Semi Senior",
    description: "Maneja incidentes reales — dificultad media",
    defaultDifficulty: "medium",
  },
  {
    id: "sr",
    label: "Senior",
    description: "Toma decisiones complejas bajo presión",
    defaultDifficulty: "hard",
  },
  {
    id: "expert",
    label: "Expert",
    description: "Diseña estrategias y lidera equipos",
    defaultDifficulty: "hard",
  },
]

const DIFFICULTY_BADGE: Record<"easy" | "medium" | "hard", string> = {
  easy:   "Easy",
  medium: "Medium",
  hard:   "Hard",
}

const FORMAT_OPTIONS: { id: PreferredFormat; label: string; description: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  {
    id: "terminal",
    label: "Terminal",
    description: "CLI, outputs técnicos, logs",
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

export function StepExperience({ selected, selectedFormat, onSelect, onSelectFormat }: StepExperienceProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-green-500/70">
          Paso 4 — Experiencia en la industria
        </p>
        <h2 className="mt-2 text-2xl font-mono font-bold tracking-tight">
          ¿Cuál es tu nivel de seniority?
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Define la dificultad por default. Podés ajustarla en cada challenge.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {EXPERIENCE_OPTIONS.map((option) => {
          const isSelected = selected === option.id

          return (
            <button
              key={option.id}
              onClick={() => onSelect(option.id)}
              className={cn(
                "flex items-center justify-between rounded-lg border p-4 text-left transition-all duration-200",
                "hover:border-green-500/40 hover:bg-green-500/5",
                isSelected
                  ? "border-green-500 bg-green-500/10"
                  : "border-white/10 bg-white/[0.02]"
              )}
            >
              <div>
                <p className="text-sm font-medium">{option.label}</p>
                <p className="text-xs text-zinc-500">{option.description}</p>
              </div>
              <span className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider",
                isSelected
                  ? "bg-green-500/20 text-green-400"
                  : "bg-white/5 text-zinc-600"
              )}>
                {DIFFICULTY_BADGE[option.defaultDifficulty]}
              </span>
            </button>
          )
        })}
      </div>

      {/* Format preference */}
      <div className="space-y-3">
        <p className="text-xs font-mono uppercase tracking-widest text-zinc-600">
          ¿Cómo preferís practicar?
        </p>
        <div className="grid grid-cols-2 gap-3">
          {FORMAT_OPTIONS.map(({ id, label, description, Icon }) => {
            const isSelected = (selectedFormat ?? "terminal") === id

            return (
              <button
                key={id}
                onClick={() => onSelectFormat(id)}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-all duration-200",
                  "hover:border-green-500/40 hover:bg-green-500/5",
                  isSelected
                    ? "border-green-500 bg-green-500/10"
                    : "border-white/10 bg-white/[0.02]"
                )}
              >
                <Icon className={cn("h-5 w-5", isSelected ? "text-green-500" : "text-zinc-500")} />
                <div>
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-zinc-500">{description}</p>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
