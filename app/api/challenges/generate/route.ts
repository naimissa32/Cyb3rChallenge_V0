/**
 * API Route: POST /api/challenges/generate
 * 
 * Initiates challenge generation process.
 * Creates a conversation session and starts async generation.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createConversationSessionWithParams, updateConversationStage, startChallengeGeneration } from '@/lib/services/chat-orchestrator'
import type { ChallengeGenerationRequest, ChallengeGenerationResponse } from '@/types/api'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import type { FocusArea, AudienceLevel } from '@/types/conversation'
import { rateLimit, DEFAULT_RATE_LIMIT } from '@/lib/middleware/rate-limit'
import { validateTopic } from '@/lib/utils/input-sanitizer'

/**
 * POST /api/challenges/generate
 * 
 * Starts challenge generation process.
 * 
 * Request body:
 * {
 *   topic: string
 *   focus?: string
 *   audience?: string
 *   questionCount?: number
 *   includeCommands?: boolean
 *   warRoomMode?: boolean
 * }
 */
export async function POST(request: NextRequest) {
    try {
        // Rate limiting: 5 challenges per hour
        const rateLimitResult = rateLimit(request, DEFAULT_RATE_LIMIT)
        if (rateLimitResult?.rateLimited) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.RATE_LIMIT_EXCEEDED,
                    `Rate limit exceeded. Maximum ${DEFAULT_RATE_LIMIT.max} challenges per hour. Try again after ${new Date(rateLimitResult.resetAt).toLocaleTimeString()}.`
                ),
                {
                    status: 429,
                    headers: {
                        'X-RateLimit-Limit': DEFAULT_RATE_LIMIT.max.toString(),
                        'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
                        'X-RateLimit-Reset': rateLimitResult.resetAt.toString(),
                    },
                }
            )
        }

        // Parse request body
        const body: ChallengeGenerationRequest = await request.json()

        // Validate and sanitize topic
        let sanitizedTopic: string
        try {
            sanitizedTopic = validateTopic(body.topic)
        } catch (error) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    error instanceof Error ? error.message : 'Topic is required and must be a valid string'
                ),
                { status: 400 }
            )
        }

        // Get user ID from headers (if authenticated)
        const userId = request.headers.get('x-user-id') || undefined

        // Create conversation session with all parameters at once
        const session = await createConversationSessionWithParams(
            {
                topic: sanitizedTopic,
                focus: body.focus as FocusArea | undefined,
                audience: body.audience as AudienceLevel | undefined,
                questionCount: body.questionCount,
                includeCommands: body.includeCommands,
                warRoomMode: body.warRoomMode,
            },
            userId
        )

        // Move to generating stage
        await updateConversationStage(session.sessionId, 'generating')

        // Start generation process asynchronously
        // Note: This will run in background, we return immediately
        startChallengeGeneration(session.sessionId, (progress, message) => {
            // Progress updates can be sent via WebSocket or polling
            // For now, client will poll the status endpoint
            logger.info(LogCategory.GENERATION, 'generation_progress', `Generation progress: ${progress}%`, {
                sessionId: session.sessionId,
                data: { progress, message },
            })
        }).catch((error) => {
            logger.error(LogCategory.GENERATION, 'generation_error', 'Generation failed', {
                sessionId: session.sessionId,
                error: error instanceof Error ? error : new Error(String(error)),
            })
        })

        const response: ChallengeGenerationResponse = {
            success: true,
            sessionId: session.sessionId,
            message: 'Challenge generation started successfully',
        }

        return NextResponse.json(
            createSuccessResponse(response, 'Generation started'),
            { status: 202 } // Accepted - processing started
        )
    } catch (error) {
        logger.error(LogCategory.API, 'challenge_generate_post', 'Failed to start challenge generation', {
            sessionId: undefined,
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to start challenge generation',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}
