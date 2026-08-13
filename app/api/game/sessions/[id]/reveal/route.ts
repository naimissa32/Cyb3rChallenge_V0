/**
 * API Route: /api/game/sessions/[id]/reveal
 * 
 * Returns reveal data for the current question:
 * - Question details
 * - Correct answer
 * - All player responses
 * - Statistics
 * - Mood (chill/war-room)
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { logger, LogCategory } from '@/lib/utils/logger'

/**
 * GET /api/game/sessions/[id]/reveal
 * 
 * Returns reveal data for the current question in the game session.
 */
export async function GET(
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

    // Fetch game session with all related data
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
        responses: {
          include: {
            player: true,
            question: true,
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

    // Verify session is in playing or reveal status
    if (gameSession.status !== 'playing' && gameSession.status !== 'reveal') {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          `Game session is not in playing/reveal status. Current status: ${gameSession.status}`
        ),
        { status: 400 }
      )
    }

    // Get current question
    const currentQuestionIndex = gameSession.currentQuestion ?? 0
    const currentQuestion = gameSession.challenge.questions[currentQuestionIndex]

    if (!currentQuestion) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.NOT_FOUND,
          'Current question not found'
        ),
        { status: 404 }
      )
    }

    // Get all responses for the current question
    const questionResponses = gameSession.responses.filter(
      (r) => r.questionId === currentQuestion.id
    )

    // Build player responses array
    const playerResponses = questionResponses.map((response) => {
      const player = gameSession.players.find((p) => p.id === response.playerId)

      return {
        playerId: response.playerId,
        playerName: player?.name || 'Unknown',
        answer: response.answer,
        isCorrect: response.isCorrect,
        points: response.points,
        timeTaken: response.timeTaken || 0,
      }
    })

    // Calculate statistics
    const totalPlayers = gameSession.players.length
    const correctCount = playerResponses.filter((r) => r.isCorrect).length
    const incorrectCount = totalPlayers - correctCount
    const correctPercentage = totalPlayers > 0 ? Math.round((correctCount / totalPlayers) * 100) : 0

    // Determine mood based on results (>70% correct = chill, otherwise war-room)
    const mood: 'chill' | 'war-room' = correctPercentage > 70 ? 'chill' : 'war-room'

    // Get correct answer text
    const correctAnswer = currentQuestion.correctAnswer
    const correctAnswerIndex = Number(correctAnswer)
    const correctAnswerText =
      currentQuestion.type === 'multiple-choice'
        ? currentQuestion.options?.find(
            (opt, idx) => idx === correctAnswerIndex
          )?.text || `Option ${String.fromCharCode(65 + correctAnswerIndex)}`
        : String(correctAnswer)

    logger.info(LogCategory.API, 'reveal_data_fetched', 'Reveal data fetched successfully', {
      sessionId,
      data: {
        questionIndex: currentQuestionIndex,
        totalPlayers,
        correctCount,
        incorrectCount,
        mood,
      },
    })

    return NextResponse.json(
      createSuccessResponse({
        question: {
          id: currentQuestion.id,
          type: currentQuestion.type,
          text: currentQuestion.text,
          order: currentQuestion.order,
          options: currentQuestion.options?.map((opt) => ({
            id: opt.id,
            text: opt.text,
            order: opt.order,
          })),
        },
        correctAnswer: correctAnswer || '',
        correctAnswerText,
        responses: playerResponses,
        mood,
        stats: {
          totalPlayers,
          correctCount,
          incorrectCount,
          correctPercentage,
          averageTime: playerResponses.length > 0
            ? Math.round(
                playerResponses.reduce((sum, r) => sum + r.timeTaken, 0) / playerResponses.length
              )
            : 0,
        },
      }),
      { status: 200 }
    )
  } catch (error) {
    logger.error(LogCategory.API, 'reveal_data_error', 'Failed to fetch reveal data', {
      error: error instanceof Error ? error : new Error(String(error)),
    })

    return NextResponse.json(
      createErrorResponse(
        ApiErrorCode.INTERNAL_ERROR,
        'Failed to fetch reveal data'
      ),
      { status: 500 }
    )
  }
}
