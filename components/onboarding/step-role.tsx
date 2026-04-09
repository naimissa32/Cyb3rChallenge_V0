"use client"

import { Shield, Crosshair, Code, BarChart3, GraduationCap, Briefcase } from "lucide-react"
import { cn } from "@/lib/utils"
import type { UserRole, RoleOption } from "@/types/onboarding"

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: "defender",
    label: "Defiendo sistemas",
    description: "SOC, Blue team, IR, detection",
    icon: "Shield",
  },
  {
    id: "attacker",
    label: "Ataco para encontrar gaps",
    description: "Red team, pentesting",
    icon: "Crosshair",
  },
  {
    id: "builder",
    label: "Construyo con seguridad",
    description: "DevSecOps, developers",
    icon: "Code",
  },
  {
    id: "risk-manager",
    label: "Gestiono el riesgo",
    description: "CISO, manager, compliance",
    icon: "BarChart3",
  },
  {
    id: "learner",
    label: "Estoy aprendiendo",
    description: "Estudiante, transición",
    icon: "GraduationCap",
  },
  {
    id: "consultant",
    label: "Consultor / independiente",
    description: "Freelance, auditoría",
    icon: "Briefcase",
  },
]

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Shield,
  Crosshair,
  Code,
  BarChart3,
  GraduationCap,
  Briefcase,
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
          ¿Qué hacés con la seguridad?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Personaliza el nivel técnico y la narrativa de los challenges.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {ROLE_OPTIONS.map((option) => {
          const Icon = ICON_MAP[option.icon]
          const isSelected = selected === option.id

          return (
            <button
              key={option.id}
              onClick={() => onSelect(option.id)}
              className={cn(
                "flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-all duration-200",
                "hover:border-green-500/40 hover:bg-green-500/5",
                isSelected
                  ? "border-green-500 bg-green-500/10"
                  : "border-border bg-card"
              )}
            >
              {Icon && (
                <Icon
                  className={cn(
                    "h-5 w-5",
                    isSelected ? "text-green-500" : "text-muted-foreground"
                  )}
                />
              )}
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
