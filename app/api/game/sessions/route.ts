/**
 * API Route: /api/game/sessions
 * 
 * Handles game session creation:
 * - POST: Create a new game session from a challenge
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { getCurrentUser } from '@/lib/middleware/auth'
import { logger, LogCategory } from '@/lib/utils/logger'
import { gameSessionCreateSchema } from '@/lib/validations/game'
import { checkRateLimit, DEFAULT_RATE_LIMITS } from '@/lib/middleware/rate-limit'

/**
 * POST /api/game/sessions
 * 
 * Creates a new game session from a challenge.
 * 
 * Request body: { challengeId: string }
 */
export async function POST(request: NextRequest) {
    try {
        // Rate limiting: 10 game sessions per hour
        const rateLimitResult = await checkRateLimit(
            request,
            '/api/game/sessions',
            DEFAULT_RATE_LIMITS['/api/game/sessions']
        )

        if (!rateLimitResult.allowed) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.RATE_LIMIT_EXCEEDED,
                    `Rate limit exceeded. Maximum ${DEFAULT_RATE_LIMITS['/api/game/sessions'].maxRequests} game sessions per hour. Please try again in ${rateLimitResult.retryAfter} seconds.`
                ),
                {
                    status: 429,
                    headers: {
                        'Retry-After': String(rateLimitResult.retryAfter),
                        'X-RateLimit-Remaining': String(rateLimitResult.remaining || 0),
                    },
                }
            )
        }

        // Get authenticated user (host)
        const { user: authUser, error: authError } = await getCurrentUser()

        if (authError || !authUser) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.UNAUTHORIZED,
                    'Authentication required to create game sessions'
                ),
                { status: 401 }
            )
        }

        const hostId = authUser.id

        // Parse and validate request body
        const body = await request.json()
        const validationResult = gameSessionCreateSchema.safeParse(body)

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

        const { challengeId, hostParticipates = true } = validationResult.data

        // Verify challenge exists
        const challenge = await prisma.challenge.findUnique({
            where: { id: challengeId },
            include: {
                questions: {
                    orderBy: { order: 'asc' },
                },
            },
        })

        if (!challenge) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.NOT_FOUND,
                    'Challenge not found'
                ),
                { status: 404 }
            )
        }

        // Verify challenge has questions
        if (!challenge.questions || challenge.questions.length === 0) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Challenge must have at least one question'
                ),
                { status: 400 }
            )
        }

        // Verify challenge is not archived (prevent creating sessions for archived challenges)
        if (challenge.status === 'archived') {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Cannot create game session for archived challenge'
                ),
                { status: 400 }
            )
        }

        // Check if there are any active sessions for this challenge that have finished
        // This is a soft check - we allow multiple sessions but warn if many exist
        const existingActiveSessions = await prisma.gameSession.count({
            where: {
                challengeId,
                status: { in: ['lobby', 'playing'] },
            },
        })

        // Log if there are many active sessions (for monitoring, but don't block)
        if (existingActiveSessions > 10) {
            logger.warn(LogCategory.API, 'many_active_sessions', 'Many active sessions for challenge', {
                data: {
                    challengeId,
                    activeSessionCount: existingActiveSessions,
                },
            })
        }

        // Create game session
        // Note: hostParticipates field exists in schema - using type assertion for Prisma client compatibility
        const gameSessionRaw = await prisma.gameSession.create({
            data: {
                challengeId,
                hostId,
                // @ts-expect-error - hostParticipates exists in schema but Prisma types may need regeneration
                hostParticipates,
                status: 'lobby',
                currentQuestion: 0,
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
                players: true,
            },
        })

        // Type assertion to include hostParticipates and relations
        const gameSession = gameSessionRaw as typeof gameSessionRaw & {
            hostParticipates: boolean
            challenge: {
                id: string
                title: string
                scenario: string
                questions: Array<{
                    id: string
                    options: Array<{ id: string; text: string }>
                }>
            }
            players: Array<{ id: string; name: string; score: number }>
        }

        logger.info(LogCategory.API, 'game_session_created', 'Game session created successfully', {
            sessionId: gameSession.id,
            data: {
                challengeId: gameSession.challengeId,
                hostId: gameSession.hostId,
                hostParticipates: gameSession.hostParticipates,
            },
        })

        // Generate invitation link
        const invitationLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/game/lobby/${gameSession.id}`

        return NextResponse.json(
            createSuccessResponse({
                session: {
                    id: gameSession.id,
                    challengeId: gameSession.challengeId,
                    hostId: gameSession.hostId,
                    hostParticipates: gameSession.hostParticipates,
                    status: gameSession.status,
                    currentQuestion: gameSession.currentQuestion,
                    createdAt: gameSession.createdAt,
                    challenge: {
                        id: gameSession.challenge.id,
                        title: gameSession.challenge.title,
                        scenario: gameSession.challenge.scenario,
                        questionCount: gameSession.challenge.questions.length,
                    },
                    players: gameSession.players,
                    invitationLink,
                },
            }),
            { status: 201 }
        )
    } catch (error) {
        logger.error(LogCategory.API, 'game_session_creation_error', 'Failed to create game session', {
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to create game session'
            ),
            { status: 500 }
        )
    }
}
