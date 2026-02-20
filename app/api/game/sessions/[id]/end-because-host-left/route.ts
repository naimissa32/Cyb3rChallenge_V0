/**
 * API Route: /api/game/sessions/[id]/end-because-host-left
 *
 * Called when a client detects the host is no longer in the Presence channel
 * (Session Owner pattern). Marks the session as finished and closes all
 * sessions for the same challenge so every play link shows "enlace no válido".
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { getCurrentUser } from '@/lib/middleware/auth'
import { closeAllSessionsForChallenge } from '@/lib/services/game-session-service'
import { logger, LogCategory } from '@/lib/utils/logger'

const ALLOWED_STATUSES = ['lobby', 'playing']

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await params

    if (!sessionId || typeof sessionId !== 'string') {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, 'Session ID is required'),
        { status: 400 }
      )
    }

    // Allow both authenticated and guest players to end the session when host left
    const { user: authUser } = await getCurrentUser()

    const gameSession = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      select: { id: true, status: true, challengeId: true },
    })

    if (!gameSession) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, 'Game session not found'),
        { status: 404 }
      )
    }

    if (!ALLOWED_STATUSES.includes(gameSession.status)) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          `Session already ended. Status: ${gameSession.status}`
        ),
        { status: 400 }
      )
    }

    const now = new Date()
    await prisma.gameSession.update({
      where: { id: sessionId },
      data: {
        status: 'finished',
        finishedAt: now,
        endReason: 'host_left',
      },
    })

    const closedCount = await closeAllSessionsForChallenge(gameSession.challengeId)

    logger.info(LogCategory.API, 'session_ended_host_left', 'Session ended because host left', {
      sessionId,
      challengeId: gameSession.challengeId,
      data: { closedCount, callerId: authUser?.id ?? 'anonymous' },
    })

    return NextResponse.json(
      createSuccessResponse({
        sessionId,
        closedSessionsCount: closedCount,
        message: 'Session ended because host left',
      })
    )
  } catch (error) {
    logger.error(LogCategory.API, 'end_host_left_error', 'Failed to end session (host left)', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, 'Failed to end session'),
      { status: 500 }
    )
  }
}
