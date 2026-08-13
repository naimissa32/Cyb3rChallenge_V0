/**
 * API Route: /api/game/sessions/[id]/start
 * 
 * Handles starting a game session:
 * - POST: Start the game (only host can do this)
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { getCurrentUser } from '@/lib/middleware/auth'
import { logger, LogCategory } from '@/lib/utils/logger'

/**
 * POST /api/game/sessions/[id]/start
 * 
 * Starts a game session.
 * Only the host can start the game.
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
                    'Authentication required to start game session'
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

        // Verify user is the host
        if (gameSession.hostId !== authUser.id) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.FORBIDDEN,
                    'Only the host can start the game'
                ),
                { status: 403 }
            )
        }

        // Verify session is in lobby status
        if (gameSession.status !== 'lobby') {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    `Game session cannot be started. Current status: ${gameSession.status}`
                ),
                { status: 400 }
            )
        }

        // Verify challenge has questions
        if (!gameSession.challenge.questions || gameSession.challenge.questions.length === 0) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Challenge must have at least one question'
                ),
                { status: 400 }
            )
        }

        // Ensure host has a player entry ONLY if hostParticipates is true
        let hostPlayer = null
        
        if (gameSession.hostParticipates) {
            logger.info(LogCategory.API, 'checking_host_player', 'Checking if host has player entry', {
                sessionId,
                data: { hostId: authUser.id, existingPlayersCount: gameSession.players.length },
            })
            
            // Try to find existing host player only by name/email match (do NOT use players[0] as fallback:
            // that could be a guest, and the host would never get their own entry and would not appear on the leaderboard)
            hostPlayer = gameSession.players.find((p) => {
                const hostEmailPrefix = authUser.email?.split('@')[0]?.toLowerCase()
                const playerNameLower = p.name.toLowerCase()
                return hostEmailPrefix && playerNameLower.includes(hostEmailPrefix)
            }) ?? null

            if (!hostPlayer) {
                // Get user's email or generate a name for player name
                // Use authUser.email if available, otherwise generate a name from user ID
                const playerName = authUser.email?.split('@')[0] || `Host-${authUser.id.slice(0, 8)}`
                
                // Create player for host
                hostPlayer = await prisma.player.create({
                    data: {
                        sessionId,
                        name: playerName,
                        score: 0,
                    },
                })
                
                logger.info(LogCategory.API, 'host_player_created', 'Created player entry for host', {
                    sessionId,
                    data: { hostId: authUser.id, playerId: hostPlayer.id },
                })
            } else {
                logger.info(LogCategory.API, 'host_player_exists', 'Using existing player entry', {
                    sessionId,
                    data: { hostId: authUser.id, playerId: hostPlayer.id },
                })
            }
        } else {
            logger.info(LogCategory.API, 'host_facilitator_mode', 'Host is in facilitator mode, not creating player entry', {
                sessionId,
                data: { hostId: authUser.id },
            })
        }

        // Update session to playing status
        const now = new Date()
        const updatedSession = await prisma.gameSession.update({
            where: { id: sessionId },
            data: {
                status: 'playing',
                startedAt: now,
                currentQuestion: 0,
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
                players: {
                    orderBy: { score: 'desc' },
                },
            },
        })

        logger.info(LogCategory.API, 'game_session_started', 'Game session started successfully', {
            sessionId,
            data: {
                hostId: authUser.id,
                playerCount: updatedSession.players.length,
                questionCount: updatedSession.challenge.questions.length,
            },
        })

        // Get first question for response
        const firstQuestion = updatedSession.challenge.questions[0]

        return NextResponse.json(
            createSuccessResponse({
                session: {
                    id: updatedSession.id,
                    status: updatedSession.status,
                    currentQuestion: updatedSession.currentQuestion,
                    startedAt: updatedSession.startedAt,
                    totalQuestions: updatedSession.challenge.questions.length,
                    hostParticipates: updatedSession.hostParticipates,
                },
                currentQuestion: firstQuestion ? {
                    id: firstQuestion.id,
                    type: firstQuestion.type,
                    text: firstQuestion.text,
                    order: firstQuestion.order,
                    options: firstQuestion.options.map((opt) => ({
                        id: opt.id,
                        text: opt.text,
                        order: opt.order,
                    })),
                } : null,
                hostPlayer: hostPlayer ? {
                    id: hostPlayer.id,
                    name: hostPlayer.name,
                } : null,
            }),
            { status: 200 }
        )
    } catch (error) {
        logger.error(LogCategory.API, 'game_session_start_error', 'Failed to start game session', {
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to start game session'
            ),
            { status: 500 }
        )
    }
}
