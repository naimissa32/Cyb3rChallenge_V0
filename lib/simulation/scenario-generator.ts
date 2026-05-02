/**
 * Scenario Generator
 *
 * Orchestrates the full pipeline: prompt building → LLM call → parsing.
 * Follows the same pattern as lib/services/ai-llm-specialist.ts.
 */

import { createHash } from "crypto"
import type { CompleteResearchResult } from "@/types/research"
import type { ScenarioGenerationInput, Scenario, SkillProfile, ScenarioRubric } from "@/types/simulation"
import { buildScenarioPrompt } from "@/lib/simulation/scenario-prompt-builder"
import { parseScenarioResponse, generateScenarioRetryPrompt } from "@/lib/simulation/scenario-parser"
import { validateScenarioQuality } from "@/lib/simulation/scenario-quality-validator"
import { generateScenarioRubric, type EvaluationFramework } from "@/lib/simulation/rubric-engine"
import { deriveEvaluationFramework } from "@/lib/simulation/framework-selector"
import { generateChallengeWithOpenAI, isOpenAIConfigured } from "@/lib/llm/openai-client"
import { generateChallengeWithAnthropic, isAnthropicConfigured } from "@/lib/llm/anthropic-client"
import { logger, LogCategory } from "@/lib/utils/logger"
import { prisma } from "@/lib/db/client"

// Easy → Haiku (fast, simple scenarios fit in ~3000 tokens)
const EASY_MAX_TOKENS = 5500
// Medium → Sonnet directly (avoids Haiku-truncate → Sonnet-retry = 2+ min)
// Real medium output measured at ~7900 tokens, 9000 gives headroom.
const MEDIUM_MAX_TOKENS = 9000
// Hard → Sonnet with extra room for complex multi-node scenarios
const HARD_MAX_TOKENS = 12000

export interface ScenarioGenerationResult {
  success: boolean
  scenario?: Scenario
  rubric?: ScenarioRubric
  framework?: EvaluationFramework
  contentHash?: string
  error?: string
  provider?: "openai" | "anthropic"
}

export interface GenerateScenarioOptions {
  /** Which LLM provider to try first */
  preferredProvider?: "openai" | "anthropic" | "auto"
  /** User's recent skill profiles for adaptive difficulty (newest first) */
  userProfiles?: SkillProfile[]
  /** Evaluation framework override (derived automatically if not provided) */
  framework?: EvaluationFramework
  /** Sector context for automatic framework derivation */
  sector?: string | null
  /** Company size for automatic framework derivation */
  companySize?: string | null
  /** Regulations context for automatic framework derivation */
  regulations?: string[]
  /** Team profile ID for scenario versioning (deterministic hash) */
  teamProfileId?: string
  /** User's seniority level — controls information density in the prompt */
  seniority?: "junior" | "ssr" | "sr" | "expert"
}

/**
 * Generate a simulation scenario from threat intelligence + user input.
 *
 * @param input - User-provided topic, platform, difficulty, and category
 * @param research - Complete research result from the research agent
 * @param options - Provider preference and adaptive difficulty data
 * @returns Generation result with scenario or error
 */
export async function generateScenario(
  input: ScenarioGenerationInput,
  research: CompleteResearchResult,
  options: GenerateScenarioOptions = {}
): Promise<ScenarioGenerationResult> {
  const { preferredProvider = "auto", userProfiles, framework: frameworkOverride, sector, companySize, regulations, teamProfileId, seniority } = options
  const startTime = Date.now()

  // Derive framework from context (or use override)
  const framework: EvaluationFramework = frameworkOverride ?? deriveEvaluationFramework({
    sector: sector ?? input.sector,
    companySize,
    regulations,
  })

  logger.info(LogCategory.LLM, "generate_scenario", "Starting scenario generation", {
    data: {
      topic: input.topic,
      role: input.role,
      sector: input.sector,
      difficulty: input.difficulty,
      framework,
      preferredProvider,
      hasAdaptiveData: (userProfiles?.length ?? 0) >= 3,
    },
  })

  try {
    // Step 0: Cache check — team scenarios are deterministic, skip LLM if already generated
    if (teamProfileId) {
      const candidateHash = computeContentHash(input.topic, input.difficulty ?? "medium", framework, teamProfileId)
      const cached = await prisma.simulationScenario.findUnique({
        where: { contentHash: candidateHash },
        select: { data: true },
      })
      if (cached) {
        const cachedScenario = JSON.parse(cached.data) as Scenario
        logger.info(LogCategory.LLM, "generate_scenario", "Cache hit — returning existing team scenario", {
          data: { contentHash: candidateHash, teamProfileId },
        })
        return { success: true, scenario: cachedScenario, framework, contentHash: candidateHash, provider: "anthropic" }
      }
    }

    // Step 1: Build prompt (with adaptive difficulty if user has history)
    const validated = research.validated
    if (!validated) {
      return {
        success: false,
        error: "Research data is not validated. Run the research agent first.",
      }
    }

    const prompt = buildScenarioPrompt(input, validated, { userProfiles, framework, seniority })

    logger.info(LogCategory.LLM, "build_scenario_prompt", "Scenario prompt built", {
      data: { promptLength: prompt.length },
    })

    // Step 2: Determine provider
    // Easy → Haiku (fast, simple scenarios fit in budget)
    // Medium/Hard → Sonnet directly (avoids Haiku-truncate → Sonnet-retry = 2+ min)
    const difficulty = input.difficulty ?? "medium"
    const needsSonnet = difficulty === "medium" || difficulty === "hard"
    const effectiveProvider = needsSonnet ? "anthropic" : preferredProvider
    const provider = resolveProvider(effectiveProvider)
    if (!provider) {
      return {
        success: false,
        error: "No LLM provider configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY.",
      }
    }

    // Step 3: Call LLM with fallback
    let rawResponse: string
    let usedProvider: "openai" | "anthropic"

    try {
      rawResponse = await callProvider(provider, prompt, difficulty)
      usedProvider = provider
    } catch (primaryError) {
      const primaryMessage = primaryError instanceof Error ? primaryError.message : String(primaryError)
      logger.warn(LogCategory.LLM, "generate_scenario", "Primary provider failed, trying fallback", {
        data: { provider, error: primaryMessage },
      })

      const fallback = provider === "openai" ? "anthropic" : "openai"
      const fallbackAvailable = fallback === "openai" ? isOpenAIConfigured() : isAnthropicConfigured()

      if (!fallbackAvailable) {
        throw new Error(`Provider ${provider} failed and no fallback is configured. Error: ${primaryMessage}`)
      }

      rawResponse = await callProvider(fallback, prompt, difficulty)
      usedProvider = fallback
    }

    logger.info(LogCategory.LLM, "generate_scenario", "LLM call completed", {
      data: { provider: usedProvider, responseLength: rawResponse.length },
    })

    // Step 4: Parse and validate
    let scenario: Scenario
    try {
      scenario = await parseScenarioResponse(rawResponse)
    } catch (parseError) {
      const parseMessage = parseError instanceof Error ? parseError.message : String(parseError)

      logger.warn(LogCategory.LLM, "generate_scenario", "Scenario parse failed", {
        data: {
          error: parseMessage,
          responseLength: rawResponse.length,
          responseFirst300: rawResponse.substring(0, 300),
          responseLast300: rawResponse.substring(Math.max(0, rawResponse.length - 300)),
          startsWithBrace: rawResponse.trimStart().startsWith("{"),
        },
      })

      // Don't retry if the output was clearly too large — same limit will truncate again
      if (parseMessage.includes("not valid JSON") && rawResponse.length > HARD_MAX_TOKENS * 4) {
        throw new Error(`Scenario JSON was truncated (${rawResponse.length} chars). Try a simpler topic.`)
      }

      const retryHint = generateScenarioRetryPrompt(parseMessage)

      logger.info(LogCategory.LLM, "generate_scenario", "Retrying with Sonnet", {
        data: { retryHint: retryHint.substring(0, 200) },
      })

      // Retry with Sonnet (more capable at structured JSON) and corrective instructions
      // Use higher token limit for retry to avoid truncation
      const RETRY_MAX_TOKENS = 14000
      const retryPrompt = `${prompt}\n\n${retryHint}`
      const SONNET_MODEL = "claude-sonnet-4-5-20250929"
      const retryResponse = usedProvider === "anthropic"
        ? await generateChallengeWithAnthropic(
            retryPrompt,
            `Generate the complete scenario JSON. CRITICAL: Output ONLY a single valid JSON object. No markdown, no explanation, no text before or after the JSON. Do not truncate.`,
            RETRY_MAX_TOKENS,
            SONNET_MODEL
          )
        : await callProvider(usedProvider, retryPrompt)
      scenario = await parseScenarioResponse(retryResponse)
    }

    // Step 5: Quality validation — errors are fatal, warnings are logged
    const qualityIssues = validateScenarioQuality(scenario)
    const errors = qualityIssues.filter((i) => i.level === "error")
    const warnings = qualityIssues.filter((i) => i.level === "warning")

    if (warnings.length > 0) {
      logger.warn(LogCategory.LLM, "generate_scenario", "Scenario quality warnings", {
        data: { warnings: warnings.map((w) => w.message) },
      })
    }

    if (errors.length > 0) {
      const errorSummary = errors.map((e) => `${e.code}: ${e.message}`).join("; ")
      logger.error(LogCategory.LLM, "generate_scenario", "Scenario failed quality validation", {
        error: new Error(errorSummary),
        data: { errors: errors.map((e) => ({ code: e.code, message: e.message })) },
      })
      throw new Error(`Scenario quality validation failed: ${errorSummary}`)
    }

    // Step 6 (Stage 3): Generate rubric — independent call, gracefully degrades on failure
    const rubric = await generateScenarioRubric({
      scenario,
      framework,
      attackTopic: input.topic,
    })

    logger.info(LogCategory.LLM, "generate_scenario", "Stage 3 rubric complete", {
      data: { framework, rubricId: rubric.rubricId, source: rubric.source },
    })

    // Content hash for team scenario versioning (deterministic slug)
    const contentHash = computeContentHash(input.topic, input.difficulty ?? "medium", framework, teamProfileId)

    const duration = Date.now() - startTime
    logger.info(LogCategory.LLM, "generate_scenario", "Scenario generation completed", {
      duration,
      data: {
        provider: usedProvider,
        scenarioId: scenario.id,
        nodeCount: scenario.nodes.length,
        qualityWarnings: warnings.length,
        framework,
        contentHash,
      },
    })

    return { success: true, scenario, rubric, framework, contentHash, provider: usedProvider }
  } catch (error) {
    const duration = Date.now() - startTime
    const errorMessage = error instanceof Error ? error.message : String(error)

    logger.error(LogCategory.LLM, "generate_scenario", "Scenario generation failed", {
      duration,
      error: error instanceof Error ? error : new Error(errorMessage),
    })

    return { success: false, error: errorMessage }
  }
}

// ─── Private helpers ──────────────────────────────────────────────────────────

function resolveProvider(preferred: "openai" | "anthropic" | "auto"): "openai" | "anthropic" | null {
  // Anthropic first — Haiku is 5-10x faster than OpenAI for structured JSON generation
  if (preferred === "auto") {
    if (isAnthropicConfigured()) return "anthropic"
    if (isOpenAIConfigured()) return "openai"
    return null
  }

  if (preferred === "openai") {
    if (isOpenAIConfigured()) return "openai"
    if (isAnthropicConfigured()) return "anthropic"
    return null
  }

  if (preferred === "anthropic") {
    if (isAnthropicConfigured()) return "anthropic"
    if (isOpenAIConfigured()) return "openai"
    return null
  }

  return null
}

/**
 * Deterministic content hash for scenario versioning.
 * Same topic + difficulty + framework + teamProfileId → same hash → cache hit.
 * Enables all team members to play the identical scenario.
 *
 * Exported so callers (e.g. assignment route) can pre-check the cache
 * before triggering a full generation request.
 */
export function computeContentHash(
  topic: string,
  difficulty: string,
  framework: EvaluationFramework,
  teamProfileId?: string
): string {
  const input = `${topic.toLowerCase().trim()}:${difficulty}:${framework}:${teamProfileId ?? "individual"}`
  return createHash("sha256").update(input).digest("hex").slice(0, 16)
}

async function callProvider(provider: "openai" | "anthropic", prompt: string, difficulty: string = "medium"): Promise<string> {
  const maxTokens = difficulty === "hard"
    ? HARD_MAX_TOKENS
    : difficulty === "medium"
      ? MEDIUM_MAX_TOKENS
      : EASY_MAX_TOKENS

  if (provider === "openai") {
    return generateChallengeWithOpenAI(
      prompt,
      `Generate the complete scenario JSON.`,
      maxTokens
    )
  }

  // Easy → Haiku (fast, simple scenarios fit in 5500 tokens)
  // Medium/Hard → Sonnet (avoids truncation → retry pattern)
  const HAIKU_MODEL = "claude-haiku-4-5-20251001"
  const SONNET_MODEL = "claude-sonnet-4-5-20250929"
  const model = difficulty === "easy" ? HAIKU_MODEL : SONNET_MODEL

  return generateChallengeWithAnthropic(
    prompt,
    `Output ONLY a single valid JSON object. No markdown fences, no explanation, no text before or after. The entire response must be parseable by JSON.parse().`,
    maxTokens,
    model
  )
}
