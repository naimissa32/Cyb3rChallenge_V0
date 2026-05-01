"use client"

import { cn } from "@/lib/utils"
import { CONTEXT_CATALOG_LIST } from "@/lib/onboarding/context-catalog"
import type { CompanyContext } from "@/types/onboarding"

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
        <p className="mt-1 text-sm text-zinc-500">
          Define la escala y complejidad de los escenarios sugeridos.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {CONTEXT_CATALOG_LIST.map((option) => {
          const isSelected = selected === option.id

          return (
            <button
              key={option.id}
              onClick={() => onSelect(option.id as CompanyContext)}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-4 text-left transition-all duration-200",
                "hover:border-green-500/40 hover:bg-green-500/5",
                isSelected
                  ? "border-green-500 bg-green-500/10"
                  : "border-white/10 bg-white/[0.02]"
              )}
            >
              <div
                className={cn(
                  "mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full",
                  isSelected ? "bg-green-500" : "bg-zinc-600"
                )}
              />
              <div>
                <p className="text-sm font-medium">{option.label}</p>
                <p className="text-xs text-zinc-500">{option.description}</p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
