"use client"

/**
 * Simulation Dashboard — Main hub after login/onboarding.
 *
 * Sections:
 * 1. Welcome + profile summary + stats
 * 2. Recommended challenges from catalog (based on onboarding profile)
 * 3. Custom generation CTA (locked for free users)
 * 4. Recent sessions
 * 5. Quick navigation
 */

// 1. React/Next.js
import { useEffect, useState } from "react"
import Link from "next/link"

// 2. Internal
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/contexts/auth-context"
import { useSubscription } from "@/hooks/use-subscription"
import { Navbar } from "@/components/navbar"
import { RecommendedChallenges } from "@/components/dashboard/recommended-challenges"
import { CustomGenerationCta } from "@/components/dashboard/custom-generation-cta"
import { PendingAssignments } from "@/components/team/pending-assignments"
import type { UserSkillProfile, SessionSummary } from "@/types/simulation-api"
import type { SkillProfile } from "@/types/simulation"
import type { CatalogChallenge } from "@/types/catalog"
import type { OnboardingProfile } from "@/types/onboarding"

// ─── Constants ────────────────────────────────────────────────────────────────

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
  expert:     { label: "Expert",     color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/30" },
  proficient: { label: "Proficient", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30" },
  developing: { label: "Developing", color: "text-zinc-400",  bg: "bg-zinc-500/10",  border: "border-zinc-500/30"  },
} as const

const DIFFICULTY_CONFIG = {
  easy:   { label: "Fácil",   color: "text-green-400", bg: "bg-green-500/10" },
  medium: { label: "Medio",   color: "text-amber-400", bg: "bg-amber-500/10" },
  hard:   { label: "Difícil", color: "text-red-400",   bg: "bg-red-500/10"   },
} as const

const ROLE_LABELS: Record<string, string> = {
  "soc-analyst":       "SOC Analyst",
  "security-engineer": "Security Engineer",
  devsecops:           "DevSecOps / AppSec",
  "red-team":          "Red Team",
  ciso:                "CISO / Risk Manager",
  learner:             "Learner",
  // Legacy values (pre-migration)
  defender:            "Blue Team",
  attacker:            "Red Team",
  builder:             "DevSecOps",
  "risk-manager":      "Risk Manager",
  consultant: "Consultor",
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-AR", {
    day: "2-digit", month: "2-digit", year: "numeric",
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <SkeletonBlock className="h-8 w-64" />
          <SkeletonBlock className="h-5 w-48" />
        </div>
        <div className="flex gap-3">
          <SkeletonBlock className="h-20 w-28" />
          <SkeletonBlock className="h-20 w-28" />
          <SkeletonBlock className="h-20 w-36" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <SkeletonBlock key={i} className="h-48" />
        ))}
      </div>
      <SkeletonBlock className="h-24 w-full" />
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

interface StatCardProps { label: string; value: string; sub: string }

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

function SessionRow({ session }: { session: SessionSummary }): React.ReactElement {
  const diff = DIFFICULTY_CONFIG[session.difficulty]
  const isSuccess = session.outcome === "success"
  const isTimeout = session.outcome === "timeout"
  const scorePercent = session.maxScore > 0
    ? Math.round((session.score / session.maxScore) * 100) : 0

  return (
    <div className="flex items-center gap-3 rounded-lg border border-white/5 bg-[#0d0d0f] px-4 py-3 transition-colors hover:border-white/10 hover:bg-white/[0.02]">
      <div className={cn(
        "flex h-6 w-6 flex-shrink-0 items-center justify-center rounded font-mono text-[11px] font-medium",
        isSuccess ? "bg-green-500/10 text-green-400"
          : isTimeout ? "bg-amber-500/10 text-amber-400"
          : "bg-red-500/10 text-red-400"
      )}>
        {isSuccess ? "+" : isTimeout ? "~" : "x"}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-mono text-sm text-zinc-200">{session.scenarioTitle}</span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-zinc-600 tracking-wide">{session.scenarioCategory}</span>
          <span className={cn("rounded px-1.5 py-0.5 font-mono text-[10px]", diff.bg, diff.color)}>{diff.label}</span>
        </div>
      </div>
      <div className="flex flex-shrink-0 items-center gap-4 text-right">
        <div className="hidden flex-col items-end sm:flex">
          <span className="font-mono text-xs text-zinc-500">{formatTime(session.timeSec)}</span>
        </div>
        <div className="flex flex-col items-end">
          <span className={cn(
            "font-mono text-sm font-medium",
            scorePercent >= 70 ? "text-green-400" : scorePercent >= 40 ? "text-amber-400" : "text-red-400"
          )}>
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

function NavCard({ href, label, description, tag }: {
  href: string; label: string; description: string; tag?: string
}): React.ReactElement {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-2 rounded-lg border border-white/5 bg-[#0d0d0f] p-4 transition-colors hover:border-green-500/20 hover:bg-green-500/[0.03]"
    >
      {tag && <span className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">{tag}</span>}
      <span className="font-mono text-sm text-white transition-colors group-hover:text-green-400">{label}</span>
      <span className="font-sans text-xs text-zinc-500">{description}</span>
      <span className="font-mono text-[11px] text-zinc-700 transition-colors group-hover:text-green-500/60">abrir &rarr;</span>
    </Link>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SimulationDashboardPage(): React.ReactElement {
  const { user } = useAuth()

  const [skillProfile, setSkillProfile] = useState<UserSkillProfile | null>(null)
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [catalog, setCatalog] = useState<CatalogChallenge[]>([])
  const [onboardingProfile, setOnboardingProfile] = useState<OnboardingProfile | null>(null)
  const { subscription } = useSubscription()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load(): Promise<void> {
      try {
        const [profileRes, sessionsRes, catalogRes, onboardingRes] = await Promise.all([
          fetch("/api/simulation/profile"),
          fetch("/api/simulation/sessions?limit=5"),
          fetch("/api/catalog?limit=6"),
          fetch("/api/onboarding"),
        ])

        if (profileRes.ok) {
          const json = await profileRes.json() as { data?: UserSkillProfile }
          if (json.data) setSkillProfile(json.data)
        }

        if (sessionsRes.ok) {
          const json = await sessionsRes.json() as { data?: { sessions: SessionSummary[] } }
          if (json.data?.sessions) setSessions(json.data.sessions)
        }

        if (catalogRes.ok) {
          const json = await catalogRes.json() as { data?: { challenges: CatalogChallenge[] } }
          if (json.data?.challenges) setCatalog(json.data.challenges)
        }

        if (onboardingRes.ok) {
          const json = await onboardingRes.json() as { data?: OnboardingProfile | null }
          if (json.data) setOnboardingProfile(json.data)
        }
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  // Refine catalog recommendations when profile is available
  useEffect(() => {
    if (!onboardingProfile) return

    const params = new URLSearchParams({ limit: "6" })
    if (onboardingProfile.stack.length > 0) {
      params.set("stack", onboardingProfile.stack[0])
    }
    if (onboardingProfile.roleId) {
      params.set("role", onboardingProfile.roleId)
    }

    fetch(`/api/catalog?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { data?: { challenges: CatalogChallenge[] } } | null) => {
        if (json?.data?.challenges && json.data.challenges.length > 0) {
          setCatalog(json.data.challenges)
        }
      })
      .catch(() => { /* keep generic catalog on error */ })
  }, [onboardingProfile])

  const displayName = user?.email?.split("@")[0] ?? "Operador"
  const hasActivity = skillProfile !== null && skillProfile.totalSessions > 0
  const badge = hasActivity ? BADGE_CONFIG[skillProfile.highestBadge] : null

  // Build profile label for recommendations
  const profileLabel = onboardingProfile
    ? [
        ROLE_LABELS[onboardingProfile.roleId] ?? onboardingProfile.roleId,
        onboardingProfile.stack.length > 0
          ? onboardingProfile.stack.slice(0, 3).join(", ").toUpperCase()
          : null,
      ].filter(Boolean).join(" · ")
    : undefined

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
                  <div className="flex flex-col gap-2">
                    <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">Operador activo</p>
                    <h1 className="font-mono text-2xl text-white leading-tight">{displayName}</h1>
                    <div className="flex items-center gap-2">
                      {badge && (
                        <span className={cn(
                          "inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px]",
                          badge.color, badge.bg, badge.border
                        )}>
                          {badge.label}
                        </span>
                      )}
                      {onboardingProfile && (
                        <span className="font-mono text-[11px] text-zinc-600">
                          {ROLE_LABELS[onboardingProfile.roleId] ?? onboardingProfile.roleId}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <StatCard label="Sesiones" value={String(skillProfile.totalSessions)} sub="totales" />
                    <StatCard label="Escenarios" value={String(skillProfile.uniqueScenarios)} sub="únicos" />
                    <StatCard
                      label="Skill dominante"
                      value={Math.round(skillProfile.current[skillProfile.dominantSkill] ?? 0).toString()}
                      sub={SKILL_LABELS[skillProfile.dominantSkill]}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-2">
                    <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">Operador</p>
                    <h1 className="font-mono text-2xl text-white leading-tight">{displayName}</h1>
                    {onboardingProfile ? (
                      <p className="text-sm text-zinc-500">
                        {ROLE_LABELS[onboardingProfile.roleId] ?? onboardingProfile.roleId} · {onboardingProfile.defaultDifficulty}
                      </p>
                    ) : (
                      <p className="text-sm text-zinc-500">
                        Completá tu primer challenge para ver tu perfil.
                      </p>
                    )}
                  </div>
                  {!onboardingProfile && (
                    <Link
                      href="/onboarding"
                      className="inline-flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-2.5 font-mono text-sm text-green-400 transition-colors hover:bg-green-500/15"
                    >
                      Configurar perfil &rarr;
                    </Link>
                  )}
                </div>
              )}
            </section>

            {/* ── Section 2: Pending Team Assignments ── */}
            <PendingAssignments />

            {/* ── Section 3: Recommended Challenges from Catalog ── */}
            {catalog.length > 0 && (
              <RecommendedChallenges
                challenges={catalog}
                profileLabel={profileLabel}
              />
            )}

            {/* ── Section 4: Custom Generation CTA ── */}
            <CustomGenerationCta
              tier={(subscription?.tier ?? "free") as "free" | "pro" | "team"}
              generationsUsed={subscription?.generationsUsed ?? 0}
              generationsLimit={subscription?.generationsLimit ?? 1}
            />

            {/* ── Section 5: Recent Sessions ── */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">Últimas sesiones</p>
                {sessions.length > 0 && (
                  <Link href="/simulation/profile" className="font-mono text-[11px] text-zinc-600 transition-colors hover:text-zinc-400">
                    ver todas &rarr;
                  </Link>
                )}
              </div>
              {sessions.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {sessions.map((s) => <SessionRow key={s.id} session={s} />)}
                </div>
              ) : (
                <div className="rounded-lg border border-white/5 bg-[#0d0d0f] px-4 py-8 text-center">
                  <p className="font-mono text-sm text-zinc-600">No hay sesiones registradas.</p>
                  <p className="mt-1 text-xs text-zinc-700">Elegí un challenge de arriba para empezar.</p>
                </div>
              )}
            </section>

            {/* ── Section 6: Quick Navigation ── */}
            <section className="flex flex-col gap-3">
              <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">Accesos rápidos</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <NavCard href="/simulation/library" tag="Catálogo" label="Library" description="Explorá todos los challenges por categoría y dificultad." />
                <NavCard href="/simulation/profile" tag="Habilidades" label="Skill Profile" description="Tu evolución, métricas y comparativas." />
                <NavCard href="/news" tag="Intel" label="Noticias" description="Últimas amenazas y CVEs del mundo real." />
                <NavCard href="/billing" tag="Plan" label="Billing" description="Gestioná tu plan y método de pago." />
              </div>
            </section>

          </div>
        )}
      </main>
    </div>
  )
}
