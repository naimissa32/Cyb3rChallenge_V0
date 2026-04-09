"use client"

import { cn } from "@/lib/utils"
import type { CompanyContext, ContextOption } from "@/types/onboarding"

const CONTEXT_OPTIONS: ContextOption[] = [
  {
    id: "enterprise",
    label: "Empresa grande — +500 empleados",
    description: "Equipo dedicado, herramientas enterprise, procesos formales de IR",
  },
  {
    id: "medium",
    label: "Empresa mediana — 50 a 500 empleados",
    description: "Equipo pequeño, múltiples responsabilidades, stack mixto",
  },
  {
    id: "startup",
    label: "Startup / empresa chica — menos de 50",
    description: "Responsable único, velocidad sobre proceso, cloud-first",
  },
  {
    id: "independent",
    label: "Independiente / academia",
    description: "Sin empresa asociada, aprendizaje personal o académico",
  },
]

interface StepContextProps {
  selected: CompanyContext | undefined
  onSelect: (context: CompanyContext) => void
}

export function StepContext({ selected, onSelect }: StepContextProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-green-500/70">
          Paso 2 — Contexto
        </p>
        <h2 className="mt-2 text-2xl font-mono font-bold tracking-tight">
          ¿En qué contexto trabajás?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Define la escala y complejidad de los escenarios sugeridos.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {CONTEXT_OPTIONS.map((option) => {
          const isSelected = selected === option.id

          return (
            <button
              key={option.id}
              onClick={() => onSelect(option.id)}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-4 text-left transition-all duration-200",
                "hover:border-green-500/40 hover:bg-green-500/5",
                isSelected
                  ? "border-green-500 bg-green-500/10"
                  : "border-border bg-card"
              )}
            >
              <div
                className={cn(
                  "mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full",
                  isSelected ? "bg-green-500" : "bg-muted-foreground/30"
                )}
              />
              <div>
                <p className="text-sm font-medium">{option.label}</p>
                <p className="text-xs text-muted-foreground">{option.description}</p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
