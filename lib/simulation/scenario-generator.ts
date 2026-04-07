/**
 * Scenario Generator
 *
 * Orchestrates the full pipeline: prompt building → LLM call → parsing.
 * Follows the same pattern as lib/services/ai-llm-specialist.ts.
 */

import type { CompleteResearchResult } from "@/types/research"
import type { ScenarioGenerationInput, Scenario, SkillProfile } from "@/types/simulation"
import { buildScenarioPrompt } from "@/lib/simulation/scenario-prompt-builder"
import { parseScenarioResponse, generateScenarioRetryPrompt } from "@/lib/simulation/scenario-parser"
import { validateScenarioQuality } from "@/lib/simulation/scenario-quality-validator"
import { generateChallengeWithOpenAI, isOpenAIConfigured } from "@/lib/llm/openai-client"
import { generateChallengeWithAnthropic, isAnthropicConfigured } from "@/lib/llm/anthropic-client"
import { logger, LogCategory } from "@/lib/utils/logger"

// Scenarios target ~8K tokens of JSON output. Budget set to 10K (2K headroom).
// Haiku generates ~500 tok/s → ~16s for 8K tokens.
const SCENARIO_MAX_TOKENS = 10000

export interface ScenarioGenerationResult {
  success: boolean
  scenario?: Scenario
  error?: string
  provider?: "openai" | "anthropic"
}

export interface GenerateScenarioOptions {
  /** Which LLM provider to try first */
  preferredProvider?: "openai" | "anthropic" | "auto"
  /** User's recent skill profiles for adaptive difficulty (newest first) */
  userProfiles?: SkillProfile[]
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
  const { preferredProvider = "auto", userProfiles } = options
  const startTime = Date.now()

  logger.info(LogCategory.LLM, "generate_scenario", "Starting scenario generation", {
    data: {
      topic: input.topic,
      role: input.role,
      sector: input.sector,
      difficulty: input.difficulty,
      preferredProvider,
      hasAdaptiveData: (userProfiles?.length ?? 0) >= 3,
    },
  })

  try {
    // Step 1: Build prompt (with adaptive difficulty if user has history)
    const validated = research.validated
    if (!validated) {
      return {
        success: false,
        error: "Research data is not validated. Run the research agent first.",
      }
    }

    const prompt = buildScenarioPrompt(input, validated, { userProfiles })

    logger.info(LogCategory.LLM, "build_scenario_prompt", "Scenario prompt built", {
      data: { promptLength: prompt.length },
    })

    // Step 2: Determine provider
    const provider = resolveProvider(preferredProvider)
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
      rawResponse = await callProvider(provider, prompt)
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

      rawResponse = await callProvider(fallback, prompt)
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

      // Don't retry if the output was truncated — same token limit will truncate again
      if (parseMessage.includes("not valid JSON") && rawResponse.length > SCENARIO_MAX_TOKENS * 3) {
        throw new Error(`Scenario JSON was truncated (response too large). Try a simpler topic.`)
      }

      const retryHint = generateScenarioRetryPrompt(parseMessage)

      logger.warn(LogCategory.LLM, "generate_scenario", "Scenario parse failed, retrying with Sonnet", {
        data: { error: parseMessage, retryHint: retryHint.substring(0, 200) },
      })

      // Retry with Sonnet (more capable at structured JSON) and corrective instructions
      const retryPrompt = `${prompt}\n\n${retryHint}`
      const SONNET_MODEL = "claude-sonnet-4-5-20250929"
      const retryResponse = usedProvider === "anthropic"
        ? await generateChallengeWithAnthropic(
            retryPrompt,
            `Generate the complete scenario JSON. CRITICAL: single valid JSON object. Do not truncate.`,
            SCENARIO_MAX_TOKENS,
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

    const duration = Date.now() - startTime
    logger.info(LogCategory.LLM, "generate_scenario", "Scenario generation completed", {
      duration,
      data: {
        provider: usedProvider,
        scenarioId: scenario.id,
        nodeCount: scenario.nodes.length,
        qualityWarnings: warnings.length,
      },
    })

    return { success: true, scenario, provider: usedProvider }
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

async function callProvider(provider: "openai" | "anthropic", prompt: string): Promise<string> {
  if (provider === "openai") {
    return generateChallengeWithOpenAI(
      prompt,
      `Generate the complete scenario JSON.`,
      SCENARIO_MAX_TOKENS
    )
  }

  // Haiku 4.5 for scenarios — 5-10x faster than Sonnet, prompt is well-structured enough.
  // Post-generation patches (patchUnlockChain, patchGameOver) compensate for structural issues.
  // Sonnet is used as retry fallback on parse failure.
  const HAIKU_MODEL = "claude-haiku-4-5-20251001"
  return generateChallengeWithAnthropic(
    prompt,
    `Generate the complete scenario JSON. CRITICAL: The entire response must be a single valid JSON object. Do not truncate.`,
    SCENARIO_MAX_TOKENS,
    HAIKU_MODEL
  )
}
