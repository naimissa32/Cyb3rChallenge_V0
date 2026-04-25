/**
 * API Route: GET /api/cron/refresh-news
 *
 * Invoked by Vercel Cron every 2 hours (see vercel.json).
 * Refreshes all news categories from Tavily and persists them to the DB cache.
 *
 * Security:
 * - Requires Authorization: Bearer <CRON_SECRET> header.
 *   Vercel Cron sets this automatically. Manual calls without the secret return 401.
 * - Vercel validates that cron jobs originate from its own infrastructure,
 *   but the secret provides defense-in-depth for external invocations.
 */

import { NextRequest, NextResponse } from "next/server"
import { fetchNews } from "@/lib/news/news-fetcher"
import type { NewsCategory } from "@/types/news"

export const dynamic = "force-dynamic"

const ALL_CATEGORIES: NewsCategory[] = [
  "All",
  "Ransomware",
  "Phishing",
  "Cloud",
  "APT",
  "Zero-Day",
  "Data Breach",
  "Malware",
]

// Delay between category fetches to avoid Tavily rate limits
const INTER_FETCH_DELAY_MS = 500

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  // Validate CRON_SECRET
  const secret = process.env.CRON_SECRET
  if (!secret) {
    console.error("[cron/refresh-news] CRON_SECRET not configured")
    return NextResponse.json({ error: "Cron not configured" }, { status: 500 })
  }

  const authHeader = req.headers.get("authorization")
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const results: Record<string, { success: boolean; itemCount?: number; error?: string }> = {}

  for (const category of ALL_CATEGORIES) {
    try {
      const { items, cached } = await fetchNews(category)
      results[category] = { success: true, itemCount: items.length }
      console.log(
        `[cron/refresh-news] ${category}: ${items.length} items (${cached ? "cached" : "fresh"})`
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      results[category] = { success: false, error: message }
      console.error(`[cron/refresh-news] ${category}: failed — ${message}`)
    }

    // Throttle between requests
    await sleep(INTER_FETCH_DELAY_MS)
  }

  const successCount = Object.values(results).filter((r) => r.success).length

  return NextResponse.json({
    refreshedAt: new Date().toISOString(),
    categories: ALL_CATEGORIES.length,
    succeeded: successCount,
    failed: ALL_CATEGORIES.length - successCount,
    results,
  })
}
