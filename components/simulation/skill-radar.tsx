"use client"

// 1. React/Next.js imports
import { useMemo } from "react"

// 2. Third-party imports
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
} from "recharts"

// 3. Internal imports
import type { SkillProfile } from "@/types/simulation"

// 4. Types
interface SkillRadarProps {
  profile: SkillProfile
}

interface RadarDataPoint {
  axis: string
  value: number
  raw: number
}

function getContextLabel(value: number): string {
  if (value >= 80) return "Excelente"
  if (value >= 60) return "Bueno"
  if (value >= 40) return "En desarrollo"
  if (value >= 20) return "Incipiente"
  return "Por explorar"
}

const SKILL_META: { key: keyof SkillProfile; label: string }[] = [
  { key: "speed", label: "Velocidad" },
  { key: "methodology", label: "Metodología" },
  { key: "riskAssessment", label: "Eval. Riesgo" },
  { key: "technicalDepth", label: "Prof. Técnica" },
  { key: "communication", label: "Comunicación" },
]

// 5. Component
export function SkillRadar({ profile }: SkillRadarProps): React.ReactElement {
  const data: RadarDataPoint[] = useMemo(
    () =>
      SKILL_META.map(({ key, label }) => {
        const raw = profile[key] ?? 0
        return {
          axis: label,
          // Min baseline of 10 so the shape always has visible area
          value: Math.max(raw, 10),
          raw,
        }
      }),
    [profile]
  )

  return (
    <div className="flex flex-col gap-4">
      <ResponsiveContainer width="100%" height={300}>
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="70%">
          <PolarGrid stroke="#27272a" strokeWidth={0.5} />
          <PolarAngleAxis
            dataKey="axis"
            tick={{ fill: "#a1a1aa", fontSize: 11, fontFamily: "var(--font-mono)" }}
          />
          <Radar
            dataKey="value"
            stroke="#22c55e"
            fill="#22c55e"
            fillOpacity={0.2}
            strokeWidth={2.5}
            dot={{ r: 3, fill: "#22c55e", strokeWidth: 0 }}
          />
        </RadarChart>
      </ResponsiveContainer>

      {/* Contextual skill labels instead of raw numbers */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 justify-items-start px-2">
        {SKILL_META.map(({ key, label }) => {
          const val = profile[key] ?? 0
          const contextLabel = getContextLabel(val)
          return (
            <div key={key} className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-zinc-500 w-24 shrink-0 truncate">
                {label}
              </span>
              <span className="font-mono text-xs text-zinc-300">
                {contextLabel}
              </span>
              <span className="font-mono text-[10px] text-zinc-600">
                ({val})
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
