"use client"

import { Shield, Crosshair, Code, BarChart3, GraduationCap, Server } from "lucide-react"
import { cn } from "@/lib/utils"
import { ROLE_CATALOG_LIST } from "@/lib/onboarding/role-catalog"
import type { UserRole } from "@/types/onboarding"

const CATEGORY_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  defender:     Shield,
  builder:      Code,
  attacker:     Crosshair,
  "risk-manager": BarChart3,
  learner:      GraduationCap,
}

const CATEGORY_LABEL: Record<string, string> = {
  defender:     "Defensa",
  builder:      "Ingeniería",
  attacker:     "Ofensivo",
  "risk-manager": "Riesgo",
  learner:      "Aprendizaje",
}

interface StepRoleProps {
  selected: UserRole | undefined
  onSelect: (role: UserRole) => void
}

export function StepRole({ selected, onSelect }: StepRoleProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-green-500/70">
          Paso 1 — Rol
        </p>
        <h2 className="mt-2 text-2xl font-mono font-bold tracking-tight">
          ¿Cuál es tu rol técnico?
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Personaliza la narrativa, los ataques y las métricas de evaluación.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {ROLE_CATALOG_LIST.map((role) => {
          const Icon = CATEGORY_ICON[role.category] ?? Server
          const isSelected = selected === role.id

          return (
            <button
              key={role.id}
              onClick={() => onSelect(role.id as UserRole)}
              className={cn(
                "flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-all duration-200",
                "hover:border-green-500/40 hover:bg-green-500/5",
                isSelected
                  ? "border-green-500 bg-green-500/10"
                  : "border-white/10 bg-white/[0.02]"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <Icon
                  className={cn(
                    "h-5 w-5",
                    isSelected ? "text-green-500" : "text-zinc-500"
                  )}
                />
                <span className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider",
                  isSelected ? "bg-green-500/20 text-green-400" : "bg-white/5 text-zinc-600"
                )}>
                  {CATEGORY_LABEL[role.category] ?? role.category}
                </span>
              </div>
              <div>
                <p className="text-sm font-medium">{role.name}</p>
                <p className="text-xs text-zinc-500">{role.description}</p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
