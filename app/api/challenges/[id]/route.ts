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

        // Get user ID from headers (if authenticated)
        const userId = request.headers.get('x-user-id') || undefined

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

        // Check authorization (if user is not the creator, they can still view published challenges)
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
        console.error(`[GET /api/challenges/${(await params).id}] Error:`, error)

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

        // Get user ID from headers (if authenticated)
        const userId = request.headers.get('x-user-id') || undefined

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

        // Parse request body
        const body: Partial<ChallengeCreateInput> = await request.json()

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

        // If questions are provided, update them
        if (body.questions) {
            // Delete existing questions (cascade will delete options)
            await prisma.question.deleteMany({
                where: { challengeId: id },
            })

            // Create new questions
            await prisma.question.createMany({
                data: body.questions.map((q, index) => ({
                    challengeId: id,
                    type: q.type,
                    text: q.text,
                    correctAnswer: typeof q.correctAnswer === 'number'
                        ? q.correctAnswer.toString()
                        : q.correctAnswer,
                    explanation: q.explanation,
                    sources: JSON.stringify(q.sources || []),
                    order: q.order ?? index,
                })),
            })

            // Create options for multiple-choice questions
            // First, fetch all questions to get their IDs
            const createdQuestions = await prisma.question.findMany({
                where: { challengeId: id },
                orderBy: { order: 'asc' },
            })

            // Create options for each multiple-choice question
            for (const [index, q] of body.questions.entries()) {
                if (q.type === 'multiple-choice' && q.options) {
                    const question = createdQuestions[index]
                    if (question) {
                        await prisma.option.createMany({
                            data: q.options.map((opt, optIndex) => ({
                                questionId: question.id,
                                text: opt.text,
                                order: opt.order ?? optIndex,
                            })),
                        })
                    }
                }
            }

            // Fetch updated challenge
            const updated = await prisma.challenge.findUnique({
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
        console.error(`[PUT /api/challenges/${(await params).id}] Error:`, error)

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

        // Get user ID from headers (if authenticated)
        const userId = request.headers.get('x-user-id') || undefined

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
        console.error(`[DELETE /api/challenges/${(await params).id}] Error:`, error)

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
