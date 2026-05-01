"use client"

import { cn } from "@/lib/utils"
import { STACK_BY_GROUP, STACK_GROUP_LABELS } from "@/lib/onboarding/stack-catalog"
import type { TechStack } from "@/types/onboarding"
import type { StackGroup } from "@/lib/onboarding/stack-catalog"

const GROUP_ORDER: StackGroup[] = ["cloud", "infra", "os", "iac", "cicd", "siem", "edr", "iam", "other"]

interface StepStackProps {
  selected: TechStack[]
  onToggle: (stack: TechStack) => void
}

export function StepStack({ selected, onToggle }: StepStackProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-green-500/70">
          Paso 3 — Stack
        </p>
        <h2 className="mt-2 text-2xl font-mono font-bold tracking-tight">
          ¿Qué tecnologías usa tu organización?
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Seleccioná todas las que apliquen. Prioriza challenges relevantes para tu entorno.
        </p>
      </div>

      <div className="space-y-5 max-h-[380px] overflow-y-auto pr-1">
        {GROUP_ORDER.map((group) => {
          const stacks = STACK_BY_GROUP[group]
          if (!stacks || stacks.length === 0) return null

          return (
            <div key={group}>
              <p className="mb-2 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
                {STACK_GROUP_LABELS[group]}
              </p>
              <div className="flex flex-wrap gap-2">
                {stacks.map((stack) => {
                  const isSelected = selected.includes(stack.id as TechStack)

                  return (
                    <button
                      key={stack.id}
                      onClick={() => onToggle(stack.id as TechStack)}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-sm transition-all duration-200",
                        "hover:border-green-500/40 hover:bg-green-500/5",
                        isSelected
                          ? "border-green-500 bg-green-500/10 text-green-400"
                          : "border-white/10 bg-white/[0.02] text-zinc-400"
                      )}
                    >
                      {stack.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <p className="text-xs text-zinc-500/60">
        Sin selección → las sugerencias serán generales
      </p>
    </div>
  )
}
