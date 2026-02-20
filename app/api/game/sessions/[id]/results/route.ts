/**
 * API Route: /api/game/sessions/[id]/results
 * 
 * Handles game results:
 * - GET: Get final results and leaderboard
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { logger, LogCategory } from '@/lib/utils/logger'

/**
 * GET /api/game/sessions/[id]/results
 * 
 * Gets final results and leaderboard for a game session.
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
        players: {
          orderBy: { score: 'desc' }, // Order by score descending
        },
        responses: {
          include: {
            question: true,
            player: true,
          },
          orderBy: { answeredAt: 'asc' },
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

    // Calculate statistics for each player
    const playerStats = gameSession.players.map((player) => {
      const playerResponses = gameSession.responses.filter((r) => r.playerId === player.id)
      const correctAnswers = playerResponses.filter((r) => r.isCorrect).length
      const totalAnswers = playerResponses.length
      const totalQuestions = gameSession.challenge.questions.length

      return {
        id: player.id,
        name: player.name,
        score: player.score,
        correctAnswers,
        totalAnswers,
        totalQuestions,
        accuracy: totalAnswers > 0 ? (correctAnswers / totalAnswers) * 100 : 0,
        responses: playerResponses.map((r) => ({
          id: r.id,
          questionId: r.questionId,
          questionText: r.question.text,
          answer: r.answer,
          isCorrect: r.isCorrect,
          points: r.points,
          answeredAt: r.answeredAt,
        })),
      }
    })

    // Sort by score descending, then by correct answers, then by name
    playerStats.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      if (b.correctAnswers !== a.correctAnswers) return b.correctAnswers - a.correctAnswers
      return a.name.localeCompare(b.name)
    })

    // Add rank
    const rankedStats = playerStats.map((stat, index) => ({
      ...stat,
      rank: index + 1,
    }))

    // Calculate overall statistics
    const totalPlayers = gameSession.players.length
    const averageScore =
      totalPlayers > 0
        ? gameSession.players.reduce((sum, p) => sum + p.score, 0) / totalPlayers
        : 0
    const highestScore = gameSession.players.length > 0 ? gameSession.players[0].score : 0

    const response = {
      session: {
        id: gameSession.id,
        challengeId: gameSession.challengeId,
        challengeTitle: gameSession.challenge.title,
        status: gameSession.status,
        startedAt: gameSession.startedAt,
        finishedAt: gameSession.finishedAt,
        totalQuestions: gameSession.challenge.questions.length,
      },
      leaderboard: rankedStats,
      statistics: {
        totalPlayers,
        averageScore: Math.round(averageScore),
        highestScore,
        totalQuestions: gameSession.challenge.questions.length,
      },
    }

    return NextResponse.json(createSuccessResponse(response), { status: 200 })
  } catch (error) {
    logger.error(LogCategory.API, 'results_fetch_error', 'Failed to fetch game results', {
      error: error instanceof Error ? error : new Error(String(error)),
    })

    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, 'Failed to fetch game results'),
      { status: 500 }
    )
  }
}
