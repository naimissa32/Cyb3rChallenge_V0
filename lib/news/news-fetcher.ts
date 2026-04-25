import { tavily } from "@tavily/core"
import { createHash } from "crypto"
import type { NewsItem, NewsCategory, NewsSeverity } from "@/types/news"
import { prisma } from "@/lib/db/client"

const TAVILY_TIMEOUT_MS = 6000
const MAX_RESULTS = 8
const CACHE_TTL_MS = 2 * 60 * 60 * 1000 // 2 hours

// ─── Cache: layer 1 — in-memory (fastest, lost on restart) ───────────────────

interface CacheEntry {
  items: NewsItem[]
  expiresAt: number
}

const memoryCache = new Map<string, CacheEntry>()

// ─── Queries por categoría ────────────────────────────────────────────────────

const CATEGORY_QUERIES: Record<NewsCategory, string> = {
  All: "cybersecurity threats news 2025",
  Ransomware: "ransomware attack news 2025",
  Phishing: "phishing campaign attack news 2025",
  Cloud: "cloud security breach AWS Azure GCP 2025",
  APT: "APT advanced persistent threat nation-state attack 2025",
  "Zero-Day": "zero-day vulnerability exploit 2025",
  "Data Breach": "data breach leak exposed records 2025",
  Malware: "malware trojan backdoor new variant 2025",
}

// ─── Helpers de normalización ─────────────────────────────────────────────────

function hashUrl(url: string): string {
  return createHash("sha256").update(url).digest("hex").slice(0, 12)
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}

function extractCves(text: string): string[] {
  const matches = text.match(/CVE-\d{4}-\d{4,7}/gi) ?? []
  return [...new Set(matches.map((cve) => cve.toUpperCase()))]
}

function deriveSeverity(text: string, cves: string[]): NewsSeverity {
  const lower = text.toLowerCase()

  if (
    cves.length > 0 &&
    (lower.includes("exploit") ||
      lower.includes("actively exploited") ||
      lower.includes("in the wild"))
  ) {
    return "CRITICAL"
  }

  if (
    lower.includes("ransomware") ||
    lower.includes("apt") ||
    lower.includes("nation-state") ||
    lower.includes("zero-day")
  ) {
    return "HIGH"
  }

  if (
    lower.includes("breach") ||
    lower.includes("phishing") ||
    lower.includes("malware") ||
    lower.includes("vulnerability")
  ) {
    return "MEDIUM"
  }

  return "LOW"
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Tavily query "${label}" timed out after ${ms}ms`)),
      ms
    )
    promise
      .then((value) => {
        clearTimeout(timer)
        resolve(value)
      })
      .catch((err) => {
        clearTimeout(timer)
        reject(err)
      })
  })
}

// ─── Función principal ────────────────────────────────────────────────────────

/**
 * Fetches cybersecurity news for a given category.
 *
 * 3-tier cache strategy:
 *  1. In-memory  — fastest, lost on server restart/deploy
 *  2. DB (NewsCache) — survives restarts, populated by cron or on-demand
 *  3. Tavily fetch — live search, result persisted to both DB and memory
 *
 * Falls back to empty array if all sources fail, never throws.
 */
export interface FetchNewsResult {
  items: NewsItem[]
  cached: boolean
}

export async function fetchNews(category: NewsCategory): Promise<FetchNewsResult> {
  // ── Layer 1: in-memory cache ─────────────────────────────────────────────
  const memoryCached = memoryCache.get(category)
  if (memoryCached && memoryCached.expiresAt > Date.now()) {
    return { items: memoryCached.items, cached: true }
  }

  // ── Layer 2: DB cache ────────────────────────────────────────────────────
  try {
    const dbCached = await prisma.newsCache.findUnique({
      where: { category },
      select: { items: true, expiresAt: true },
    })
    if (dbCached && dbCached.expiresAt > new Date()) {
      const items = JSON.parse(dbCached.items) as NewsItem[]
      // Hydrate memory cache so subsequent requests skip the DB
      memoryCache.set(category, { items, expiresAt: dbCached.expiresAt.getTime() })
      return { items, cached: true }
    }
  } catch {
    // DB unavailable — continue to Tavily
  }

  // ── Layer 3: Tavily live fetch ───────────────────────────────────────────
  const apiKey = process.env.TAVILY_API_KEY
  if (!apiKey) {
    console.error("[news-fetcher] TAVILY_API_KEY not set — returning empty feed")
    return { items: [], cached: false }
  }

  const client = tavily({ apiKey })
  const query = CATEGORY_QUERIES[category]

  try {
    const response = await withTimeout(
      client.search(query, {
        searchDepth: "basic",
        maxResults: MAX_RESULTS,
        topic: "news",
      }),
      TAVILY_TIMEOUT_MS,
      `news-${category}`
    )

    const items: NewsItem[] = (response.results ?? []).map((result) => {
      const combinedText = `${result.title ?? ""} ${result.content ?? ""}`
      const cves = extractCves(combinedText)
      const severity = deriveSeverity(combinedText, cves)

      return {
        id: hashUrl(result.url),
        title: result.title ?? "Untitled",
        summary: (result.content ?? "").substring(0, 400),
        url: result.url,
        source: extractDomain(result.url),
        publishedAt: result.publishedDate ?? "unknown",
        category,
        severity,
        cves,
        relevanceScore: result.score ?? 0,
      } satisfies NewsItem
    })

    const expiresAt = new Date(Date.now() + CACHE_TTL_MS)

    // Persist to memory cache
    memoryCache.set(category, { items, expiresAt: expiresAt.getTime() })

    // Persist to DB cache (fire-and-forget — don't block the response)
    prisma.newsCache
      .upsert({
        where: { category },
        create: { category, items: JSON.stringify(items), expiresAt },
        update: { items: JSON.stringify(items), expiresAt, fetchedAt: new Date() },
      })
      .catch((err: unknown) => {
        console.error("[news-fetcher] Failed to persist to DB cache", err)
      })

    return { items, cached: false }
  } catch (error) {
    console.error("[news-fetcher] Tavily search failed", error)
    return { items: [], cached: false }
  }
}
