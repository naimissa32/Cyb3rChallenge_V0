"use client"

import { cn } from "@/lib/utils"
import type { ExperienceLevel, ExperienceOption } from "@/types/onboarding"

const EXPERIENCE_OPTIONS: ExperienceOption[] = [
  {
    id: "less-than-1",
    label: "Menos de 1 año",
    difficultyLabel: "Easy · guiado",
    defaultDifficulty: "easy",
  },
  {
    id: "1-to-3",
    label: "1 a 3 años",
    difficultyLabel: "Easy → Medium",
    defaultDifficulty: "easy",
  },
  {
    id: "3-to-5",
    label: "3 a 5 años",
    difficultyLabel: "Medium · real",
    defaultDifficulty: "medium",
  },
  {
    id: "more-than-5",
    label: "Más de 5 años",
    difficultyLabel: "Hard · experto",
    defaultDifficulty: "hard",
  },
]

// Progress bar width by experience level
const PROGRESS_WIDTH: Record<ExperienceLevel, string> = {
  "less-than-1": "w-1/4",
  "1-to-3": "w-2/5",
  "3-to-5": "w-3/5",
  "more-than-5": "w-4/5",
}


interface StepExperienceProps {
  selected: ExperienceLevel | undefined
  onSelect: (exp: ExperienceLevel) => void
}

export function StepExperience({ selected, onSelect }: StepExperienceProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-green-500/70">
          Paso 4 — Experiencia
        </p>
        <h2 className="mt-2 text-2xl font-mono font-bold tracking-tight">
          ¿Cuánta experiencia tenés en IR?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Define la dificultad sugerida por default. Podés cambiarlo en cualquier momento.
        </p>
      </div>

      <div className="flex flex-col gap-3">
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
                  : "border-border bg-card"
              )}
            >
              <span className="text-sm font-medium">{option.label}</span>

              <div className="flex items-center gap-3">
                {/* Progress bar */}
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-border">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      PROGRESS_WIDTH[option.id],
                      isSelected ? "bg-green-500" : "bg-muted-foreground/30"
                    )}
                  />
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {option.difficultyLabel}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
