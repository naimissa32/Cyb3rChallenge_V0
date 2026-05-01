/**
 * POST /api/onboarding — Save user profile from onboarding flow
 * GET  /api/onboarding — Get current user's onboarding profile (with role + context relations)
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

    const { roleId, contextId, stack, experienceLevel, defaultDifficulty, preferredFormat } = parsed.data

    // Run profile upsert + stack junction update in a transaction
    const profile = await prisma.$transaction(async (tx) => {
      // Upsert the profile with FK references
      const saved = await tx.userProfile.upsert({
        where: { userId },
        create: {
          userId,
          roleId,
          contextId,
          experienceLevel,
          preferredFormat,
          defaultDifficulty,
          completedOnboarding: true,
        },
        update: {
          roleId,
          contextId,
          experienceLevel,
          preferredFormat,
          defaultDifficulty,
          completedOnboarding: true,
        },
        include: {
          role: true,
          context: true,
        },
      })

      // Replace user stacks: delete all existing, then insert selected
      await tx.userStack.deleteMany({ where: { userId } })

      if (stack.length > 0) {
        await tx.userStack.createMany({
          data: stack.map((stackId) => ({ userId, stackId })),
          skipDuplicates: true,
        })
      }

      return saved
    })

    return NextResponse.json(
      createSuccessResponse({
        roleId: profile.roleId,
        role: profile.role,
        contextId: profile.contextId,
        context: profile.context,
        experienceLevel: profile.experienceLevel,
        preferredFormat: profile.preferredFormat,
        defaultDifficulty: profile.defaultDifficulty,
        stack,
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
        roleId: true,
        contextId: true,
        experienceLevel: true,
        preferredFormat: true,
        defaultDifficulty: true,
        completedOnboarding: true,
        role: true,
        context: true,
        stacks: {
          select: { stackId: true },
        },
      },
    })

    if (!profile) {
      return NextResponse.json(
        createSuccessResponse(null, "No profile found"),
        { status: 200 }
      )
    }

    return NextResponse.json(
      createSuccessResponse({
        ...profile,
        stack: profile.stacks.map((s) => s.stackId),
      })
    )
  } catch (error) {
    console.error("[GET /api/onboarding]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to fetch profile"),
      { status: 500 }
    )
  }
}
