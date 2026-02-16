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
        const body = await request.json()
        const { message, sessionId } = body

        // Validate message
        if (!message || typeof message !== 'string' || message.trim().length === 0) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Message is required and must be a non-empty string'
                ),
                { status: 400 }
            )
        }

        // Get user ID from headers (if authenticated)
        const userId = request.headers.get('x-user-id') || undefined

        let currentSessionId = sessionId

        // Create new session if not provided
        if (!currentSessionId) {
            const newSession = await createConversationSession(userId)
            currentSessionId = newSession.sessionId
        }

        // Process user message
        const response: ChatResponse = await processUserMessage(currentSessionId, message.trim())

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
        console.error('[POST /api/conversation] Error:', error)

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
        console.error('[GET /api/conversation] Error:', error)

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
