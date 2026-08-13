/**
 * API Route: /api/game/sessions/[id]/next-question
 * 
 * Handles advancing to the next question:
 * - POST: Move to next question (only host can do this)
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { getCurrentUser } from '@/lib/middleware/auth'
import { logger, LogCategory } from '@/lib/utils/logger'

/**
 * POST /api/game/sessions/[id]/next-question
 * 
 * Advances to the next question in the game session.
 * Only the host can advance questions.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await params

    if (!sessionId || typeof sessionId !== 'string') {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          'Session ID is required'
        ),
        { status: 400 }
      )
    }

    // Get authenticated user
    const { user: authUser, error: authError } = await getCurrentUser()

    if (authError || !authUser) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.UNAUTHORIZED,
          'Authentication required to advance questions'
        ),
        { status: 401 }
      )
    }

    // Fetch game session
    const gameSession = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: {
        challenge: {
          include: {
            questions: {
              include: {
                options: true,
              },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    })

    if (!gameSession) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.NOT_FOUND,
          'Game session not found'
        ),
        { status: 404 }
      )
    }

    // Verify user is the host
    if (gameSession.hostId !== authUser.id) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.FORBIDDEN,
          'Only the host can advance questions'
        ),
        { status: 403 }
      )
    }

    // Verify session is in playing status
    if (gameSession.status !== 'playing') {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          `Game session is not in playing status. Current status: ${gameSession.status}`
        ),
        { status: 400 }
      )
    }

    const totalQuestions = gameSession.challenge.questions.length
    const nextQuestionIndex = gameSession.currentQuestion + 1

    // Check if we've reached the end
    if (nextQuestionIndex >= totalQuestions) {
      // End the game
      const finishedSession = await prisma.gameSession.update({
        where: { id: sessionId },
        data: {
          status: 'finished',
          finishedAt: new Date(),
        },
      })

      logger.info(LogCategory.API, 'game_session_finished', 'Game session finished', {
        sessionId,
        data: { hostId: authUser.id, totalQuestions },
      })

      // Close all other active sessions for this challenge
      // This ensures no open sessions remain when a challenge ends
      try {
        const { closeAllSessionsForChallenge } = await import('@/lib/services/game-session-service')
        const closedCount = await closeAllSessionsForChallenge(gameSession.challengeId)
        logger.info(LogCategory.API, 'challenge_sessions_closed', 'Closed all sessions for challenge', {
          data: {
            challengeId: gameSession.challengeId,
            closedCount,
            currentSessionId: sessionId,
          },
        })
      } catch (error) {
        // Log error but don't fail the request - the current session is already closed
        logger.error(LogCategory.API, 'close_other_sessions_error', 'Failed to close other sessions', {
          data: { challengeId: gameSession.challengeId },
          error: error instanceof Error ? error : new Error(String(error)),
        })
      }

      return NextResponse.json(
        createSuccessResponse({
          session: {
            id: finishedSession.id,
            status: finishedSession.status,
            finishedAt: finishedSession.finishedAt,
          },
          currentQuestion: null,
          isFinished: true,
        }),
        { status: 200 }
      )
    }

    // Advance to next question (set server-authoritative question start time for timer)
    const now = new Date()
    const updatedSession = await prisma.gameSession.update({
      where: { id: sessionId },
      data: {
        currentQuestion: nextQuestionIndex,
        currentQuestionStartedAt: now,
      },
      include: {
        challenge: {
          include: {
            questions: {
              include: {
                options: true,
              },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    })

    const nextQuestion = updatedSession.challenge.questions[nextQuestionIndex]

    logger.info(LogCategory.API, 'question_advanced', 'Question advanced successfully', {
      sessionId,
      data: { previousQuestion: gameSession.currentQuestion, currentQuestion: nextQuestionIndex },
    })

    return NextResponse.json(
      createSuccessResponse({
        session: {
          id: updatedSession.id,
          currentQuestion: updatedSession.currentQuestion,
          status: updatedSession.status,
        },
        currentQuestion: {
          id: nextQuestion.id,
          type: nextQuestion.type,
          text: nextQuestion.text,
          order: nextQuestion.order,
          options: nextQuestion.options.map((opt) => ({
            id: opt.id,
            text: opt.text,
            order: opt.order,
          })),
        },
        progress: {
          current: nextQuestionIndex + 1,
          total: totalQuestions,
        },
        isFinished: false,
      }),
      { status: 200 }
    )
  } catch (error) {
    logger.error(LogCategory.API, 'next_question_error', 'Failed to advance to next question', {
      error: error instanceof Error ? error : new Error(String(error)),
    })

    return NextResponse.json(
      createErrorResponse(
        ApiErrorCode.INTERNAL_ERROR,
        'Failed to advance to next question'
      ),
      { status: 500 }
    )
  }
}
