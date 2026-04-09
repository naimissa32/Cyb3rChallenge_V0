/**
 * POST /api/onboarding — Save user profile from onboarding flow
 * GET  /api/onboarding — Get current user's onboarding profile
 */

import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { prisma } from "@/lib/db/client"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
import { onboardingProfileSchema } from "@/lib/validations/onboarding"
import { createClient } from "@/lib/supabase/server"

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

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, "Authentication required"),
        { status: 401 }
      )
    }

    const body = await request.json()
    const parsed = onboardingProfileSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "Invalid onboarding data",
          parsed.error.flatten()
        ),
        { status: 400 }
      )
    }

    const { role, context, stack, experienceYears, defaultDifficulty } = parsed.data

    // Upsert: create or update the profile
    const profile = await prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        role,
        context,
        stack,
        experienceYears,
        defaultDifficulty,
        completedOnboarding: true,
      },
      update: {
        role,
        context,
        stack,
        experienceYears,
        defaultDifficulty,
        completedOnboarding: true,
      },
    })

    return NextResponse.json(
      createSuccessResponse({
        role: profile.role,
        context: profile.context,
        stack: profile.stack,
        experienceYears: profile.experienceYears,
        defaultDifficulty: profile.defaultDifficulty,
      }, "Profile saved"),
      { status: 201 }
    )
  } catch (error) {
    console.error("[POST /api/onboarding]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to save profile"),
      { status: 500 }
    )
  }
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

    const profile = await prisma.userProfile.findUnique({
      where: { userId },
      select: {
        role: true,
        context: true,
        stack: true,
        experienceYears: true,
        defaultDifficulty: true,
        completedOnboarding: true,
      },
    })

    if (!profile) {
      return NextResponse.json(
        createSuccessResponse(null, "No profile found"),
        { status: 200 }
      )
    }

    return NextResponse.json(createSuccessResponse(profile))
  } catch (error) {
    console.error("[GET /api/onboarding]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to fetch profile"),
      { status: 500 }
    )
  }
}
