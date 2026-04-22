"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"
import { SkillRadar } from "@/components/simulation/skill-radar"
import type { UserSkillProfile, SessionSummary } from "@/types/simulation-api"
import type { SkillProfile } from "@/types/simulation"

// ─── Constants ───────────────────────────────────────────────────────────────

const SKILL_LABELS: Record<keyof SkillProfile, string> = {
  speed: "Velocidad",
  methodology: "Metodología",
  riskAssessment: "Evaluación de Riesgo",
  technicalDepth: "Profundidad Técnica",
  communication: "Comunicación",
  correctness: "Corrección de Ataque",
  pressureResilience: "Resiliencia bajo Presión",
}

const BADGE_CONFIG = {
  expert: { label: "Expert", color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/30", glow: "rgba(34,197,94,0.2)" },
  proficient: { label: "Proficient", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30", glow: "rgba(245,158,11,0.15)" },
  developing: { label: "Developing", color: "text-zinc-400", bg: "bg-zinc-500/10", border: "border-zinc-500/30", glow: "rgba(161,161,170,0.1)" },
} as const

// ─── Component ───────────────────────────────────────────────────────────────

export default function SimulationProfilePage(): React.ReactElement {
  const [profile, setProfile] = useState<UserSkillProfile | null>(null)
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load(): Promise<void> {
      try {
        const [profileRes, sessionsRes] = await Promise.all([
          fetch("/api/simulation/profile"),
          fetch("/api/simulation/sessions?limit=20"),
        ])

        if (profileRes.ok) {
          const profileData = await profileRes.json()
          if (profileData.data) setProfile(profileData.data)
        }

        if (sessionsRes.ok) {
          const sessionsData = await sessionsRes.json()
          if (sessionsData.data?.sessions) setSessions(sessionsData.data.sessions)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error cargando perfil")
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060608] flex items-center justify-center">
        <div className="font-mono text-sm text-zinc-500 animate-pulse">Cargando perfil...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#060608] flex items-center justify-center">
        <div className="font-mono text-sm text-red-400">{error}</div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#060608] flex flex-col items-center justify-center gap-6">
        <p className="font-mono text-sm text-zinc-500">No hay sesiones registradas todavía.</p>
        <Link
          href="/simulation/create"
          className="font-mono text-sm text-green-400 border border-green-500/30 rounded-sm px-5 py-2 hover:bg-green-500/10 transition-colors"
        >
          Crear primer challenge
        </Link>
      </div>
    )
  }

  const badge = BADGE_CONFIG[profile.highestBadge]

  return (
    <div
      className="min-h-screen w-full bg-[#060608] overflow-y-auto"
      style={{
        backgroundImage: "radial-gradient(ellipse at 10% 10%, rgba(34,197,94,0.04) 0%, transparent 50%)",
      }}
    >
      <div className="max-w-4xl mx-auto px-6 py-12 flex flex-col gap-12">

        {/* Header */}
        <header className="flex flex-col gap-2">
          <p className="font-mono text-[10px] text-zinc-600 tracking-[3px] uppercase">
            Skill Profile
          </p>
          <h1 className="font-mono text-3xl font-bold text-zinc-100">
            Tu perfil de habilidades
          </h1>
          <div className="flex items-center gap-4 mt-2">
            <div
              className={cn("rounded-full border px-5 py-1.5", badge.bg, badge.border)}
              style={{ boxShadow: `0 0 20px ${badge.glow}` }}
            >
              <span className={cn("font-mono text-lg font-semibold", badge.color)}>
                {badge.label}
              </span>
            </div>
            <span className="font-mono text-xs text-zinc-500">
              {profile.totalSessions} {profile.totalSessions === 1 ? "sesión" : "sesiones"} · {profile.uniqueScenarios} {profile.uniqueScenarios === 1 ? "escenario" : "escenarios"}
            </span>
          </div>
        </header>

        {/* Current Skill Radar */}
        <section className="border-l-2 border-green-500/30 pl-6 flex flex-col gap-4">
          <h2 className="font-mono text-[11px] text-zinc-500 tracking-[3px] uppercase">
            Habilidades actuales
          </h2>
          <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-6">
            <SkillRadar profile={profile.current} />
          </div>
        </section>

        {/* Skill Evolution (delta) */}
        {profile.delta && (
          <section className="border-l-2 border-green-500/30 pl-6 flex flex-col gap-4">
            <h2 className="font-mono text-[11px] text-zinc-500 tracking-[3px] uppercase">
              Evolución desde tu primera sesión
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {(Object.keys(profile.current) as (keyof SkillProfile)[]).map((key) => {
                const d = profile.delta?.[key] ?? 0
                const isPositive = d > 0
                return (
                  <div key={key} className="bg-[#0d0d0f] border border-white/5 rounded-sm p-4 flex flex-col gap-1">
                    <span className="font-mono text-[10px] text-zinc-600 uppercase tracking-wider">
                      {SKILL_LABELS[key]}
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xl font-bold text-zinc-100">
                        {profile.current[key]}
                      </span>
                      <span className={cn(
                        "font-mono text-xs font-medium",
                        isPositive ? "text-green-400" : d < 0 ? "text-red-400" : "text-zinc-500"
                      )}>
                        {isPositive ? "+" : ""}{d}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Strengths & Weaknesses */}
        <section className="border-l-2 border-green-500/30 pl-6 flex flex-col gap-4">
          <h2 className="font-mono text-[11px] text-zinc-500 tracking-[3px] uppercase">
            Diagnóstico
          </h2>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 bg-[#0d0d0f] border border-green-500/10 rounded-sm p-4">
              <span className="text-green-400 text-sm">▲</span>
              <span className="font-mono text-[10px] text-zinc-600 ml-2 uppercase tracking-wider">
                Fortaleza
              </span>
              <p className="font-mono text-sm text-green-400 mt-1 font-medium">
                {SKILL_LABELS[profile.dominantSkill]}
              </p>
              <p className="font-mono text-[10px] text-zinc-600 mt-0.5">
                Score: {profile.current[profile.dominantSkill]}
              </p>
            </div>
            <div className="flex-1 bg-[#0d0d0f] border border-amber-500/10 rounded-sm p-4">
              <span className="text-amber-400 text-sm">△</span>
              <span className="font-mono text-[10px] text-zinc-600 ml-2 uppercase tracking-wider">
                Oportunidad
              </span>
              <p className="font-mono text-sm text-zinc-300 mt-1">
                {SKILL_LABELS[profile.weakestSkill]}
              </p>
              <p className="font-mono text-[10px] text-zinc-600 mt-0.5">
                Score: {profile.current[profile.weakestSkill]}
              </p>
            </div>
          </div>
        </section>

        {/* Session History */}
        {sessions.length > 0 && (
          <section className="border-l-2 border-green-500/30 pl-6 flex flex-col gap-4">
            <h2 className="font-mono text-[11px] text-zinc-500 tracking-[3px] uppercase">
              Historial de sesiones
            </h2>
            <div className="flex flex-col gap-2">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="bg-[#0d0d0f] border border-white/5 rounded-sm px-4 py-3 flex items-center justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs text-zinc-200 truncate">{s.scenarioTitle}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="font-mono text-[10px] text-zinc-500">{s.scenarioCategory}</span>
                      <span className={cn(
                        "font-mono text-[10px] px-1.5 py-0.5 rounded",
                        s.difficulty === "hard" ? "text-red-400 bg-red-500/10" :
                        s.difficulty === "medium" ? "text-amber-400 bg-amber-500/10" :
                        "text-green-400 bg-green-500/10"
                      )}>
                        {s.difficulty}
                      </span>
                      <span className={cn(
                        "font-mono text-[10px]",
                        s.outcome === "success" ? "text-green-400" : "text-red-400"
                      )}>
                        {s.outcome === "success" ? "✓" : "✗"} {s.outcome}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <span className="font-mono text-sm text-zinc-200 tabular-nums">{s.score} pts</span>
                    <span className="font-mono text-[10px] text-zinc-600">
                      {new Date(s.createdAt).toLocaleDateString("es-AR", { day: "2-digit", month: "short" })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CTA */}
        <footer className="flex items-center gap-3 pt-2 pb-4">
          <Link
            href="/simulation/create"
            className={cn(
              "inline-flex items-center gap-2 px-5 py-2.5",
              "font-mono text-sm text-zinc-100",
              "border border-green-500/40 rounded-sm",
              "bg-green-500/10",
              "transition-all duration-200",
              "hover:bg-green-500/20 hover:border-green-500/70",
              "hover:shadow-[0_0_16px_rgba(34,197,94,0.15)]"
            )}
          >
            Nuevo challenge
          </Link>
        </footer>
      </div>
    </div>
  )
}
