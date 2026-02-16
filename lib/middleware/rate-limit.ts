/**
 * Rate Limiting Middleware
 * 
 * Simple in-memory rate limiting for MVP.
 * Limits requests per IP/user to prevent abuse.
 * 
 * For production with multiple instances, consider using Redis.
 */

interface RateLimitOptions {
    max: number // Maximum number of requests
    window: number // Time window in milliseconds
}

interface RateLimitEntry {
    count: number
    resetAt: number // Timestamp when the window resets
}

// In-memory store: key -> { count, resetAt }
// Key format: "ip:${ip}" or "user:${userId}"
const rateLimitStore = new Map<string, RateLimitEntry>()

// Cleanup old entries every 5 minutes
const CLEANUP_INTERVAL = 5 * 60 * 1000 // 5 minutes

setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of rateLimitStore.entries()) {
        if (entry.resetAt < now) {
            rateLimitStore.delete(key)
        }
    }
}, CLEANUP_INTERVAL)

/**
 * Check if a request should be rate limited
 * 
 * @param identifier - IP address or user ID
 * @param options - Rate limit options (max requests, time window)
 * @returns true if request should be allowed, false if rate limited
 */
export function checkRateLimit(
    identifier: string,
    options: RateLimitOptions
): { allowed: boolean; remaining: number; resetAt: number } {
    const now = Date.now()
    const key = identifier

    // Get or create entry
    let entry = rateLimitStore.get(key)

    // If entry doesn't exist or window has expired, create new entry
    if (!entry || entry.resetAt < now) {
        entry = {
            count: 0,
            resetAt: now + options.window,
        }
        rateLimitStore.set(key, entry)
    }

    // Increment count
    entry.count++

    // Check if limit exceeded
    const allowed = entry.count <= options.max
    const remaining = Math.max(0, options.max - entry.count)

    return {
        allowed,
        remaining,
        resetAt: entry.resetAt,
    }
}

/**
 * Get client IP from Next.js request
 * 
 * @param request - Next.js request object (NextRequest or Request)
 * @returns IP address string
 */
export function getClientIP(request: Request | { headers: Headers }): string {
    const headers = request.headers
    
    // Try to get IP from various headers (for proxies/load balancers)
    const forwarded = headers.get('x-forwarded-for')
    if (forwarded) {
        // x-forwarded-for can contain multiple IPs, take the first one
        return forwarded.split(',')[0].trim()
    }

    const realIP = headers.get('x-real-ip')
    if (realIP) {
        return realIP
    }

    // Fallback (shouldn't happen in production with proper proxy)
    return 'unknown'
}

/**
 * Rate limit middleware for Next.js API routes
 * 
 * @param request - Next.js request object
 * @param options - Rate limit options
 * @returns Response with 429 status if rate limited, null if allowed
 */
export function rateLimit(
    request: Request,
    options: RateLimitOptions
): { rateLimited: boolean; remaining: number; resetAt: number } | null {
    // Get identifier (prefer user ID, fallback to IP)
    const userId = request.headers.get('x-user-id')
    const identifier = userId || getClientIP(request)

    const result = checkRateLimit(identifier, options)

    if (!result.allowed) {
        return {
            rateLimited: true,
            remaining: result.remaining,
            resetAt: result.resetAt,
        }
    }

    return null
}

/**
 * Default rate limit options for challenge generation
 * 5 challenges per hour
 */
export const DEFAULT_RATE_LIMIT: RateLimitOptions = {
    max: 5,
    window: 60 * 60 * 1000, // 1 hour
}
