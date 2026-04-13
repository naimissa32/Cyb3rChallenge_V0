/**
 * Rate Limiting Middleware
 * 
 * Simple in-memory rate limiting for MVP.
 * For production, consider using Redis or a dedicated rate limiting service.
 */

import { NextRequest } from 'next/server'
import { logger, LogCategory } from '@/lib/utils/logger'

interface RateLimitEntry {
  count: number
  resetTime: number
}

// In-memory store (Map<key, RateLimitEntry>)
const rateLimitStore = new Map<string, RateLimitEntry>()

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now) {
      rateLimitStore.delete(key)
    }
  }
}, 5 * 60 * 1000)

export interface RateLimitConfig {
  maxRequests: number
  windowMs: number // Time window in milliseconds
}

export const DEFAULT_RATE_LIMITS: Record<string, RateLimitConfig> = {
  '/api/simulation/refine': {
    maxRequests: 10, // 10 chat messages per minute — conversational cadence
    windowMs: 60 * 1000,
  },
  '/api/conversation': {
    maxRequests: 10, // 10 messages per minute
    windowMs: 60 * 1000,
  },
  '/api/challenges/generate': {
    maxRequests: 5, // 5 challenges per hour
    windowMs: 60 * 60 * 1000,
  },
  '/api/game/sessions': {
    maxRequests: 10, // 10 game sessions per hour
    windowMs: 60 * 60 * 1000,
  },
}

/**
 * Get rate limit key from request
 * Uses IP address and user ID (if authenticated) for identification
 */
async function getRateLimitKey(
  request: NextRequest,
  endpoint: string
): Promise<string> {
  // Try to get user ID from auth
  let userId = 'anonymous'

  try {
    // Import here to avoid circular dependencies
    const { getCurrentUser } = await import('@/lib/middleware/auth')
    const { user } = await getCurrentUser()
    if (user?.id) {
      userId = user.id
    }
  } catch (error) {
    // If auth fails, use IP only
  }

  // Get IP address
  const ip = request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    'unknown'

  // Combine endpoint, user ID, and IP for key
  return `${endpoint}:${userId}:${ip}`
}

/**
 * Check if request exceeds rate limit
 * 
 * @param request - Next.js request object
 * @param endpoint - API endpoint path
 * @param config - Rate limit configuration (optional, uses default if not provided)
 * @returns Object with `allowed` boolean and `retryAfter` seconds if not allowed
 */
export async function checkRateLimit(
  request: NextRequest,
  endpoint: string,
  config?: RateLimitConfig
): Promise<{ allowed: boolean; retryAfter?: number; remaining?: number }> {
  const key = await getRateLimitKey(request, endpoint)
  const limitConfig = config || DEFAULT_RATE_LIMITS[endpoint] || {
    maxRequests: 10,
    windowMs: 60 * 1000, // Default: 10 requests per minute
  }

  const now = Date.now()
  const entry = rateLimitStore.get(key)

  // If no entry or reset time passed, create new entry
  if (!entry || entry.resetTime < now) {
    rateLimitStore.set(key, {
      count: 1,
      resetTime: now + limitConfig.windowMs,
    })
    return {
      allowed: true,
      remaining: limitConfig.maxRequests - 1,
    }
  }

  // Check if limit exceeded
  if (entry.count >= limitConfig.maxRequests) {
    const retryAfter = Math.ceil((entry.resetTime - now) / 1000)

    logger.warn(LogCategory.API, 'rate_limit_exceeded', 'Rate limit exceeded', {
      data: {
        endpoint,
        key,
        count: entry.count,
        limit: limitConfig.maxRequests,
        retryAfter,
      },
    })

    return {
      allowed: false,
      retryAfter,
      remaining: 0,
    }
  }

  // Increment count
  entry.count++
  rateLimitStore.set(key, entry)

  return {
    allowed: true,
    remaining: limitConfig.maxRequests - entry.count,
  }
}

/**
 * Rate limit middleware wrapper
 * 
 * Usage:
 * ```typescript
 * const rateLimitResult = await checkRateLimit(request, '/api/conversation')
 * if (!rateLimitResult.allowed) {
 *   return NextResponse.json(
 *     createErrorResponse(
 *       ApiErrorCode.RATE_LIMIT_EXCEEDED,
 *       `Rate limit exceeded. Please try again in ${rateLimitResult.retryAfter} seconds.`
 *     ),
 *     {
 *       status: 429,
 *       headers: {
 *         'Retry-After': String(rateLimitResult.retryAfter),
 *         'X-RateLimit-Remaining': String(rateLimitResult.remaining || 0),
 *       },
 *     }
 *   )
 * }
 * ```
 */
export async function rateLimitMiddleware(
  request: NextRequest,
  endpoint: string,
  config?: RateLimitConfig
) {
  const result = await checkRateLimit(request, endpoint, config)

  if (!result.allowed) {
    const { createErrorResponse } = await import('@/types/api')
    const { ApiErrorCode } = await import('@/types/api')
    const { NextResponse } = await import('next/server')

    return NextResponse.json(
      createErrorResponse(
        ApiErrorCode.RATE_LIMIT_EXCEEDED,
        `Rate limit exceeded. Please try again in ${result.retryAfter} seconds.`
      ),
      {
        status: 429,
        headers: {
          'Retry-After': String(result.retryAfter),
          'X-RateLimit-Remaining': String(result.remaining || 0),
        },
      }
    )
  }

  return null
}

/**
 * Legacy rate limit function for backward compatibility
 * 
 * @deprecated Use checkRateLimit instead
 */
export function rateLimit(
  request: NextRequest,
  config: { max: number; window: number }
): { rateLimited: boolean; remaining: number; resetAt: number } | null {
  // This is a synchronous wrapper for the async checkRateLimit
  // For MVP, we'll use a simplified synchronous version
  const ip = request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    'unknown'
  const key = `legacy:${ip}`

  const now = Date.now()
  const entry = rateLimitStore.get(key)

  if (!entry || entry.resetTime < now) {
    rateLimitStore.set(key, {
      count: 1,
      resetTime: now + config.window,
    })
    return {
      rateLimited: false,
      remaining: config.max - 1,
      resetAt: now + config.window,
    }
  }

  if (entry.count >= config.max) {
    return {
      rateLimited: true,
      remaining: 0,
      resetAt: entry.resetTime,
    }
  }

  entry.count++
  rateLimitStore.set(key, entry)

  return {
    rateLimited: false,
    remaining: config.max - entry.count,
    resetAt: entry.resetTime,
  }
}

/**
 * Default rate limit configuration for legacy usage
 */
export const DEFAULT_RATE_LIMIT = {
  max: 5,
  window: 60 * 60 * 1000, // 1 hour
}
