"use client"

import { cn } from "@/lib/utils"

interface ObjectiveOption {
  id: string
  label: string
  description: string
  tag: string
  tagColor: string
}

const OBJECTIVES: ObjectiveOption[] = [
  {
    id:          "Ransomware Attack",
    label:       "Ransomware Attack",
    description: "Cifrado de archivos, negociación, recuperación y forensics",
    tag:         "Alta frecuencia",
    tagColor:    "text-red-400 border-red-500/30 bg-red-500/8",
  },
  {
    id:          "Data Breach",
    label:       "Data Breach",
    description: "Exfiltración de datos, notificación regulatoria, contenimiento",
    tag:         "Regulatorio",
    tagColor:    "text-orange-400 border-orange-500/30 bg-orange-500/8",
  },
  {
    id:          "API Compromise",
    label:       "API Compromise",
    description: "Inyección, auth bypass, rate limit abuse, exfiltración via API",
    tag:         "Dev Stack",
    tagColor:    "text-blue-400 border-blue-500/30 bg-blue-500/8",
  },
  {
    id:          "Cloud Misconfiguration",
    label:       "Cloud Misconfiguration",
    description: "IAM overprivileged, buckets expuestos, metadata service abuse",
    tag:         "Infraestructura",
    tagColor:    "text-cyan-400 border-cyan-500/30 bg-cyan-500/8",
  },
  {
    id:          "Supply Chain Attack",
    label:       "Supply Chain Attack",
    description: "Dependencias maliciosas, CI/CD compromise, typosquatting",
    tag:         "Crítico",
    tagColor:    "text-purple-400 border-purple-500/30 bg-purple-500/8",
  },
  {
    id:          "Phishing / BEC",
    label:       "Phishing / BEC",
    description: "Social engineering, business email compromise, credential harvest",
    tag:         "Social Eng.",
    tagColor:    "text-yellow-400 border-yellow-500/30 bg-yellow-500/8",
  },
]

interface StepObjectiveProps {
  selected: string | undefined
  onSelect: (topic: string) => void
}

export function StepObjective({ selected, onSelect }: StepObjectiveProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-mono text-2xl font-bold tracking-tight text-white">
          ¿Qué querés practicar hoy?
        </h2>
        <p className="mt-1.5 font-mono text-xs text-zinc-500">
          Determina tu primer escenario generado por IA. Podés cambiar el tema en cualquier challenge.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {OBJECTIVES.map((obj) => {
          const isSelected = selected === obj.id

          return (
            <button
              key={obj.id}
              type="button"
              onClick={() => onSelect(obj.id)}
              className={cn(
                "relative flex flex-col gap-3 p-4 text-left",
                "border transition-all duration-200",
                isSelected
                  ? "border-green-500 bg-green-500/[0.06]"
                  : "border-white/[0.07] bg-white/[0.015] hover:border-green-500/30 hover:bg-green-500/[0.03]"
              )}
            >
              {/* Tag */}
              <span className={cn(
                "self-start font-mono text-[9px] uppercase tracking-[2px] px-1.5 py-0.5 border",
                isSelected
                  ? "border-green-500/30 text-green-400 bg-green-500/10"
                  : obj.tagColor
              )}>
                {obj.tag}
              </span>

              {/* Label */}
              <div>
                <p className={cn(
                  "font-mono text-sm font-bold leading-tight",
                  isSelected ? "text-white" : "text-zinc-200"
                )}>
                  {obj.label}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-zinc-500 leading-snug">
                  {obj.description}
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
