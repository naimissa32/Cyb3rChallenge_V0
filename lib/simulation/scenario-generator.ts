/**
 * Scenario Generator
 *
 * Orchestrates the full pipeline: prompt building → LLM call → parsing.
 * Follows the same pattern as lib/services/ai-llm-specialist.ts.
 */

import type { CompleteResearchResult } from "@/types/research"
import type { ScenarioGenerationInput, Scenario } from "@/types/simulation"
import { buildScenarioPrompt } from "@/lib/simulation/scenario-prompt-builder"
import { parseScenarioResponse, generateScenarioRetryPrompt } from "@/lib/simulation/scenario-parser"
import { generateChallengeWithOpenAI, isOpenAIConfigured } from "@/lib/llm/openai-client"
import { generateChallengeWithAnthropic, isAnthropicConfigured, HAIKU_MODEL } from "@/lib/llm/anthropic-client"
import { logger, LogCategory } from "@/lib/utils/logger"

// Scenarios are larger than challenges — they carry the full graph + effects
// 6000 was insufficient; actionEffects alone can exceed that limit
const SCENARIO_MAX_TOKENS = 12000

export interface ScenarioGenerationResult {
  success: boolean
  scenario?: Scenario
  error?: string
  provider?: "openai" | "anthropic"
}

/**
 * Generate a simulation scenario from threat intelligence + user input.
 *
 * @param input - User-provided topic, platform, difficulty, and category
 * @param research - Complete research result from the research agent
 * @param preferredProvider - Which LLM provider to try first
 * @returns Generation result with scenario or error
 */
export async function generateScenario(
  input: ScenarioGenerationInput,
  research: CompleteResearchResult,
  preferredProvider: "openai" | "anthropic" | "auto" = "auto"
): Promise<ScenarioGenerationResult> {
  const startTime = Date.now()

  logger.info(LogCategory.LLM, "generate_scenario", "Starting scenario generation", {
    data: {
      topic: input.topic,
      platform: input.platform,
      difficulty: input.difficulty,
      preferredProvider,
    },
  })

  try {
    // Step 1: Build prompt
    const validated = research.validated
    if (!validated) {
      return {
        success: false,
        error: "Research data is not validated. Run the research agent first.",
      }
    }

    const prompt = buildScenarioPrompt(input, validated)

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
      const retryHint = generateScenarioRetryPrompt(parseMessage)

      logger.warn(LogCategory.LLM, "generate_scenario", "Scenario parse failed", {
        data: { error: parseMessage, retryHint: retryHint.substring(0, 200) },
      })

      // Single retry with corrective instructions appended
      const retryPrompt = `${prompt}\n\n${retryHint}`
      const retryResponse = await callProvider(usedProvider, retryPrompt)
      scenario = await parseScenarioResponse(retryResponse)
    }

    const duration = Date.now() - startTime
    logger.info(LogCategory.LLM, "generate_scenario", "Scenario generation completed", {
      duration,
      data: { provider: usedProvider, scenarioId: scenario.id, nodeCount: scenario.nodes.length },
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
  if (preferred === "auto") {
    if (isOpenAIConfigured()) return "openai"
    if (isAnthropicConfigured()) return "anthropic"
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
    // Pass max_tokens via the research data parameter — openai-client accepts optional context
    // The client uses response_format: json_object internally; we need more tokens for scenarios.
    // We call it with an explicit hint in the user message asking for the full JSON.
    return generateChallengeWithOpenAI(
      prompt,
      `Generate the complete scenario JSON with max_tokens ${SCENARIO_MAX_TOKENS}.`
    )
  }

  return generateChallengeWithAnthropic(
    prompt,
    `Generate the complete scenario JSON.`,
    SCENARIO_MAX_TOKENS,
    HAIKU_MODEL
  )
}
