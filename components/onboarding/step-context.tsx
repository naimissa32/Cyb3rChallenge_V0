"use client"

import { cn } from "@/lib/utils"
import { CONTEXT_CATALOG_LIST } from "@/lib/onboarding/context-catalog"
import type { CompanyContext } from "@/types/onboarding"

// Metadata de escala organizacional — visible en el card
const CONTEXT_META: Record<string, { scale: string; tag: string }> = {
  enterprise:  { scale: "+500 empleados",    tag: "Procesos formales" },
  medium:      { scale: "50–500 empleados",  tag: "Stack mixto" },
  startup:     { scale: "−50 personas",      tag: "Cloud-first" },
  independent: { scale: "Sin equipo",        tag: "Consultoría" },
  gobierno:    { scale: "Sector público",    tag: "Infra crítica" },
  academia:    { scale: "Institución",       tag: "Educación técnica" },
}

interface StepContextProps {
  selected: CompanyContext | undefined
  onSelect: (context: CompanyContext) => void
}

export function StepContext({ selected, onSelect }: StepContextProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-mono text-2xl font-bold tracking-tight text-white">
          ¿En qué organización operás?
        </h2>
        <p className="mt-1.5 font-mono text-xs text-zinc-500">
          Define la escala, complejidad y contexto regulatorio de los escenarios generados.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {CONTEXT_CATALOG_LIST.map((option) => {
          const isSelected = selected === option.id
          const meta = CONTEXT_META[option.id]

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option.id as CompanyContext)}
              className={cn(
                "relative flex flex-col gap-3 p-4 text-left",
                "border transition-all duration-200",
                isSelected
                  ? "border-green-500 bg-green-500/[0.06]"
                  : "border-white/[0.07] bg-white/[0.015] hover:border-green-500/30 hover:bg-green-500/[0.03]"
              )}
            >
              {/* Tag */}
              {meta && (
                <span className={cn(
                  "self-start font-mono text-[9px] uppercase tracking-[2px] px-1.5 py-0.5 border",
                  isSelected
                    ? "border-green-500/30 text-green-400 bg-green-500/10"
                    : "border-white/[0.08] text-zinc-600 bg-white/[0.02]"
                )}>
                  {meta.tag}
                </span>
              )}

              {/* Name + scale */}
              <div>
                <p className={cn(
                  "font-mono text-sm font-bold leading-tight",
                  isSelected ? "text-white" : "text-zinc-200"
                )}>
                  {option.label}
                </p>
                {meta && (
                  <p className={cn(
                    "mt-0.5 font-mono text-[10px]",
                    isSelected ? "text-green-500/60" : "text-zinc-600"
                  )}>
                    {meta.scale}
                  </p>
                )}
                <p className="mt-1 font-mono text-[11px] text-zinc-500 leading-snug">
                  {option.description}
                </p>
              </div>

              {/* Selection dot */}
              {isSelected && (
                <div className="absolute top-3 right-3 h-1.5 w-1.5 rounded-full bg-green-500" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
