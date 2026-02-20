/**
 * API Route: /api/game/sessions/[id]
 * 
 * Handles operations for a specific game session:
 * - GET: Get game session details
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { logger, LogCategory } from '@/lib/utils/logger'

/**
 * GET /api/game/sessions/[id]
 * 
 * Gets a specific game session by ID.
 * Includes challenge details, questions, and current players.
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params

        if (!id || typeof id !== 'string') {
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
            where: { id },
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
                    orderBy: { joinedAt: 'asc' },
                },
                responses: {
                    include: {
                        question: true,
                        player: true,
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

        // Count responses for current question
        const currentQuestionId = gameSession.challenge.questions[gameSession.currentQuestion]?.id
        const currentQuestionResponses = currentQuestionId
            ? gameSession.responses.filter((r) => r.questionId === currentQuestionId)
            : []
        const currentQuestionResponseCount = currentQuestionResponses.length
        const allPlayersAnswered = currentQuestionId
            ? currentQuestionResponseCount >= gameSession.players.length
            : false
        
        // Get player IDs who have answered current question
        const answeredPlayerIds = currentQuestionResponses.map((r) => r.playerId)

        // Transform response to include only necessary data
        const response = {
            id: gameSession.id,
            challengeId: gameSession.challengeId,
            hostId: gameSession.hostId,
            hostParticipates: gameSession.hostParticipates,
            status: gameSession.status,
            endReason: gameSession.endReason ?? undefined,
            currentQuestion: gameSession.currentQuestion,
            currentQuestionStartedAt: gameSession.currentQuestionStartedAt,
            startedAt: gameSession.startedAt,
            finishedAt: gameSession.finishedAt,
            createdAt: gameSession.createdAt,
            challenge: {
                id: gameSession.challenge.id,
                title: gameSession.challenge.title,
                scenario: gameSession.challenge.scenario,
                questions: gameSession.challenge.questions.map((q) => ({
                    id: q.id,
                    type: q.type,
                    text: q.text,
                    order: q.order,
                    options: q.options.map((opt) => ({
                        id: opt.id,
                        text: opt.text,
                        order: opt.order,
                    })),
                })),
            },
            players: gameSession.players.map((p) => ({
                id: p.id,
                name: p.name,
                score: p.score,
                joinedAt: p.joinedAt,
            })),
            totalQuestions: gameSession.challenge.questions.length,
            currentQuestionResponseCount,
            allPlayersAnswered,
            answeredPlayerIds,
        }

        return NextResponse.json(
            createSuccessResponse(response),
            { status: 200 }
        )
    } catch (error) {
        logger.error(LogCategory.API, 'game_session_fetch_error', 'Failed to fetch game session', {
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to fetch game session'
            ),
            { status: 500 }
        )
    }
}
