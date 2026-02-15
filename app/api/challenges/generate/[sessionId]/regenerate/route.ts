/**
 * API Route: POST /api/challenges/generate/[sessionId]/regenerate
 * 
 * Regenerates a challenge with optional modifications.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getConversationState, updateConversationStage, startChallengeGeneration } from '@/lib/services/chat-orchestrator'
import type { GenerationSessionStatus } from '@/types/api'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'

interface RegenerateRequest {
    modifications?: {
        focus?: string
        questionCount?: number
        audience?: string
        includeCommands?: boolean
        warRoomMode?: boolean
    }
}

/**
 * POST /api/challenges/generate/[sessionId]/regenerate
 * 
 * Regenerates challenge with optional modifications.
 */
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ sessionId: string }> }
) {
    try {
        const { sessionId } = await params

        if (!sessionId || typeof sessionId !== 'string') {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Session ID is required'
                ),
                { status: 400 }
            )
        }

        // Get current state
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

        // Parse request body
        const body: RegenerateRequest = await request.json()

        // Apply modifications if provided
        if (body.modifications) {
            const updatedCollected = { ...state.collected }

            if (body.modifications.focus !== undefined) {
                updatedCollected.focus = body.modifications.focus as any
            }
            if (body.modifications.questionCount !== undefined) {
                updatedCollected.questionCount = body.modifications.questionCount
            }
            if (body.modifications.audience !== undefined) {
                updatedCollected.audience = body.modifications.audience as any
            }
            if (body.modifications.includeCommands !== undefined) {
                updatedCollected.includeCommands = body.modifications.includeCommands
            }
            if (body.modifications.warRoomMode !== undefined) {
                updatedCollected.warRoomMode = body.modifications.warRoomMode
            }

            // Update state with modifications
            await updateConversationStage(sessionId, 'generating', updatedCollected)
        } else {
            // Reset to generating stage
            await updateConversationStage(sessionId, 'generating')
        }

        // Start regeneration process
        startChallengeGeneration(sessionId, (progress, message) => {
            console.log(`[Regeneration ${sessionId}] ${progress}%: ${message}`)
        }).catch((error) => {
            console.error(`[Regeneration ${sessionId}] Error:`, error)
        })

        const response: GenerationSessionStatus = {
            status: 'generating',
            progress: 0,
        }

        return NextResponse.json(
            createSuccessResponse(response, 'Regeneration started'),
            { status: 202 }
        )
    } catch (error) {
        console.error(`[POST /api/challenges/generate/${(await params).sessionId}/regenerate] Error:`, error)

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to regenerate challenge',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}
