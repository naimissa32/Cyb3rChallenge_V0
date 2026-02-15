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
        // Parse request body
        const body: ChallengeGenerationRequest = await request.json()

        // Validate required fields
        if (!body.topic || typeof body.topic !== 'string' || body.topic.trim().length === 0) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Topic is required and must be a non-empty string'
                ),
                { status: 400 }
            )
        }

        // Get user ID from headers (if authenticated)
        const userId = request.headers.get('x-user-id') || undefined

        // Create conversation session with all parameters at once
        const session = await createConversationSessionWithParams(
            {
                topic: body.topic,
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
            console.log(`[Generation ${session.sessionId}] ${progress}%: ${message}`)
        }).catch((error) => {
            console.error(`[Generation ${session.sessionId}] Error:`, error)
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
        console.error('[POST /api/challenges/generate] Error:', error)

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
