/**
 * API Route: /api/game/sessions/[id]/advance
 *
 * Unified state-machine endpoint for all game transitions.
 *
 * Body: { action: 'start' | 'to_reveal' | 'to_next_question' | 'to_finished' }
 *
 * Valid transitions:
 *   lobby   → playing   (start)
 *   playing → reveal    (to_reveal)
 *   reveal  → playing   (to_next_question – increments currentQuestion)
 *   reveal  → finished  (to_finished)
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { getCurrentUser } from '@/lib/middleware/auth'
import { logger, LogCategory } from '@/lib/utils/logger'
import {
  type AdvanceAction,
  type GameStatus,
  VALID_TRANSITIONS,
  targetStatus,
} from '@/lib/game/constants'
import { z } from 'zod'

const advanceSchema = z.object({
  action: z.enum(['start', 'to_reveal', 'to_next_question', 'to_finished']),
})

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: sessionId } = await params

    if (!sessionId) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, 'Session ID is required'),
        { status: 400 },
      )
    }

    // Authenticate
    const { user: authUser, error: authError } = await getCurrentUser()
    if (authError || !authUser) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.UNAUTHORIZED, 'Authentication required'),
        { status: 401 },
      )
    }

    // Parse body
    const body = await request.json()
    const parsed = advanceSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, 'Invalid action', parsed.error.errors),
        { status: 400 },
      )
    }

    const { action } = parsed.data

    // Fetch session
    const session = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: {
        challenge: {
          include: {
            questions: {
              include: { options: true },
              orderBy: { order: 'asc' },
            },
          },
        },
        players: { orderBy: { score: 'desc' } },
      },
    })

    if (!session) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, 'Game session not found'),
        { status: 404 },
      )
    }

    // Verify host
    if (session.hostId !== authUser.id) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.FORBIDDEN, 'Only the host can advance the game'),
        { status: 403 },
      )
    }

    // Validate transition
    const currentStatus = session.status as GameStatus
    const allowed = VALID_TRANSITIONS[currentStatus] ?? []
    if (!allowed.includes(action)) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          `Cannot perform "${action}" from status "${currentStatus}". Allowed: [${allowed.join(', ')}]`,
        ),
        { status: 400 },
      )
    }

    const newStatus = targetStatus(action)
    const now = new Date()

    // -----------------------------------------------------------------------
    // action: start  (lobby → playing)
    // -----------------------------------------------------------------------
    if (action === 'start') {
      if (!session.challenge.questions.length) {
        return NextResponse.json(
          createErrorResponse(ApiErrorCode.VALIDATION_ERROR, 'Challenge has no questions'),
          { status: 400 },
        )
      }

      // Ensure host has a player entry if participating
      let hostPlayer = null
      if (session.hostParticipates) {
        hostPlayer = session.players.find((p) => {
          const prefix = authUser.email?.split('@')[0]?.toLowerCase()
          return prefix && p.name.toLowerCase().includes(prefix)
        }) ?? null

        if (!hostPlayer) {
          const playerName = authUser.email?.split('@')[0] || `Host-${authUser.id.slice(0, 8)}`
          hostPlayer = await prisma.player.create({
            data: { sessionId, name: playerName, score: 0 },
          })
        }
      }

      const updated = await prisma.gameSession.update({
        where: { id: sessionId },
        data: {
          status: 'playing',
          startedAt: now,
          currentQuestion: 0,
          currentQuestionStartedAt: now,
        },
        include: {
          players: { orderBy: { score: 'desc' } },
          challenge: {
            include: {
              questions: {
                include: { options: true },
                orderBy: { order: 'asc' },
              },
            },
          },
        },
      })

      logger.info(LogCategory.API, 'game_advanced', 'Game started', {
        sessionId,
        data: { action, playerCount: updated.players.length },
      })

      const firstQ = updated.challenge.questions[0]

      return NextResponse.json(
        createSuccessResponse({
          session: {
            id: updated.id,
            status: updated.status,
            currentQuestion: updated.currentQuestion,
            currentQuestionStartedAt: updated.currentQuestionStartedAt,
            startedAt: updated.startedAt,
            totalQuestions: updated.challenge.questions.length,
            hostParticipates: updated.hostParticipates,
          },
          currentQuestion: firstQ
            ? {
                id: firstQ.id,
                type: firstQ.type,
                text: firstQ.text,
                order: firstQ.order,
                options: firstQ.options.map((o) => ({ id: o.id, text: o.text, order: o.order })),
              }
            : null,
          hostPlayer: hostPlayer ? { id: hostPlayer.id, name: hostPlayer.name } : null,
        }),
      )
    }

    // -----------------------------------------------------------------------
    // action: to_reveal  (playing → reveal)
    // -----------------------------------------------------------------------
    if (action === 'to_reveal') {
      const updated = await prisma.gameSession.update({
        where: { id: sessionId },
        data: { status: 'reveal' },
      })

      logger.info(LogCategory.API, 'game_advanced', 'Transitioned to reveal', {
        sessionId,
        data: { action, questionIndex: session.currentQuestion },
      })

      return NextResponse.json(
        createSuccessResponse({
          session: {
            id: updated.id,
            status: updated.status,
            currentQuestion: updated.currentQuestion,
          },
        }),
      )
    }

    // -----------------------------------------------------------------------
    // action: to_next_question  (reveal → playing)
    // -----------------------------------------------------------------------
    if (action === 'to_next_question') {
      const nextIndex = session.currentQuestion + 1
      const totalQuestions = session.challenge.questions.length

      if (nextIndex >= totalQuestions) {
        return NextResponse.json(
          createErrorResponse(
            ApiErrorCode.VALIDATION_ERROR,
            'No more questions. Use "to_finished" instead.',
          ),
          { status: 400 },
        )
      }

      const updated = await prisma.gameSession.update({
        where: { id: sessionId },
        data: {
          status: 'playing',
          currentQuestion: nextIndex,
          currentQuestionStartedAt: now,
        },
        include: {
          challenge: {
            include: {
              questions: {
                include: { options: true },
                orderBy: { order: 'asc' },
              },
            },
          },
        },
      })

      const nextQ = updated.challenge.questions[nextIndex]

      logger.info(LogCategory.API, 'game_advanced', 'Advanced to next question', {
        sessionId,
        data: { action, questionIndex: nextIndex },
      })

      return NextResponse.json(
        createSuccessResponse({
          session: {
            id: updated.id,
            status: updated.status,
            currentQuestion: updated.currentQuestion,
            currentQuestionStartedAt: updated.currentQuestionStartedAt,
          },
          currentQuestion: nextQ
            ? {
                id: nextQ.id,
                type: nextQ.type,
                text: nextQ.text,
                order: nextQ.order,
                options: nextQ.options.map((o) => ({ id: o.id, text: o.text, order: o.order })),
              }
            : null,
          progress: { current: nextIndex + 1, total: totalQuestions },
          isFinished: false,
        }),
      )
    }

    // -----------------------------------------------------------------------
    // action: to_finished  (reveal → finished)
    // -----------------------------------------------------------------------
    if (action === 'to_finished') {
      const updated = await prisma.gameSession.update({
        where: { id: sessionId },
        data: { status: 'finished', finishedAt: now },
      })

      logger.info(LogCategory.API, 'game_advanced', 'Game finished', {
        sessionId,
        data: { action },
      })

      // Close any other active sessions for this challenge
      try {
        const { closeAllSessionsForChallenge } = await import('@/lib/services/game-session-service')
        await closeAllSessionsForChallenge(session.challengeId)
      } catch {
        // Non-critical – current session is already finished
      }

      return NextResponse.json(
        createSuccessResponse({
          session: {
            id: updated.id,
            status: updated.status,
            finishedAt: updated.finishedAt,
          },
          isFinished: true,
        }),
      )
    }

    // Should never reach here
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, 'Unknown action'),
      { status: 500 },
    )
  } catch (error) {
    logger.error(LogCategory.API, 'advance_error', 'Failed to advance game', {
      error: error instanceof Error ? error : new Error(String(error)),
    })

    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, 'Failed to advance game'),
      { status: 500 },
    )
  }
}
