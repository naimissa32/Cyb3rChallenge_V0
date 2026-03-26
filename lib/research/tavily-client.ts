/**
 * Tavily Research Client
 *
 * Replaces all previous research sources (NVD, CISA, MITRE, GitHub, RSS).
 * Two parallel searches provide enough context for scenario generation in ~2s.
 */

import { tavily } from "@tavily/core"
import { logger, LogCategory } from "@/lib/utils/logger"

const TAVILY_TIMEOUT_MS = 5000
const MAX_RESULTS_PER_QUERY = 4

export interface TavilyResearchResult {
  topic: string
  cveContext: string      // CVE / vulnerability info
  incidentContext: string // Recent incidents and attack techniques
  sources: string[]
  durationMs: number
}

/**
 * Research a cybersecurity topic using Tavily.
 * Runs 2 queries in parallel — CVE focus + incident/technique focus.
 *
 * @param topic  - User-provided topic (e.g. "AWS Elasticsearch Kubernetes attack")
 * @param platform - Target platform (e.g. "AWS")
 * @returns Consolidated research result ready to embed in the LLM prompt
 */
export async function researchWithTavily(
  topic: string,
  platform?: string
): Promise<TavilyResearchResult> {
  const startTime = Date.now()

  const apiKey = process.env.TAVILY_API_KEY
  if (!apiKey) {
    logger.warn(LogCategory.RESEARCH, "tavily_client", "TAVILY_API_KEY not set — skipping research")
    return emptyResult(topic, startTime)
  }

  const client = tavily({ apiKey })

  const platformContext = platform && platform !== "Generic" ? ` ${platform}` : ""
  const cveQuery = `${topic}${platformContext} CVE vulnerability exploit 2024 2025`
  const incidentQuery = `${topic}${platformContext} cyber attack incident MITRE technique`

  logger.info(LogCategory.RESEARCH, "tavily_search", "Running parallel Tavily queries", {
    data: { cveQuery, incidentQuery },
  })

  try {
    const [cveResult, incidentResult] = await Promise.allSettled([
      withTimeout(
        client.search(cveQuery, {
          searchDepth: "advanced",
          maxResults: MAX_RESULTS_PER_QUERY,
          includeAnswer: true,
        }),
        TAVILY_TIMEOUT_MS,
        "cve-query"
      ),
      withTimeout(
        client.search(incidentQuery, {
          searchDepth: "advanced",
          maxResults: MAX_RESULTS_PER_QUERY,
          includeAnswer: true,
        }),
        TAVILY_TIMEOUT_MS,
        "incident-query"
      ),
    ])

    const cveContext = extractContext(cveResult)
    const incidentContext = extractContext(incidentResult)
    const sources = extractSources(cveResult, incidentResult)

    const durationMs = Date.now() - startTime

    logger.info(LogCategory.RESEARCH, "tavily_search", "Research completed", {
      duration: durationMs,
      data: {
        cveContextLength: cveContext.length,
        incidentContextLength: incidentContext.length,
        sourcesCount: sources.length,
        cveQueryStatus: cveResult.status,
        incidentQueryStatus: incidentResult.status,
      },
    })

    return { topic, cveContext, incidentContext, sources, durationMs }
  } catch (error) {
    const durationMs = Date.now() - startTime
    logger.error(LogCategory.RESEARCH, "tavily_search", "Tavily research failed", {
      duration: durationMs,
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return emptyResult(topic, startTime)
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function extractContext(
  result: PromiseSettledResult<Awaited<ReturnType<ReturnType<typeof tavily>["search"]>>>
): string {
  if (result.status === "rejected") return ""

  const { answer, results } = result.value
  const parts: string[] = []

  if (answer) {
    parts.push(answer)
  }

  for (const r of results ?? []) {
    if (r.content) {
      // Trim each snippet to keep prompt compact
      parts.push(r.content.substring(0, 400))
    }
  }

  return parts.join("\n\n").substring(0, 2000)
}

function extractSources(
  ...results: PromiseSettledResult<Awaited<ReturnType<ReturnType<typeof tavily>["search"]>>>[]
): string[] {
  const urls: string[] = []
  for (const result of results) {
    if (result.status === "fulfilled") {
      for (const r of result.value.results ?? []) {
        if (r.url) urls.push(r.url)
      }
    }
  }
  return [...new Set(urls)]
}

function emptyResult(topic: string, startTime: number): TavilyResearchResult {
  return {
    topic,
    cveContext: "",
    incidentContext: "",
    sources: [],
    durationMs: Date.now() - startTime,
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Tavily query "${label}" timed out after ${ms}ms`)),
      ms
    )
    promise
      .then((value) => { clearTimeout(timer); resolve(value) })
      .catch((err) => { clearTimeout(timer); reject(err) })
  })
}
