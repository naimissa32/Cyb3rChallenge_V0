/**
 * API Route: POST /api/conversation
 * 
 * Handles conversational challenge creation flow.
 * Processes user messages and returns assistant responses.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createConversationSession, processUserMessage, getConversationState } from '@/lib/services/chat-orchestrator'
import type { ChatResponse } from '@/types/conversation'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { rateLimit, DEFAULT_RATE_LIMIT } from '@/lib/middleware/rate-limit'
import { validateMessage, sanitizeForLLM } from '@/lib/utils/input-sanitizer'
import { logger, LogCategory } from '@/lib/utils/logger'
import { getCurrentUser } from '@/lib/middleware/auth'

/**
 * POST /api/conversation
 * 
 * Process a user message in the conversation flow.
 * 
 * Request body:
 * {
 *   message: string
 *   sessionId?: string  // Optional, will create new session if not provided
 * }
 */
export async function POST(request: NextRequest) {
    try {
        // Rate limiting: Only apply to messages that start generation
        // We'll check rate limit when user confirms generation (stage === 'confirm')
        // For now, apply a more lenient limit for conversation messages
        const rateLimitResult = rateLimit(request, {
            max: 20, // 20 messages per hour for conversation
            window: 60 * 60 * 1000, // 1 hour
        })

        if (rateLimitResult?.rateLimited) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.RATE_LIMIT_EXCEEDED,
                    `Rate limit exceeded. Maximum 20 messages per hour. Try again after ${new Date(rateLimitResult.resetAt).toLocaleTimeString()}.`
                ),
                {
                    status: 429,
                    headers: {
                        'X-RateLimit-Limit': '20',
                        'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
                        'X-RateLimit-Reset': rateLimitResult.resetAt.toString(),
                    },
                }
            )
        }

        const body = await request.json()
        const { message, sessionId } = body

        // Validate and sanitize message
        let sanitizedMessage: string
        try {
            sanitizedMessage = validateMessage(message)
        } catch (error) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    error instanceof Error ? error.message : 'Invalid message format'
                ),
                { status: 400 }
            )
        }

        // Get authenticated user
        const { user: authUser } = await getCurrentUser()
        const userId = authUser?.id

        let currentSessionId = sessionId

        // Create new session if not provided
        if (!currentSessionId) {
            const newSession = await createConversationSession(userId)
            currentSessionId = newSession.sessionId
        }

        // Get current state to check if we're about to start generation
        const currentState = await getConversationState(currentSessionId)
        const isAboutToGenerate = currentState?.stage === 'confirm' &&
            (sanitizedMessage.toLowerCase().includes('sí') ||
                sanitizedMessage.toLowerCase().includes('yes') ||
                sanitizedMessage.toLowerCase().includes('confirmar') ||
                sanitizedMessage.toLowerCase().includes('confirm'))

        // Apply stricter rate limiting when starting generation
        if (isAboutToGenerate) {
            const generationRateLimit = rateLimit(request, DEFAULT_RATE_LIMIT)
            if (generationRateLimit?.rateLimited) {
                return NextResponse.json(
                    createErrorResponse(
                        ApiErrorCode.RATE_LIMIT_EXCEEDED,
                        `Rate limit exceeded. Maximum ${DEFAULT_RATE_LIMIT.max} challenges per hour. Try again after ${new Date(generationRateLimit.resetAt).toLocaleTimeString()}.`
                    ),
                    {
                        status: 429,
                        headers: {
                            'X-RateLimit-Limit': DEFAULT_RATE_LIMIT.max.toString(),
                            'X-RateLimit-Remaining': generationRateLimit.remaining.toString(),
                            'X-RateLimit-Reset': generationRateLimit.resetAt.toString(),
                        },
                    }
                )
            }
        }

        // Sanitize for LLM (prevent prompt injection)
        const llmSafeMessage = sanitizeForLLM(sanitizedMessage)

        // Process user message
        const response: ChatResponse = await processUserMessage(currentSessionId, llmSafeMessage, userId)

        return NextResponse.json(
            createSuccessResponse({
                sessionId: currentSessionId,
                response: response.message || '',
                stage: response.stage,
                progress: response.progress,
                shouldStartGeneration: response.stage === 'generating',
            })
        )
    } catch (error) {
        logger.error(LogCategory.API, 'conversation_post', 'Failed to process conversation message', {
            sessionId: undefined,
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to process conversation message',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}

/**
 * GET /api/conversation?sessionId=...
 * 
 * Get current conversation state.
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const sessionId = searchParams.get('sessionId')

        if (!sessionId) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Session ID is required'
                ),
                { status: 400 }
            )
        }

        const state = await getConversationState(sessionId)

        if (!state) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.NOT_FOUND,
                    'Session not found or expired'
                ),
                { status: 404 }
            )
        }

        return NextResponse.json(
            createSuccessResponse({
                sessionId: state.sessionId,
                stage: state.stage,
                collected: state.collected,
                history: state.history,
            })
        )
    } catch (error) {
        logger.error(LogCategory.API, 'conversation_get', 'Failed to get conversation state', {
            sessionId: undefined,
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to get conversation state',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}
