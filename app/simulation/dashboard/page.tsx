"use client"

// 1. React/Next.js
import { useEffect, useState } from "react"
import Link from "next/link"

// 2. Internal
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/contexts/auth-context"
import { Navbar } from "@/components/navbar"
import type { UserSkillProfile, SessionSummary } from "@/types/simulation-api"
import type { SkillProfile } from "@/types/simulation"

// ─── Constants ────────────────────────────────────────────────────────────────

const SKILL_LABELS: Record<keyof SkillProfile, string> = {
  speed: "Velocidad",
  methodology: "Metodología",
  riskAssessment: "Evaluación de Riesgo",
  technicalDepth: "Profundidad Técnica",
  communication: "Comunicación",
}

const BADGE_CONFIG = {
  expert:     { label: "Expert",     color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/30" },
  proficient: { label: "Proficient", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30" },
  developing: { label: "Developing", color: "text-zinc-400",  bg: "bg-zinc-500/10",  border: "border-zinc-500/30"  },
} as const

const DIFFICULTY_CONFIG = {
  easy:   { label: "Fácil",   color: "text-green-400", bg: "bg-green-500/10" },
  medium: { label: "Medio",   color: "text-amber-400", bg: "bg-amber-500/10" },
  hard:   { label: "Difícil", color: "text-red-400",   bg: "bg-red-500/10"   },
} as const

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-AR", {
    day:   "2-digit",
    month: "2-digit",
    year:  "numeric",
  })
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

// ─── Skeleton ────────────────────────────────────────────────────────────────

function SkeletonBlock({ className }: { className?: string }): React.ReactElement {
  return <div className={cn("animate-pulse rounded bg-white/5", className)} />
}

function DashboardSkeleton(): React.ReactElement {
  return (
    <div className="space-y-6">
      {/* Welcome row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <SkeletonBlock className="h-8 w-64" />
          <SkeletonBlock className="h-5 w-24" />
        </div>
        <div className="flex gap-3">
          <SkeletonBlock className="h-20 w-28" />
          <SkeletonBlock className="h-20 w-28" />
          <SkeletonBlock className="h-20 w-36" />
        </div>
      </div>
      {/* CTA */}
      <SkeletonBlock className="h-24 w-full" />
      {/* Sessions */}
      <div className="space-y-2">
        <SkeletonBlock className="h-4 w-32" />
        {[...Array(3)].map((_, i) => (
          <SkeletonBlock key={i} className="h-14 w-full" />
        ))}
      </div>
      {/* Nav cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SkeletonBlock className="h-24" />
        <SkeletonBlock className="h-24" />
        <SkeletonBlock className="h-24" />
      </div>
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: string
  sub: string
}

function StatCard({ label, value, sub }: StatCardProps): React.ReactElement {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-white/5 bg-[#0d0d0f] px-4 py-3 min-w-[100px]">
      <span className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">{label}</span>
      <span className="font-mono text-xl text-white leading-none">{value}</span>
      <span className="font-mono text-[11px] text-zinc-500">{sub}</span>
    </div>
  )
}

// ─── Session Row ──────────────────────────────────────────────────────────────

interface SessionRowProps {
  session: SessionSummary
}

function SessionRow({ session }: SessionRowProps): React.ReactElement {
  const diff = DIFFICULTY_CONFIG[session.difficulty]
  const isSuccess = session.outcome === "success"
  const isTimeout = session.outcome === "timeout"
  const scorePercent = session.maxScore > 0
    ? Math.round((session.score / session.maxScore) * 100)
    : 0

  return (
    <div className="flex items-center gap-3 rounded-lg border border-white/5 bg-[#0d0d0f] px-4 py-3 transition-colors hover:border-white/10 hover:bg-white/[0.02]">
      {/* Outcome indicator */}
      <div
        className={cn(
          "flex h-6 w-6 flex-shrink-0 items-center justify-center rounded font-mono text-[11px] font-medium",
          isSuccess
            ? "bg-green-500/10 text-green-400"
            : isTimeout
            ? "bg-amber-500/10 text-amber-400"
            : "bg-red-500/10 text-red-400"
        )}
      >
        {isSuccess ? "+" : isTimeout ? "~" : "x"}
      </div>

      {/* Title + badges */}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-mono text-sm text-zinc-200">
          {session.scenarioTitle}
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-zinc-600 tracking-wide">
            {session.scenarioCategory}
          </span>
          <span
            className={cn(
              "rounded px-1.5 py-0.5 font-mono text-[10px]",
              diff.bg,
              diff.color
            )}
          >
            {diff.label}
          </span>
        </div>
      </div>

      {/* Score + time + date */}
      <div className="flex flex-shrink-0 items-center gap-4 text-right">
        <div className="hidden flex-col items-end sm:flex">
          <span className="font-mono text-xs text-zinc-500">{formatTime(session.timeSec)}</span>
        </div>
        <div className="flex flex-col items-end">
          <span
            className={cn(
              "font-mono text-sm font-medium",
              scorePercent >= 70 ? "text-green-400" : scorePercent >= 40 ? "text-amber-400" : "text-red-400"
            )}
          >
            {session.score} pts
          </span>
          <span className="font-mono text-[10px] text-zinc-600">{scorePercent}%</span>
        </div>
        <div className="hidden flex-col items-end sm:flex">
          <span className="font-mono text-[11px] text-zinc-600">{formatDate(session.createdAt)}</span>
        </div>
      </div>
    </div>
  )
}

// ─── Nav Card ─────────────────────────────────────────────────────────────────

interface NavCardProps {
  href: string
  label: string
  description: string
  tag?: string
}

function NavCard({ href, label, description, tag }: NavCardProps): React.ReactElement {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-2 rounded-lg border border-white/5 bg-[#0d0d0f] p-4 transition-colors hover:border-green-500/20 hover:bg-green-500/[0.03]"
    >
      {tag && (
        <span className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">{tag}</span>
      )}
      <span className="font-mono text-sm text-white transition-colors group-hover:text-green-400">
        {label}
      </span>
      <span className="font-sans text-xs text-zinc-500">{description}</span>
      <span className="font-mono text-[11px] text-zinc-700 transition-colors group-hover:text-green-500/60">
        abrir &rarr;
      </span>
    </Link>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SimulationDashboardPage(): React.ReactElement {
  const { user } = useAuth()

  const [profile, setProfile] = useState<UserSkillProfile | null>(null)
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load(): Promise<void> {
      try {
        const [profileRes, sessionsRes] = await Promise.all([
          fetch("/api/simulation/profile"),
          fetch("/api/simulation/sessions?limit=5"),
        ])

        if (profileRes.ok) {
          const json: { data?: UserSkillProfile } = await profileRes.json()
          if (json.data) setProfile(json.data)
        }

        if (sessionsRes.ok) {
          const json: { data?: { sessions: SessionSummary[] } } = await sessionsRes.json()
          if (json.data?.sessions) setSessions(json.data.sessions)
        }
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const displayName = user?.email?.split("@")[0] ?? "Operador"
  const hasActivity = profile !== null && profile.totalSessions > 0

  const badge = hasActivity
    ? BADGE_CONFIG[profile.highestBadge]
    : null

  return (
    <div className="min-h-screen bg-[#060608]">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        {loading ? (
          <DashboardSkeleton />
        ) : (
          <div className="space-y-8">

            {/* ── Section 1: Welcome + Quick Stats ── */}
            <section>
              {hasActivity ? (
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  {/* Identity */}
                  <div className="flex flex-col gap-2">
                    <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
                      Operador activo
                    </p>
                    <h1 className="font-mono text-2xl text-white leading-tight">
                      {displayName}
                    </h1>
                    {badge && (
                      <span
                        className={cn(
                          "inline-flex w-fit items-center rounded border px-2 py-0.5 font-mono text-[11px]",
                          badge.color,
                          badge.bg,
                          badge.border
                        )}
                      >
                        {badge.label}
                      </span>
                    )}
                  </div>

                  {/* Stat cards */}
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <StatCard
                      label="Sesiones"
                      value={String(profile.totalSessions)}
                      sub="totales"
                    />
                    <StatCard
                      label="Escenarios"
                      value={String(profile.uniqueScenarios)}
                      sub="únicos"
                    />
                    <StatCard
                      label="Skill dominante"
                      value={Math.round(profile.current[profile.dominantSkill]).toString()}
                      sub={SKILL_LABELS[profile.dominantSkill]}
                    />
                  </div>
                </div>
              ) : (
                /* Empty state: no sessions yet */
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-2">
                    <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
                      Operador
                    </p>
                    <h1 className="font-mono text-2xl text-white leading-tight">
                      {displayName}
                    </h1>
                    <p className="font-sans text-sm text-zinc-500">
                      Sin sesiones registradas. Completá tu primer challenge para ver tu perfil.
                    </p>
                  </div>
                  <Link
                    href="/simulation/create"
                    className="inline-flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-2.5 font-mono text-sm text-green-400 transition-colors hover:bg-green-500/15 hover:text-green-300"
                  >
                    Iniciar primer challenge &rarr;
                  </Link>
                </div>
              )}
            </section>

            {/* ── Section 2: Primary CTA ── */}
            <section>
              <div
                className="flex flex-col gap-4 rounded-lg border border-green-500/20 bg-[#0d0d0f] p-5 sm:flex-row sm:items-center sm:justify-between"
                style={{ boxShadow: "0 0 40px rgba(34,197,94,0.04) inset" }}
              >
                <div className="flex flex-col gap-1">
                  <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
                    Simulacion
                  </p>
                  <h2 className="font-mono text-base text-white">Nuevo Challenge</h2>
                  <p className="font-sans text-sm text-zinc-500">
                    Genera un escenario de IR personalizado con IA.
                  </p>
                </div>
                <Link
                  href="/simulation/create"
                  className="flex-shrink-0 rounded-lg border border-green-500/30 bg-green-500/10 px-5 py-2.5 font-mono text-sm text-green-400 transition-colors hover:bg-green-500/15 hover:text-green-300"
                >
                  Simular &rarr;
                </Link>
              </div>
            </section>

            {/* ── Section 3: Recent Sessions ── */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
                  Ultimas sesiones
                </p>
                {sessions.length > 0 && (
                  <Link
                    href="/simulation/profile"
                    className="font-mono text-[11px] text-zinc-600 transition-colors hover:text-zinc-400"
                  >
                    ver todas &rarr;
                  </Link>
                )}
              </div>

              {sessions.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {sessions.map((s) => (
                    <SessionRow key={s.id} session={s} />
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-white/5 bg-[#0d0d0f] px-4 py-8 text-center">
                  <p className="font-mono text-sm text-zinc-600">
                    No hay sesiones registradas.
                  </p>
                  <p className="mt-1 font-sans text-xs text-zinc-700">
                    Completá tu primer challenge para ver resultados.
                  </p>
                </div>
              )}
            </section>

            {/* ── Section 4: Quick Navigation ── */}
            <section className="flex flex-col gap-3">
              <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
                Accesos rapidos
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <NavCard
                  href="/simulation/library"
                  tag="Escenarios"
                  label="Library"
                  description="Explorá escenarios disponibles y filtrá por dificultad o categoría."
                />
                <NavCard
                  href="/simulation/profile"
                  tag="Habilidades"
                  label="Skill Profile"
                  description="Revisá tu evolución, métricas de rendimiento y comparativas."
                />
                <NavCard
                  href="/simulation/tutorial"
                  tag="Onboarding"
                  label="Tutorial"
                  description="Aprendé jugando con un escenario guiado paso a paso."
                />
              </div>
            </section>

          </div>
        )}
      </main>
    </div>
  )
}
