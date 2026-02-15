/**
 * Research Cache System
 * 
 * Caches research results to avoid redundant API calls.
 * Uses Supabase PostgreSQL if available, falls back to in-memory cache for MVP.
 */

import { prisma } from '@/lib/db/client'
import type { ResearchQuery, CompleteResearchResult } from '@/types/research'
import { createHash } from 'crypto'

const CACHE_TTL_HOURS = 24
const CACHE_TTL_MS = CACHE_TTL_HOURS * 60 * 60 * 1000

// In-memory cache fallback (for MVP when Supabase is not configured)
const memoryCache = new Map<string, { data: CompleteResearchResult; expiresAt: number }>()

/**
 * Generate cache key from research query
 */
function generateCacheKey(query: ResearchQuery): string {
    const keyData = {
        topic: query.topic.toLowerCase().trim(),
        keywords: (query.keywords || []).sort().join(','),
        services: (query.services || []).sort().join(','),
        timeRange: typeof query.timeRange === 'string'
            ? query.timeRange
            : query.timeRange
                ? `${query.timeRange.start.toISOString()}-${query.timeRange.end.toISOString()}`
                : 'all',
        maxResults: query.maxResults || 20,
        focus: query.focus || 'all',
    }

    const keyString = JSON.stringify(keyData)
    return createHash('sha256').update(keyString).digest('hex')
}

/**
 * Check if cache entry is expired
 */
function isExpired(expiresAt: Date | string): boolean {
    const expires = typeof expiresAt === 'string' ? new Date(expiresAt) : expiresAt
    return expires.getTime() < Date.now()
}

/**
 * Get cached research result
 * 
 * @param query - Research query
 * @returns Cached result if available and not expired, null otherwise
 */
export async function getCachedResearch(query: ResearchQuery): Promise<CompleteResearchResult | null> {
    const cacheKey = generateCacheKey(query)

    try {
        // Try Supabase first
        if (process.env.DATABASE_URL) {
            try {
                const cached = await prisma.researchCache.findUnique({
                    where: { cacheKey },
                })

                if (cached && !isExpired(cached.expiresAt)) {
                    // Parse JSON data
                    const data = JSON.parse(cached.data) as CompleteResearchResult
                    return data
                }

                // If expired, delete it
                if (cached && isExpired(cached.expiresAt)) {
                    await prisma.researchCache.delete({
                        where: { cacheKey },
                    })
                }
            } catch (error) {
                // If Prisma fails (e.g., table doesn't exist yet), fall back to memory cache
                console.warn('Supabase cache unavailable, using memory cache:', error)
            }
        }

        // Fallback to memory cache
        const cached = memoryCache.get(cacheKey)
        if (cached && !isExpired(new Date(cached.expiresAt))) {
            return cached.data
        }

        // Remove expired entry
        if (cached && isExpired(new Date(cached.expiresAt))) {
            memoryCache.delete(cacheKey)
        }

        return null
    } catch (error) {
        console.error('Error getting cached research:', error)
        return null // Fail gracefully
    }
}

/**
 * Cache research result
 * 
 * @param query - Research query
 * @param result - Research result to cache
 */
export async function cacheResearch(
    query: ResearchQuery,
    result: CompleteResearchResult
): Promise<void> {
    const cacheKey = generateCacheKey(query)
    const expiresAt = new Date(Date.now() + CACHE_TTL_MS)

    try {
        // Try Supabase first
        if (process.env.DATABASE_URL) {
            try {
                await prisma.researchCache.upsert({
                    where: { cacheKey },
                    create: {
                        cacheKey,
                        data: JSON.stringify(result),
                        expiresAt,
                    },
                    update: {
                        data: JSON.stringify(result),
                        expiresAt,
                    },
                })
                return // Successfully cached in Supabase
            } catch (error) {
                // If Prisma fails (e.g., table doesn't exist yet), fall back to memory cache
                console.warn('Supabase cache unavailable, using memory cache:', error)
            }
        }

        // Fallback to memory cache
        memoryCache.set(cacheKey, {
            data: result,
            expiresAt: expiresAt.getTime(),
        })

        // Clean up old memory cache entries periodically (keep last 100)
        if (memoryCache.size > 100) {
            const entries = Array.from(memoryCache.entries())
            entries.sort((a, b) => b[1].expiresAt - a[1].expiresAt)
            const toKeep = entries.slice(0, 100)
            memoryCache.clear()
            toKeep.forEach(([key, value]) => memoryCache.set(key, value))
        }
    } catch (error) {
        console.error('Error caching research:', error)
        // Don't throw - caching is not critical
    }
}

/**
 * Invalidate cache for a specific query
 */
export async function invalidateCache(query: ResearchQuery): Promise<void> {
    const cacheKey = generateCacheKey(query)

    try {
        // Try Supabase first
        if (process.env.DATABASE_URL) {
            try {
                await prisma.researchCache.delete({
                    where: { cacheKey },
                }).catch(() => {
                    // Ignore if doesn't exist
                })
            } catch (error) {
                // Ignore Supabase errors
            }
        }

        // Remove from memory cache
        memoryCache.delete(cacheKey)
    } catch (error) {
        console.error('Error invalidating cache:', error)
    }
}

/**
 * Clear all expired cache entries
 */
export async function clearExpiredCache(): Promise<void> {
    try {
        // Clear expired entries from Supabase
        if (process.env.DATABASE_URL) {
            try {
                await prisma.researchCache.deleteMany({
                    where: {
                        expiresAt: {
                            lt: new Date(),
                        },
                    },
                })
            } catch (error) {
                // Ignore Supabase errors
            }
        }

        // Clear expired entries from memory cache
        for (const [key, value] of memoryCache.entries()) {
            if (isExpired(new Date(value.expiresAt))) {
                memoryCache.delete(key)
            }
        }
    } catch (error) {
        console.error('Error clearing expired cache:', error)
    }
}
