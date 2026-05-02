"use client"

import type React from "react"
import { Shield, Crosshair, Code2, BarChart2, BookOpen, Server } from "lucide-react"
import { cn } from "@/lib/utils"
import { ROLE_CATALOG_LIST } from "@/lib/onboarding/role-catalog"
import type { UserRole } from "@/types/onboarding"

const CATEGORY_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  defender:       Shield,
  builder:        Code2,
  attacker:       Crosshair,
  "risk-manager": BarChart2,
  learner:        BookOpen,
}

const CATEGORY_COLOR: Record<string, { text: string; bg: string; border: string }> = {
  defender:       { text: "text-blue-400",   bg: "bg-blue-500/10",   border: "border-blue-500/30" },
  builder:        { text: "text-cyan-400",   bg: "bg-cyan-500/10",   border: "border-cyan-500/30" },
  attacker:       { text: "text-red-400",    bg: "bg-red-500/10",    border: "border-red-500/30" },
  "risk-manager": { text: "text-amber-400",  bg: "bg-amber-500/10",  border: "border-amber-500/30" },
  learner:        { text: "text-zinc-400",   bg: "bg-zinc-500/10",   border: "border-zinc-500/30" },
}

interface StepRoleProps {
  selected: UserRole | undefined
  onSelect: (role: UserRole) => void
}

export function StepRole({ selected, onSelect }: StepRoleProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-mono text-2xl font-bold tracking-tight text-white">
          ¿Cuál es tu rol técnico?
        </h2>
        <p className="mt-1.5 font-mono text-xs text-zinc-500">
          Define la narrativa, los vectores de ataque y las métricas de evaluación
          de cada challenge.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {ROLE_CATALOG_LIST.map((role) => {
          const Icon    = CATEGORY_ICON[role.category] ?? Server
          const colors  = CATEGORY_COLOR[role.category] ?? CATEGORY_COLOR["defender"]!
          const isSelected = selected === role.id
          const attacks = role.typicalAttacks.slice(0, 3)

          return (
            <button
              key={role.id}
              type="button"
              onClick={() => onSelect(role.id as UserRole)}
              className={cn(
                "group relative flex flex-col gap-3 p-4 text-left",
                "border transition-all duration-200",
                isSelected
                  ? "border-green-500 bg-green-500/[0.06]"
                  : "border-white/[0.07] bg-white/[0.015] hover:border-green-500/30 hover:bg-green-500/[0.03]"
              )}
            >
              {/* Top row — icon + category badge */}
              <div className="flex items-center justify-between">
                <div className={cn(
                  "flex h-8 w-8 items-center justify-center border",
                  isSelected ? "border-green-500/40 bg-green-500/10" : cn(colors.border, colors.bg)
                )}>
                  <Icon className={cn("h-4 w-4", isSelected ? "text-green-400" : colors.text)} />
                </div>
                <span className={cn(
                  "font-mono text-[9px] uppercase tracking-[2px] px-2 py-0.5 border",
                  isSelected
                    ? "border-green-500/30 text-green-400 bg-green-500/10"
                    : cn(colors.border, colors.text, colors.bg)
                )}>
                  {role.category === "risk-manager" ? "Riesgo" :
                   role.category === "defender"     ? "Defensa" :
                   role.category === "builder"      ? "Ingeniería" :
                   role.category === "attacker"     ? "Ofensivo" : "Learner"}
                </span>
              </div>

              {/* Role name */}
              <div>
                <p className={cn(
                  "font-mono text-sm font-bold leading-tight",
                  isSelected ? "text-white" : "text-zinc-200"
                )}>
                  {role.name}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-zinc-500 leading-snug">
                  {role.description}
                </p>
              </div>

              {/* Attack type chips */}
              <div className="flex flex-wrap gap-1">
                {attacks.map((attack) => (
                  <span
                    key={attack}
                    className={cn(
                      "font-mono text-[9px] px-1.5 py-0.5",
                      isSelected
                        ? "bg-green-500/10 text-green-500/70"
                        : "bg-white/5 text-zinc-600"
                    )}
                  >
                    {attack}
                  </span>
                ))}
              </div>

              {/* Selected indicator */}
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
