import { tavily } from "@tavily/core"
import { createHash } from "crypto"
import type { NewsItem, NewsCategory, NewsSeverity } from "@/types/news"

const TAVILY_TIMEOUT_MS = 6000
const MAX_RESULTS = 8
const CACHE_TTL_MS = 2 * 60 * 60 * 1000 // 2 horas

// ─── Cache in-memory ─────────────────────────────────────────────────────────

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
 * Obtiene noticias de ciberseguridad para una categoría dada.
 * Usa cache in-memory con TTL de 2 horas.
 * Si Tavily falla, devuelve array vacío sin lanzar error.
 */
export interface FetchNewsResult {
  items: NewsItem[]
  cached: boolean
}

export async function fetchNews(category: NewsCategory): Promise<FetchNewsResult> {
  // Verificar cache
  const cached = memoryCache.get(category)
  if (cached && cached.expiresAt > Date.now()) {
    return { items: cached.items, cached: true }
  }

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

    // Guardar en cache
    memoryCache.set(category, {
      items,
      expiresAt: Date.now() + CACHE_TTL_MS,
    })

    return { items, cached: false }
  } catch (error) {
    console.error("[news-fetcher] Tavily search failed", error)
    return { items: [], cached: false }
  }
}
