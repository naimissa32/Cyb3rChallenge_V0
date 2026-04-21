/**
 * API Route: GET /api/billing/subscription
 *
 * Returns the current user's subscription tier, status, and usage metrics.
 * Auto-provisions a free subscription if none exists.
 */

import { NextResponse } from "next/server"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { createClient } from "@/lib/supabase/server"
import { prisma } from "@/lib/db/client"
import { getOrCreateSubscription } from "@/lib/db/helpers"

const ENDPOINT = "/api/billing/subscription"

const GENERATION_LIMITS: Record<string, number> = {
  free: 1,
  pro: 15,
  team: 30,
}

export async function GET(): Promise<NextResponse> {
  try {
    const supabase = await createClient()
    if (!supabase) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
        { status: 401 }
      )
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
        { status: 401 }
      )
    }

    const subscription = await getOrCreateSubscription(user.id)
    const activeTier = subscription.status === "active" ? subscription.tier : "free"

    // Count generations this month
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const [generationsUsed, challengesPlayed, uniqueDays] = await Promise.all([
      prisma.simulationScenario.count({
        where: { creatorId: user.id, createdAt: { gte: startOfMonth } },
      }),
      prisma.simulationSession.count({
        where: { userId: user.id, createdAt: { gte: startOfMonth } },
      }),
      prisma.simulationSession.findMany({
        where: { userId: user.id, createdAt: { gte: startOfMonth } },
        select: { createdAt: true },
        distinct: ["createdAt"],
      }).then((sessions) => {
        const days = new Set(sessions.map((s) => s.createdAt.toISOString().split("T")[0]))
        return days.size
      }),
    ])

    // Team limit scales with seats (min 1 seat)
    const seats = activeTier === "team" ? Math.max(1, subscription.teamSeats ?? 1) : 1
    const baseLimit = GENERATION_LIMITS[activeTier] ?? 1
    const generationsLimit = activeTier === "team" ? baseLimit * seats : baseLimit

    return NextResponse.json(
      createSuccessResponse({
        tier: activeTier,
        status: subscription.status,
        isAdmin: subscription.isAdmin,
        usage: {
          generationsUsed,
          generationsLimit,
          challengesPlayed,
          activeDays: uniqueDays,
        },
      }),
      { status: 200 }
    )
  } catch (error) {
    console.error(`[GET ${ENDPOINT}]`, error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
