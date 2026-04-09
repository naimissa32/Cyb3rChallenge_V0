"use client"

import { cn } from "@/lib/utils"
import type { TechStack, StackOption } from "@/types/onboarding"

const STACK_OPTIONS: StackOption[] = [
  { id: "aws", label: "AWS" },
  { id: "gcp", label: "GCP" },
  { id: "azure", label: "Azure" },
  { id: "kubernetes", label: "Kubernetes" },
  { id: "docker", label: "Docker" },
  { id: "linux", label: "Linux" },
  { id: "windows-ad", label: "Windows / AD" },
  { id: "terraform", label: "Terraform / IaC" },
  { id: "github-gitlab", label: "GitHub / GitLab" },
  { id: "splunk-siem", label: "Splunk / SIEM" },
  { id: "crowdstrike-edr", label: "CrowdStrike / EDR" },
  { id: "on-premise", label: "On-premise" },
]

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
        <p className="mt-1 text-sm text-muted-foreground">
          Seleccioná todas las que apliquen. Prioriza noticias y challenges relevantes para vos.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STACK_OPTIONS.map((option) => {
          const isSelected = selected.includes(option.id)

          return (
            <button
              key={option.id}
              onClick={() => onToggle(option.id)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-sm transition-all duration-200",
                "hover:border-green-500/40 hover:bg-green-500/5",
                isSelected
                  ? "border-green-500 bg-green-500/10 text-green-400"
                  : "border-border bg-card text-muted-foreground"
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      <p className="text-xs text-muted-foreground/60">
        Sin selección → las sugerencias serán generales
      </p>
    </div>
  )
}
