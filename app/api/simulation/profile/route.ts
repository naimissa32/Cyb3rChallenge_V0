/**
 * GET /api/simulation/profile — Get aggregated user skill profile
 *
 * Returns current skill averages (last 10 sessions), baseline (first session),
 * delta, history for chart, and badge level.
 */

import { NextResponse } from "next/server"

import { prisma } from "@/lib/db/client"
import { getCurrentUser } from "@/lib/middleware/auth"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
import type { UserSkillProfile, SkillHistoryPoint } from "@/types/simulation-api"
import type { SkillProfile } from "@/types/simulation"

const RECENT_WINDOW = 10 // Average over last N sessions

export async function GET(): Promise<NextResponse> {
  try {
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
        { status: 401 }
      )
    }

    // Fetch all sessions ordered by date
    const sessions = await prisma.simulationSession.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: {
        speed: true,
        methodology: true,
        riskAssess: true,
        techDepth: true,
        communication: true,
        score: true,
        maxScore: true,
        createdAt: true,
        scenarioId: true,
      },
    })

    if (sessions.length === 0) {
      return NextResponse.json(
        createSuccessResponse(null, "No sessions found")
      )
    }

    // Baseline: first session
    const first = sessions[0]!
    const baseline: SkillProfile = {
      speed: first.speed,
      methodology: first.methodology,
      riskAssessment: first.riskAssess,
      technicalDepth: first.techDepth,
      communication: first.communication,
    }

    // Current: average of last N sessions
    const recent = sessions.slice(-RECENT_WINDOW)
    const current: SkillProfile = {
      speed: Math.round(avg(recent.map((s) => s.speed))),
      methodology: Math.round(avg(recent.map((s) => s.methodology))),
      riskAssessment: Math.round(avg(recent.map((s) => s.riskAssess))),
      technicalDepth: Math.round(avg(recent.map((s) => s.techDepth))),
      communication: Math.round(avg(recent.map((s) => s.communication))),
    }

    // Delta
    const delta: SkillProfile = {
      speed: current.speed - baseline.speed,
      methodology: current.methodology - baseline.methodology,
      riskAssessment: current.riskAssessment - baseline.riskAssessment,
      technicalDepth: current.technicalDepth - baseline.technicalDepth,
      communication: current.communication - baseline.communication,
    }

    // Dominant / weakest
    const keys: (keyof SkillProfile)[] = ["speed", "methodology", "riskAssessment", "technicalDepth", "communication"]
    const dominantSkill = keys.reduce((best, k) => ((current[k] ?? 0) > (current[best] ?? 0) ? k : best))
    const weakestSkill = keys.reduce((worst, k) => ((current[k] ?? 0) < (current[worst] ?? 0) ? k : worst))

    // Badge
    const avgCurrent = avg(keys.map((k) => current[k] ?? 0))
    const highestBadge = avgCurrent >= 80 ? "expert" : avgCurrent >= 60 ? "proficient" : "developing"

    // Unique scenarios
    const uniqueScenarios = new Set(sessions.map((s) => s.scenarioId)).size

    // History points (one per session)
    const history: SkillHistoryPoint[] = sessions.map((s) => ({
      date: s.createdAt.toISOString(),
      speed: s.speed,
      methodology: s.methodology,
      riskAssessment: s.riskAssess,
      technicalDepth: s.techDepth,
      communication: s.communication,
      score: s.score,
    }))

    const profile: UserSkillProfile = {
      current,
      baseline: sessions.length > 1 ? baseline : null,
      delta: sessions.length > 1 ? delta : null,
      totalSessions: sessions.length,
      uniqueScenarios,
      highestBadge: highestBadge as "expert" | "proficient" | "developing",
      dominantSkill,
      weakestSkill,
      history,
    }

    return NextResponse.json(createSuccessResponse(profile))
  } catch (error) {
    console.error("[GET /api/simulation/profile]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to fetch profile"),
      { status: 500 }
    )
  }
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0
  return nums.reduce((sum, n) => sum + n, 0) / nums.length
}
