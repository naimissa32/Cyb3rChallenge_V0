/**
 * API Route: GET /api/challenges/generate/[sessionId]
 * 
 * Gets the current status of challenge generation.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getConversationState } from '@/lib/services/chat-orchestrator'
import { prisma } from '@/lib/db/client'
import type { GenerationSessionStatus } from '@/types/api'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import type { Challenge } from '@/types/challenge'
import { logger, LogCategory } from '@/lib/utils/logger'

/**
 * GET /api/challenges/generate/[sessionId]
 * 
 * Returns the current status of challenge generation.
 */
export async function GET(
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

        // Get conversation state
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

        // Determine status based on stage
        let status: GenerationSessionStatus['status']
        let progress = 0
        let challenge: Challenge | undefined
        let error: string | undefined

        switch (state.stage) {
            case 'greeting':
            case 'topic':
            case 'focus':
            case 'audience':
            case 'format':
            case 'warroom':
            case 'confirm':
                status = 'pending'
                progress = 0
                break

            case 'generating':
                // Use actual progress from state
                status = 'generating'
                progress = state.progress ?? 50 // Use saved progress, default to 50 if not set
                break

            case 'completed':
                status = 'completed'
                progress = 100

                // Try to find the generated challenge
                // The challengeId is stored in collected params when generation completes
                const challengeId = (state.collected as any)?.challengeId
                if (challengeId) {
                    const dbChallenge = await prisma.challenge.findUnique({
                        where: { id: challengeId },
                        include: {
                            questions: {
                                include: {
                                    options: true,
                                },
                                orderBy: { order: 'asc' },
                            },
                        },
                    })

                    if (dbChallenge) {
                        challenge = {
                            id: dbChallenge.id,
                            title: dbChallenge.title,
                            scenario: dbChallenge.scenario,
                            creatorId: dbChallenge.creatorId,
                            researchSources: dbChallenge.researchSources
                                ? JSON.parse(dbChallenge.researchSources)
                                : null,
                            metadata: dbChallenge.metadata
                                ? JSON.parse(dbChallenge.metadata)
                                : null,
                            createdAt: dbChallenge.createdAt,
                            updatedAt: dbChallenge.updatedAt,
                            status: dbChallenge.status as 'draft' | 'published' | 'archived',
                            questions: dbChallenge.questions.map((q) => ({
                                id: q.id,
                                challengeId: q.challengeId,
                                type: q.type as 'multiple-choice' | 'open-ended',
                                text: q.text,
                                correctAnswer: q.correctAnswer,
                                explanation: q.explanation,
                                sources: q.sources ? JSON.parse(q.sources) : [],
                                order: q.order,
                                options: q.options.map((opt) => ({
                                    id: opt.id,
                                    questionId: opt.questionId,
                                    text: opt.text,
                                    order: opt.order,
                                })),
                            })),
                        }
                    }
                }
                break

            case 'error':
                status = 'error'
                progress = 0
                error = 'An error occurred during generation'
                break

            default:
                status = 'pending'
                progress = 0
        }

        const response: GenerationSessionStatus = {
            status,
            progress,
            message: state.progressMessage || undefined, // Include progress message
            ...(challenge && { challenge }),
            ...(error && { error }),
        }

        return NextResponse.json(createSuccessResponse(response))
    } catch (error) {
        const { sessionId } = await params
        logger.error(LogCategory.API, 'challenge_generate_get', 'Failed to get generation status', {
            sessionId,
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to get generation status',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}
