/**
 * API Route: GET /api/logs/[sessionId]
 * 
 * Returns structured logs for a specific session for troubleshooting.
 */

import { NextRequest, NextResponse } from 'next/server'
import { logger } from '@/lib/utils/logger'
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from '@/types/api'

/**
 * GET /api/logs/[sessionId]
 * 
 * Returns all logs for a specific session.
 * 
 * Query parameters:
 * - level: Filter by log level (DEBUG, INFO, WARN, ERROR)
 * - category: Filter by category (CONVERSATION, RESEARCH, LLM, GENERATION, etc.)
 * - format: 'json' (default) or 'summary'
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ sessionId: string }> }
) {
    try {
        const { sessionId } = await params
        const { searchParams } = new URL(request.url)
        
        const level = searchParams.get('level')
        const category = searchParams.get('category')
        const format = searchParams.get('format') || 'json'

        if (!sessionId) {
            return NextResponse.json(
                createErrorResponse(
                    ApiErrorCode.VALIDATION_ERROR,
                    'Session ID is required'
                ),
                { status: 400 }
            )
        }

        // Get logs for session
        let logs = logger.getSessionLogs(sessionId)

        // Apply filters
        if (level) {
            logs = logs.filter(log => log.level === level.toUpperCase())
        }

        if (category) {
            logs = logs.filter(log => log.category === category.toUpperCase())
        }

        // Return format
        if (format === 'summary') {
            const summary = logger.getSummary(sessionId)
            return NextResponse.json(
                createSuccessResponse({
                    sessionId,
                    summary,
                    totalLogs: logs.length,
                })
            )
        }

        // Default: return all logs as JSON
        return NextResponse.json(
            createSuccessResponse({
                sessionId,
                logs,
                total: logs.length,
            })
        )
    } catch (error) {
        console.error(`[GET /api/logs/${(await params).sessionId}] Error:`, error)

        return NextResponse.json(
            createErrorResponse(
                ApiErrorCode.INTERNAL_ERROR,
                'Failed to get logs',
                error instanceof Error ? error.message : String(error)
            ),
            { status: 500 }
        )
    }
}
