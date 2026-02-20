/**
 * API Route: /api/game/sessions/[id]/join
 * 
 * Handles joining a game session:
 * - POST: Join a game session as a player
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { logger, LogCategory } from '@/lib/utils/logger'
import { validatePlayerName, sanitizePlayerName } from '@/lib/utils/player-name-validator'
import { z } from 'zod'

const joinSessionSchema = z.object({
    name: z.string().min(1, 'Name is required').max(50, 'Name must be 50 characters or less'),
})

/**
 * POST /api/game/sessions/[id]/join
 * 
 * Joins a game session as a player.
 * 
 * Request body: { name: string }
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
        const validationResult = joinSessionSchema.safeParse(body)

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

        let { name } = validationResult.data

        // Sanitize and validate player name
        name = sanitizePlayerName(name)
        const nameValidation = validatePlayerName(name)
        
        if (!nameValidation.isValid) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    nameValidation.error || 'Invalid player name'
                ),
                { status: 400 }
            )
        }

        // Verify session exists and is in lobby status
        const gameSession = await prisma.gameSession.findUnique({
            where: { id: sessionId },
            include: {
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

        if (gameSession.status !== 'lobby') {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Game session is not accepting new players. Status: ' + gameSession.status
                ),
                { status: 400 }
            )
        }

        // Check if player name already exists in this session
        const existingPlayer = gameSession.players.find((p) => p.name.toLowerCase() === name.toLowerCase())
        if (existingPlayer) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'A player with this name already exists in this session'
                ),
                { status: 400 }
            )
        }

        // Create player (name is already sanitized)
        const player = await prisma.player.create({
            data: {
                sessionId,
                name,
                score: 0,
            },
        })

        logger.info(LogCategory.API, 'player_joined', 'Player joined game session', {
            sessionId,
            playerId: player.id,
            playerName: player.name,
        })

        // Fetch updated session with all players
        const updatedSession = await prisma.gameSession.findUnique({
            where: { id: sessionId },
            include: {
                players: {
                    orderBy: { joinedAt: 'asc' },
                },
            },
        })

        if (!updatedSession) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.INTERNAL_ERROR,
                    'Failed to fetch updated session'
                ),
                { status: 500 }
            )
        }

        return NextResponse.json(
            createSuccessResponse({
                player: {
                    id: player.id,
                    name: player.name,
                    score: player.score,
                    joinedAt: player.joinedAt,
                },
                session: {
                    id: updatedSession.id,
                    status: updatedSession.status,
                    players: updatedSession.players.map((p) => ({
                        id: p.id,
                        name: p.name,
                        score: p.score,
                        joinedAt: p.joinedAt,
                    })),
                },
            }),
            { status: 201 }
        )
    } catch (error) {
        logger.error(LogCategory.API, 'player_join_error', 'Failed to join game session', {
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to join game session'
            ),
            { status: 500 }
        )
    }
}
