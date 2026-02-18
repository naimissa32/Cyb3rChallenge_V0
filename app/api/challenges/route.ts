/**
 * API Route: /api/challenges
 * 
 * Handles CRUD operations for challenges:
 * - POST: Save a new challenge
 * - GET: List challenges for the current user
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import type { Challenge, ChallengeCreateInput } from '@/types/challenge'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'
import { getCurrentUser } from '@/lib/middleware/auth'
import { logger, LogCategory } from '@/lib/utils/logger'

/**
 * POST /api/challenges
 * 
 * Saves a new challenge to the database.
 * 
 * Request body: ChallengeCreateInput
 */
export async function POST(request: NextRequest) {
    try {
        // Get authenticated user
        const { user: authUser, error: authError } = await getCurrentUser()

        if (authError || !authUser) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.UNAUTHORIZED,
                    'Authentication required to create challenges'
                ),
                { status: 401 }
            )
        }

        const userId = authUser.id

        // Parse request body
        const body: ChallengeCreateInput = await request.json()

        // Validate required fields
        if (!body.title || typeof body.title !== 'string' || body.title.trim().length === 0) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Title is required and must be a non-empty string'
                ),
                { status: 400 }
            )
        }

        if (!body.scenario || typeof body.scenario !== 'string' || body.scenario.trim().length === 0) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Scenario is required and must be a non-empty string'
                ),
                { status: 400 }
            )
        }

        if (!body.questions || !Array.isArray(body.questions) || body.questions.length === 0) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Questions array is required and must contain at least one question'
                ),
                { status: 400 }
            )
        }

        // Create challenge with questions and options
        const challenge = await prisma.challenge.create({
            data: {
                title: body.title,
                scenario: body.scenario,
                creatorId: userId || null,
                status: 'draft',
                researchSources: body.researchSources
                    ? JSON.stringify(body.researchSources)
                    : null,
                metadata: body.metadata ? JSON.stringify(body.metadata) : null,
                questions: {
                    create: body.questions.map((q, index) => ({
                        type: q.type,
                        text: q.text,
                        correctAnswer: typeof q.correctAnswer === 'number'
                            ? q.correctAnswer.toString()
                            : q.correctAnswer,
                        explanation: q.explanation,
                        sources: JSON.stringify(q.sources || []),
                        order: q.order ?? index,
                        options: q.type === 'multiple-choice' && q.options
                            ? {
                                create: q.options.map((opt, optIndex) => ({
                                    text: opt.text,
                                    order: opt.order ?? optIndex,
                                })),
                            }
                            : undefined,
                    })),
                },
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
            createSuccessResponse(response, 'Challenge saved successfully'),
            { status: 201 }
        )
    } catch (error) {
        logger.error(LogCategory.API, 'challenges_post', 'Failed to save challenge', {
            sessionId: undefined,
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to save challenge',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}

/**
 * GET /api/challenges
 * 
 * Lists challenges for the current user.
 * 
 * Query params:
 * - status?: 'draft' | 'published' | 'archived'
 * - limit?: number (default: 50)
 * - offset?: number (default: 0)
 */
export async function GET(request: NextRequest) {
    try {
        // Get authenticated user
        const { user: authUser } = await getCurrentUser()
        const userId = authUser?.id

        // Parse query params
        const searchParams = request.nextUrl.searchParams
        const status = searchParams.get('status') as 'draft' | 'published' | 'archived' | null
        const limit = parseInt(searchParams.get('limit') || '50', 10)
        const offset = parseInt(searchParams.get('offset') || '0', 10)

        // Build where clause
        const where: any = {}
        if (userId) {
            where.creatorId = userId
        }
        if (status) {
            where.status = status
        }

        // Fetch challenges
        const [challenges, total] = await Promise.all([
            prisma.challenge.findMany({
                where,
                include: {
                    questions: {
                        include: {
                            options: true,
                        },
                        orderBy: { order: 'asc' },
                    },
                },
                orderBy: { createdAt: 'desc' },
                take: limit,
                skip: offset,
            }),
            prisma.challenge.count({ where }),
        ])

        // Transform to Challenge type
        const response: Challenge[] = challenges.map((challenge) => ({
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
        }))

        return NextResponse.json(
            createSuccessResponse({
                challenges: response,
                total,
                limit,
                offset,
            })
        )
    } catch (error) {
        logger.error(LogCategory.API, 'challenges_get', 'Failed to list challenges', {
            sessionId: undefined,
            error: error instanceof Error ? error : new Error(String(error)),
        })

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to list challenges',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}
