/**
 * API Route: /api/challenges/[id]
 * 
 * Handles operations for a specific challenge:
 * - GET: Get challenge by ID
 * - PUT: Update challenge
 * - DELETE: Delete challenge
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import type { Challenge, ChallengeCreateInput } from '@/types/challenge'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { getCurrentUser } from '@/lib/middleware/auth'
import { logger, LogCategory } from '@/lib/utils/logger'
import { challengeUpdateSchema } from '@/lib/validations/challenge'

/**
 * GET /api/challenges/[id]
 * 
 * Gets a specific challenge by ID.
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params

        if (!id || typeof id !== 'string') {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Challenge ID is required'
                ),
                { status: 400 }
            )
        }

        // Get authenticated user
        const { user: authUser } = await getCurrentUser()
        const userId = authUser?.id

        // Fetch challenge
        const challenge = await prisma.challenge.findUnique({
            where: { id },
            include: {
                questions: {
                    include: {
                        options: true,
                    },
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

        // Check authorization (if user is not the creator, they can still view published challenges).
        // There is no anonymous-session tracking, so an anonymous (creatorId === null) draft cannot
        // be scoped to "its" creator — it must stay 403 for everyone except once published, same as
        // any other unowned/draft content. Do not special-case creatorId === null here: doing so would
        // make every anonymously-created draft (including correctAnswer/explanation) world-readable.
        if (challenge.status !== 'published' && challenge.creatorId !== userId) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.FORBIDDEN,
                    'You do not have permission to view this challenge'
                ),
                { status: 403 }
            )
        }

        // Transform to Challenge type
        const response: Challenge = {
            id: challenge.id,
            title: challenge.title,
            scenario: challenge.scenario,
            creatorId: challenge.creatorId,
            researchSources: challenge.researchSources
                ? JSON.parse(challenge.researchSources)
                : null,
            metadata: challenge.metadata ? JSON.parse(challenge.metadata) : null,
            createdAt: challenge.createdAt,
            updatedAt: challenge.updatedAt,
            status: challenge.status as 'draft' | 'published' | 'archived',
            questions: challenge.questions.map((q) => ({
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

        return NextResponse.json(createSuccessResponse(response))
    } catch (error) {
        logger.error(LogCategory.API, 'challenges_get_by_id', 'Failed to get challenge', {
            sessionId: undefined,
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to get challenge',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}

/**
 * PUT /api/challenges/[id]
 * 
 * Updates a challenge.
 * 
 * Request body: Partial<ChallengeCreateInput>
 */
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params

        if (!id || typeof id !== 'string') {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Challenge ID is required'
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
                    'Authentication required to update challenges'
                ),
                { status: 401 }
            )
        }
        
        const userId = authUser.id

        // Check if challenge exists and user has permission
        const existing = await prisma.challenge.findUnique({
            where: { id },
        })

        if (!existing) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.NOT_FOUND,
                    'Challenge not found'
                ),
                { status: 404 }
            )
        }

        if (existing.creatorId !== userId) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.FORBIDDEN,
                    'You do not have permission to update this challenge'
                ),
                { status: 403 }
            )
        }

        // Parse and validate request body
        const rawBody = await request.json()
        const parsed = challengeUpdateSchema.safeParse(rawBody)

        if (!parsed.success) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Invalid challenge update payload',
                    parsed.error.flatten()
                ),
                { status: 400 }
            )
        }

        const body: Partial<ChallengeCreateInput> = parsed.data

        // Update challenge
        const challenge = await prisma.challenge.update({
            where: { id },
            data: {
                ...(body.title && { title: body.title }),
                ...(body.scenario && { scenario: body.scenario }),
                ...(body.researchSources && {
                    researchSources: JSON.stringify(body.researchSources),
                }),
                ...(body.metadata && { metadata: JSON.stringify(body.metadata) }),
                ...(body.status && { status: body.status }),
            },
            include: {
                questions: {
                    include: {
                        options: true,
                    },
                    orderBy: { order: 'asc' },
                },
            },
        })

        // If questions are provided, update them using a transaction for atomicity
        const questions = body.questions
        if (questions) {
            const updated = await prisma.$transaction(async (tx) => {
                // Delete existing questions (cascade will delete options)
                await tx.question.deleteMany({
                    where: { challengeId: id },
                })

                // Create all questions with their options in one transaction
                const createdQuestions = await Promise.all(
                    questions.map(async (q, index) => {
                        const question = await tx.question.create({
                            data: {
                                challengeId: id,
                                type: q.type,
                                text: q.text,
                                correctAnswer: typeof q.correctAnswer === 'number'
                                    ? q.correctAnswer.toString()
                                    : q.correctAnswer,
                                explanation: q.explanation,
                                sources: JSON.stringify(q.sources || []),
                                order: q.order ?? index,
                                // Create options inline for multiple-choice questions
                                options: q.type === 'multiple-choice' && q.options
                                    ? {
                                          create: q.options.map((opt, optIndex) => ({
                                              text: opt.text,
                                              order: opt.order ?? optIndex,
                                          })),
                                      }
                                    : undefined,
                            },
                            include: {
                                options: true,
                            },
                        })
                        return question
                    })
                )

                // Fetch the complete updated challenge
                return await tx.challenge.findUnique({
                    where: { id },
                    include: {
                        questions: {
                            include: {
                                options: true,
                            },
                            orderBy: { order: 'asc' },
                        },
                    },
                })
            })

            if (updated) {
                const response: Challenge = {
                    id: updated.id,
                    title: updated.title,
                    scenario: updated.scenario,
                    creatorId: updated.creatorId,
                    researchSources: updated.researchSources
                        ? JSON.parse(updated.researchSources)
                        : null,
                    metadata: updated.metadata ? JSON.parse(updated.metadata) : null,
                    createdAt: updated.createdAt,
                    updatedAt: updated.updatedAt,
                    status: updated.status as 'draft' | 'published' | 'archived',
                    questions: updated.questions.map((q) => ({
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

                return NextResponse.json(
                    createSuccessResponse(response, 'Challenge updated successfully')
                )
            }
        }

        // Transform to Challenge type
        const response: Challenge = {
            id: challenge.id,
            title: challenge.title,
            scenario: challenge.scenario,
            creatorId: challenge.creatorId,
            researchSources: challenge.researchSources
                ? JSON.parse(challenge.researchSources)
                : null,
            metadata: challenge.metadata ? JSON.parse(challenge.metadata) : null,
            createdAt: challenge.createdAt,
            updatedAt: challenge.updatedAt,
            status: challenge.status as 'draft' | 'published' | 'archived',
            questions: challenge.questions.map((q) => ({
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

        return NextResponse.json(
            createSuccessResponse(response, 'Challenge updated successfully')
        )
    } catch (error) {
        logger.error(LogCategory.API, 'challenges_put', 'Failed to update challenge', {
            sessionId: undefined,
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to update challenge',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}

/**
 * DELETE /api/challenges/[id]
 * 
 * Deletes a challenge.
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params

        if (!id || typeof id !== 'string') {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Challenge ID is required'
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
                    'Authentication required to delete challenges'
                ),
                { status: 401 }
            )
        }
        
        const userId = authUser.id

        // Check if challenge exists and user has permission
        const existing = await prisma.challenge.findUnique({
            where: { id },
        })

        if (!existing) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.NOT_FOUND,
                    'Challenge not found'
                ),
                { status: 404 }
            )
        }

        if (existing.creatorId !== userId) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.FORBIDDEN,
                    'You do not have permission to delete this challenge'
                ),
                { status: 403 }
            )
        }

        // Delete challenge (cascade will delete questions, options, etc.)
        await prisma.challenge.delete({
            where: { id },
        })

        return NextResponse.json(
            createSuccessResponse(null, 'Challenge deleted successfully')
        )
    } catch (error) {
        logger.error(LogCategory.API, 'challenges_delete', 'Failed to delete challenge', {
            sessionId: undefined,
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to delete challenge',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}
