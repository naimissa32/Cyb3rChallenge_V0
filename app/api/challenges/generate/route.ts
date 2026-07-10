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
import type { FocusArea, AudienceLevel, NewsContext } from '@/types/conversation'
import { checkRateLimit, DEFAULT_RATE_LIMITS } from '@/lib/middleware/rate-limit'
import { getCurrentUser } from '@/lib/middleware/auth'
import { newsContextSchema } from '@/lib/validations/challenge'
import { validateTopic } from '@/lib/utils/input-sanitizer'
import { logger, LogCategory } from '@/lib/utils/logger'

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
        const rateLimitResult = await checkRateLimit(
            request,
            '/api/challenges/generate',
            DEFAULT_RATE_LIMITS['/api/challenges/generate']
        )

        if (!rateLimitResult.allowed) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.RATE_LIMIT_EXCEEDED,
                    `Rate limit exceeded. Maximum ${DEFAULT_RATE_LIMITS['/api/challenges/generate'].maxRequests} challenges per hour. Please try again in ${rateLimitResult.retryAfter} seconds.`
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

        // Resolve the authenticated user from the Supabase session so the
        // challenge is owned by its creator and shows up in their library.
        // The x-user-id header is kept only as a fallback for legacy clients.
        const { user: authUser } = await getCurrentUser()
        const userId = authUser?.id || request.headers.get('x-user-id') || undefined

        // Optional news provenance (create-from-news flow)
        let newsContext: NewsContext | undefined
        if (body.newsContext) {
            const parsed = newsContextSchema.safeParse(body.newsContext)
            if (!parsed.success) {
                return NextResponse.json(
                    createErrorResponse(
                        ApiErrorCode.VALIDATION_ERROR,
                        'Invalid news context',
                        parsed.error.flatten()
                    ),
                    { status: 400 }
                )
            }
            newsContext = parsed.data
        }

        // Create conversation session with all parameters at once
        const session = await createConversationSessionWithParams(
            {
                topic: sanitizedTopic,
                focus: body.focus as FocusArea | undefined,
                audience: body.audience as AudienceLevel | undefined,
                questionCount: body.questionCount,
                includeCommands: body.includeCommands,
                warRoomMode: body.warRoomMode,
                newsContext,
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
