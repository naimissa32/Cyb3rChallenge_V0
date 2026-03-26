/**
 * Research Agent
 *
 * Uses Tavily to gather real-time threat intelligence in ~2s.
 * Replaces the previous 5-API + 5-agent pipeline (~14s).
 */

import { researchWithTavily } from "./tavily-client"
import { getCachedResearch, cacheResearch } from "./cache"
import { logger, LogCategory } from "@/lib/utils/logger"
import type {
  ResearchQuery,
  CompleteResearchResult,
  ValidatedInformation,
} from "@/types/research"

/**
 * Perform research on a cybersecurity topic.
 * Returns a CompleteResearchResult compatible with the existing scenario generator.
 *
 * @param query - Topic, keywords, and platform context
 */
export async function performResearch(query: ResearchQuery): Promise<CompleteResearchResult> {
  const startTime = Date.now()

  logger.info(LogCategory.RESEARCH, "perform_research", "Starting research", {
    data: { topic: query.topic, keywords: query.keywords },
  })

  // Check cache first
  const cached = await getCachedResearch(query)
  if (cached) {
    logger.info(LogCategory.RESEARCH, "perform_research", "Cache hit", {
      duration: Date.now() - startTime,
    })
    return {
      ...cached,
      metadata: { ...cached.metadata, cacheHit: true, processingTimeMs: Date.now() - startTime },
    }
  }

  // Determine platform from keywords (e.g. "AWS", "Azure", "GCP")
  const platform = extractPlatform(query.keywords)

  // Run Tavily research
  const research = await researchWithTavily(query.topic, platform)

  const processingTimeMs = Date.now() - startTime

  // Build ValidatedInformation from Tavily results
  // The scenario generator expects research.validated to be non-null
  const validated: ValidatedInformation = buildValidatedInfo(query.topic, research.cveContext, research.incidentContext, research.sources)

  const result: CompleteResearchResult = {
    query,
    results: [],
    vulnerabilities: validated.vulnerabilities,
    incidents: [],
    validated,
    metadata: {
      queriedAt: new Date().toISOString(),
      sourcesCount: research.sources.length,
      cacheHit: false,
      processingTimeMs,
    },
  }

  logger.info(LogCategory.RESEARCH, "perform_research", "Research completed", {
    duration: processingTimeMs,
    data: {
      hasCveContext: research.cveContext.length > 0,
      hasIncidentContext: research.incidentContext.length > 0,
      sourcesCount: research.sources.length,
    },
  })

  // Cache async — don't block the response
  cacheResearch(query, result).catch((err) =>
    logger.warn(LogCategory.RESEARCH, "perform_research", "Cache write failed", {
      error: err instanceof Error ? err : new Error(String(err)),
    })
  )

  return result
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extract platform name from query keywords.
 */
function extractPlatform(keywords: string[]): string | undefined {
  const platformMap: Record<string, string> = {
    aws: "AWS",
    amazon: "AWS",
    azure: "Azure",
    microsoft: "Azure",
    gcp: "GCP",
    google: "GCP",
    kubernetes: "Kubernetes",
    k8s: "Kubernetes",
  }
  for (const keyword of keywords) {
    const match = platformMap[keyword.toLowerCase()]
    if (match) return match
  }
  return undefined
}

/**
 * Build a ValidatedInformation object from Tavily free-text context.
 * The LLM will use this context to generate the scenario — no structured parsing needed.
 */
function buildValidatedInfo(
  topic: string,
  cveContext: string,
  incidentContext: string,
  sources: string[]
): ValidatedInformation {
  // Extract CVE IDs mentioned in the context (regex)
  const cveRegex = /CVE-\d{4}-\d{4,7}/gi
  const cveMatches = [
    ...(cveContext.match(cveRegex) ?? []),
    ...(incidentContext.match(cveRegex) ?? []),
  ]
  const uniqueCves = [...new Set(cveMatches.map((c) => c.toUpperCase()))]

  // Build minimal vulnerability entries from CVE IDs found
  const vulnerabilities = uniqueCves.slice(0, 5).map((cveId) => ({
    cve: cveId,
    title: cveId,
    severity: "HIGH" as const,
    cvssScore: 0,
    affectedSystems: [],
    attackVectors: [],
    description: `Found in research context for topic: ${topic}`,
    published: new Date().toISOString(),
    references: sources.slice(0, 3),
    exploitability: "unknown" as const,
  }))

  // Store full Tavily context — the prompt builder handles final truncation
  const rootCause = cveContext || `Research context for: ${topic}`
  const attackMechanism = incidentContext || `Attack techniques related to: ${topic}`

  return {
    vulnerabilities,
    attackStructure: {
      initialAccess: extractFirstSentence(incidentContext) || `Initial access via ${topic}`,
      execution: [],
      persistence: [],
      privilegeEscalation: [],
      defenseEvasion: [],
      credentialAccess: [],
      discovery: [],
      lateralMovement: [],
      collection: [],
      exfiltration: [],
      impact: [],
      mitreTechniques: extractMitreTechniques(incidentContext),
      mitreTactics: [],
      attackChain: [
        {
          step: 1,
          technique: "T0001",
          description: extractFirstSentence(incidentContext) || topic,
          evidence: incidentContext.substring(0, 200),
        },
      ],
    },
    resolution: {
      patches: [],
      mitigations: [
        {
          type: "monitoring" as const,
          description: extractFirstSentence(cveContext) || `Monitor for ${topic} indicators`,
          steps: [],
          effectiveness: "high" as const,
        },
      ],
      workarounds: [],
      bestPractices: [],
      timeline: [],
    },
    context: {
      rootCause,
      attackMechanism,
      businessImpact: `Security incident involving ${topic}`,
      technicalImpact: `Technical impact related to ${topic}`,
      userImpact: "",
      similarIncidents: [],
      eventTimeline: [],
    },
    credibilityScore: sources.length > 0 ? 75 : 50,
    sources,
    validatedAt: new Date().toISOString(),
  }
}

function extractFirstSentence(text: string): string {
  if (!text) return ""
  const sentence = text.split(/[.!?\n]/)[0]?.trim()
  return sentence && sentence.length > 10 ? sentence.substring(0, 200) : ""
}

function extractMitreTechniques(text: string): string[] {
  const mitreRegex = /T\d{4}(?:\.\d{3})?/g
  const matches = text.match(mitreRegex)
  return matches ? [...new Set(matches)].slice(0, 6) : []
}
