/**
 * API Route: /api/game/sessions/[id]/answer
 * 
 * Handles submitting answers:
 * - POST: Submit an answer to a question
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { logger, LogCategory } from '@/lib/utils/logger'
import { validateAnswer } from '@/lib/services/answer-validator'
import { calculateScore, updatePlayerScore } from '@/lib/services/scoring-service'
import { z } from 'zod'

const answerSubmitSchema = z.object({
  questionId: z.string().min(1, 'Question ID is required'),
  playerId: z.string().min(1, 'Player ID is required'),
  answer: z.union([z.string(), z.number()]),
  timeTaken: z.number().optional(), // Time taken in seconds (optional)
})

/**
 * POST /api/game/sessions/[id]/answer
 * 
 * Submits an answer to a question in a game session.
 * 
 * Request body: { questionId: string, playerId: string, answer: string | number, timeTaken?: number }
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

    // Parse and validate request body
    const body = await request.json()
    const validationResult = answerSubmitSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          'Invalid request body',
          validationResult.error.errors
        ),
        { status: 400 }
      )
    }

    const { questionId, playerId, answer, timeTaken } = validationResult.data

    // Verify session exists and is in playing status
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
        players: true,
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

    if (gameSession.status !== 'playing') {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          `Game session is not in playing status. Current status: ${gameSession.status}`
        ),
        { status: 400 }
      )
    }

    // Verify player exists in session
    const player = gameSession.players.find((p) => p.id === playerId)
    if (!player) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.NOT_FOUND,
          'Player not found in this session'
        ),
        { status: 404 }
      )
    }

    // Verify question exists in challenge
    const question = gameSession.challenge.questions.find((q) => q.id === questionId)
    if (!question) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.NOT_FOUND,
          'Question not found in this challenge'
        ),
        { status: 404 }
      )
    }

    // Verify that the question being answered is the current active question
    const currentQuestionIndex = gameSession.currentQuestion ?? 0
    const currentQuestion = gameSession.challenge.questions[currentQuestionIndex]
    if (!currentQuestion || currentQuestion.id !== questionId) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          'Cannot answer a question that is not currently active'
        ),
        { status: 400 }
      )
    }

    // Check if player already answered this question
    const existingResponse = await prisma.response.findFirst({
      where: {
        sessionId,
        questionId,
        playerId,
      },
    })

    if (existingResponse) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          'Player has already answered this question'
        ),
        { status: 400 }
      )
    }

    // Validate answer
    const validationResult_answer = validateAnswer(
      question.type,
      answer,
      question.correctAnswer,
      {
        type: question.type,
        options: question.options?.map((opt) => opt.text),
      }
    )

    // Calculate score
    const scoringResult = calculateScore(validationResult_answer.isCorrect, timeTaken)

    // Save response
    const response = await prisma.response.create({
      data: {
        sessionId,
        questionId,
        playerId,
        answer: String(answer),
        isCorrect: validationResult_answer.isCorrect,
        points: scoringResult.points,
        timeTaken: timeTaken != null ? timeTaken : null,
      },
    })

    // Update player score if answer is correct
    if (validationResult_answer.isCorrect) {
      await updatePlayerScore(playerId, scoringResult.points)
    }

    logger.info(LogCategory.API, 'answer_submitted', 'Answer submitted successfully', {
      sessionId,
      data: {
        questionId,
        playerId,
        isCorrect: validationResult_answer.isCorrect,
        points: scoringResult.points,
      },
    })

    // Fetch updated player score
    const updatedPlayer = await prisma.player.findUnique({
      where: { id: playerId },
    })

    if (!updatedPlayer) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.NOT_FOUND,
          'Player not found after answer submission'
        ),
        { status: 404 }
      )
    }

    return NextResponse.json(
      createSuccessResponse({
        response: {
          id: response.id,
          isCorrect: response.isCorrect,
          points: response.points,
          answeredAt: response.answeredAt,
        },
        validation: {
          isCorrect: validationResult_answer.isCorrect,
          confidence: validationResult_answer.confidence,
          reason: validationResult_answer.reason,
        },
        scoring: {
          points: scoringResult.points,
          basePoints: scoringResult.basePoints,
          speedBonus: scoringResult.speedBonus,
          timeBonus: scoringResult.speedBonus, // Legacy field for backwards compatibility
        },
        player: {
          id: updatedPlayer.id,
          score: updatedPlayer.score,
        },
      }),
      { status: 201 }
    )
  } catch (error) {
    logger.error(LogCategory.API, 'answer_submit_error', 'Failed to submit answer', {
      error: error instanceof Error ? error : new Error(String(error)),
    })

    return NextResponse.json(
      createErrorResponse(
        ApiErrorCode.INTERNAL_ERROR,
        'Failed to submit answer'
      ),
      { status: 500 }
    )
  }
}
