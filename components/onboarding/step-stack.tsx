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
  const selectedCount = selected.length

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-mono text-2xl font-bold tracking-tight text-white">
          ¿Qué tecnologías usa tu organización?
        </h2>
        <p className="mt-1.5 font-mono text-xs text-zinc-500">
          Los challenges incluirán tu stack como contexto ficticio. Paso opcional.
        </p>
      </div>

      {/* Selection counter */}
      <div className="flex items-center gap-2">
        <div className={cn(
          "h-1 flex-1 transition-all duration-300",
          selectedCount === 0 ? "bg-white/[0.06]" : "bg-green-500/40"
        )} />
        <span className="font-mono text-[10px] text-zinc-600 tabular-nums">
          {selectedCount > 0 ? `${selectedCount} seleccionadas` : "ninguna — sugerencias generales"}
        </span>
      </div>

      {/* Groups */}
      <div className="space-y-4 max-h-[320px] overflow-y-auto pr-1 scrollbar-thin">
        {GROUP_ORDER.map((group) => {
          const stacks = STACK_BY_GROUP[group]
          if (!stacks || stacks.length === 0) return null

          return (
            <div key={group}>
              <p className="mb-2 font-mono text-[9px] uppercase tracking-[3px] text-zinc-700">
                {"// "}{STACK_GROUP_LABELS[group]}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {stacks.map((stack) => {
                  const isSelected = selected.includes(stack.id as TechStack)

                  return (
                    <button
                      key={stack.id}
                      type="button"
                      onClick={() => onToggle(stack.id as TechStack)}
                      className={cn(
                        "font-mono text-[11px] px-2.5 py-1.5 border transition-all duration-150",
                        isSelected
                          ? "border-green-500/60 bg-green-500/10 text-green-400"
                          : "border-white/[0.08] bg-white/[0.02] text-zinc-500 hover:border-green-500/30 hover:text-zinc-300"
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
    </div>
  )
}
