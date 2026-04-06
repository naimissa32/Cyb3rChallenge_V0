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
}

// 5. Component
export function SkillRadar({ profile }: SkillRadarProps) {
  const data: RadarDataPoint[] = useMemo(
    () => [
      { axis: "Velocidad", value: profile.speed },
      { axis: "Metodología", value: profile.methodology },
      { axis: "Evaluación de Riesgo", value: profile.riskAssessment },
      { axis: "Profundidad Técnica", value: profile.technicalDepth },
      { axis: "Comunicación", value: profile.communication },
    ],
    [profile]
  )

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data} cx="50%" cy="50%" outerRadius="75%">
        <PolarGrid stroke="#3f3f46" />
        <PolarAngleAxis
          dataKey="axis"
          tick={{ fill: "#d4d4d8", fontSize: 12, fontFamily: "var(--font-mono)" }}
        />
        <Radar
          dataKey="value"
          stroke="#22c55e"
          fill="#22c55e"
          fillOpacity={0.3}
          strokeWidth={2}
        />
      </RadarChart>
    </ResponsiveContainer>
  )
}
