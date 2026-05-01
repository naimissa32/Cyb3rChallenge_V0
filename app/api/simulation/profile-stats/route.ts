/**
 * GET /api/simulation/profile-stats
 *
 * Returns aggregated performance metrics grouped by role.
 * Used by /simulation/profile to show per-role history.
 *
 * Response shape:
 * {
 *   profiles: {
 *     roleId: string
 *     roleName: string
 *     sessions: number
 *     avgMetrics: { speed, methodology, riskAssess, techDepth, communication }
 *     weakAreas: string[]   // metrics below 50
 *   }[]
 *   currentProfile: { roleId, roleName, contextId, experienceLevel, preferredFormat, stack[] } | null
 * }
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/db/client"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
import { createClient } from "@/lib/supabase/server"
import { ROLE_CATALOG } from "@/lib/onboarding/role-catalog"

async function getUserId(): Promise<string | null> {
  try {
    const supabase = await createClient()
    if (!supabase) return null
    const { data: { user } } = await supabase.auth.getUser()
    return user?.id ?? null
  } catch {
    return null
  }
}

const METRIC_KEYS = ["speed", "methodology", "riskAssess", "techDepth", "communication"] as const
type MetricKey = (typeof METRIC_KEYS)[number]

const METRIC_LABELS: Record<MetricKey, string> = {
  speed:         "Velocidad",
  methodology:   "Metodología",
  riskAssess:    "Evaluación de Riesgo",
  techDepth:     "Profundidad Técnica",
  communication: "Comunicación",
}

export async function GET(): Promise<NextResponse> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
        { status: 401 }
      )
    }

    // Fetch user profile + all sessions in parallel
    const [userProfile, sessions] = await Promise.all([
      prisma.userProfile.findUnique({
        where: { userId },
        select: {
          roleId: true,
          contextId: true,
          experienceLevel: true,
          preferredFormat: true,
          role: { select: { id: true, name: true } },
          context: { select: { id: true, label: true } },
          stacks: { select: { stackId: true } },
        },
      }),
      prisma.simulationSession.findMany({
        where: { userId },
        select: {
          roleId: true,
          speed: true,
          methodology: true,
          riskAssess: true,
          techDepth: true,
          communication: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    ])

    // Group sessions by roleId
    const grouped: Map<string, { speed: number; methodology: number; riskAssess: number; techDepth: number; communication: number }[]> = new Map()

    for (const s of sessions) {
      const key = s.roleId ?? "__unknown__"
      if (!grouped.has(key)) grouped.set(key, [])
      grouped.get(key)!.push({
        speed: s.speed,
        methodology: s.methodology,
        riskAssess: s.riskAssess,
        techDepth: s.techDepth,
        communication: s.communication,
      })
    }

    // Build per-role stats
    const profiles = Array.from(grouped.entries())
      .filter(([key]) => key !== "__unknown__")
      .map(([roleId, roleSessions]) => {
        const n = roleSessions.length
        const avgMetrics = Object.fromEntries(
          METRIC_KEYS.map((k) => [
            k,
            Math.round(roleSessions.reduce((sum, s) => sum + s[k], 0) / n),
          ])
        ) as Record<MetricKey, number>

        const weakAreas = METRIC_KEYS
          .filter((k) => avgMetrics[k] < 50)
          .map((k) => METRIC_LABELS[k])

        const catalogRole = ROLE_CATALOG[roleId]

        return {
          roleId,
          roleName: catalogRole?.name ?? roleId,
          sessions: n,
          avgMetrics,
          weakAreas,
        }
      })
      // Sort: current profile first, then by session count
      .sort((a, b) => {
        if (a.roleId === userProfile?.roleId) return -1
        if (b.roleId === userProfile?.roleId) return 1
        return b.sessions - a.sessions
      })

    const currentProfile = userProfile
      ? {
          roleId: userProfile.roleId,
          roleName: userProfile.role.name,
          contextId: userProfile.contextId,
          contextLabel: userProfile.context.label,
          experienceLevel: userProfile.experienceLevel,
          preferredFormat: userProfile.preferredFormat,
          stack: userProfile.stacks.map((s) => s.stackId),
        }
      : null

    return NextResponse.json(
      createSuccessResponse({ profiles, currentProfile })
    )
  } catch (error) {
    console.error("[GET /api/simulation/profile-stats]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to fetch profile stats"),
      { status: 500 }
    )
  }
}
