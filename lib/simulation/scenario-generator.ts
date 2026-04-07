/**
 * Scenario Generator V2
 *
 * Uses Vercel AI SDK's `generateObject()` for structured output.
 * No more JSON extraction or manual parsing — the SDK forces valid JSON
 * via tool_use (Anthropic) or json_schema (OpenAI).
 *
 * Pipeline: prompt building → generateObject → normalize + patch → quality check
 */

import { generateObject } from "ai"
import { createAnthropic } from "@ai-sdk/anthropic"
import { createOpenAI } from "@ai-sdk/openai"
import type { CompleteResearchResult } from "@/types/research"
import type { ScenarioGenerationInput, Scenario, SkillProfile } from "@/types/simulation"
import { buildScenarioPrompt } from "@/lib/simulation/scenario-prompt-builder"
import { scenarioSchema, normalizeAndPatchScenario, generateScenarioRetryPrompt } from "@/lib/simulation/scenario-parser"
import { validateScenarioQuality } from "@/lib/simulation/scenario-quality-validator"
import { logger, LogCategory } from "@/lib/utils/logger"

// ─── Provider setup ──────────────────────────────────────────────────────────

function getAnthropicKey(): string | undefined {
  return process.env.ANTHROPIC_API_KEY_2 || process.env.ANTHROPIC_API_KEY
}

function isAnthropicAvailable(): boolean {
  const key = getAnthropicKey()
  return !!key && key.startsWith("sk-ant-")
}

function isOpenAIAvailable(): boolean {
  return !!process.env.OPENAI_API_KEY
}

// ─── Constants ───────────────────────────────────────────────────────────────

const SCENARIO_MAX_TOKENS = 12000

// Models
const HAIKU_MODEL = "claude-haiku-4-5-20251001"
const SONNET_MODEL = "claude-sonnet-4-5-20250929"
const OPENAI_MODEL = "gpt-4o"

// ─── Public types ────────────────────────────────────────────────────────────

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

// ─── Main generator ──────────────────────────────────────────────────────────

/**
 * Generate a simulation scenario from threat intelligence + user input.
 *
 * Uses Vercel AI SDK `generateObject()` for guaranteed structured output.
 * Fallback: primary provider → retry with Sonnet → fallback provider.
 */
export async function generateScenario(
  input: ScenarioGenerationInput,
  research: CompleteResearchResult,
  options: GenerateScenarioOptions = {}
): Promise<ScenarioGenerationResult> {
  const { preferredProvider = "auto", userProfiles } = options
  const startTime = Date.now()

  logger.info(LogCategory.LLM, "generate_scenario", "Starting scenario generation (v2 — AI SDK)", {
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
    // Step 1: Validate research
    const validated = research.validated
    if (!validated) {
      return {
        success: false,
        error: "Research data is not validated. Run the research agent first.",
      }
    }

    // Step 2: Build prompt
    const prompt = buildScenarioPrompt(input, validated, { userProfiles })
    logger.info(LogCategory.LLM, "build_scenario_prompt", "Scenario prompt built", {
      data: { promptLength: prompt.length },
    })

    // Step 3: Determine provider order
    const provider = resolveProvider(preferredProvider)
    if (!provider) {
      return {
        success: false,
        error: "No LLM provider configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY.",
      }
    }

    // Step 4: Generate structured object with fallback chain
    let raw: typeof scenarioSchema._type
    let usedProvider: "openai" | "anthropic"

    try {
      const result = await callGenerateObject(provider, prompt)
      raw = result.object
      usedProvider = provider === "anthropic-sonnet" ? "anthropic" : provider
    } catch (primaryError) {
      const primaryMessage = primaryError instanceof Error ? primaryError.message : String(primaryError)
      logger.warn(LogCategory.LLM, "generate_scenario", "Primary provider failed", {
        data: { provider, error: primaryMessage },
      })

      // Retry with Sonnet (more capable) if primary was Haiku
      if (provider === "anthropic") {
        try {
          logger.info(LogCategory.LLM, "generate_scenario", "Retrying with Sonnet", {})
          const retryPrompt = `${prompt}\n\n${generateScenarioRetryPrompt(primaryMessage)}`
          const result = await callGenerateObject("anthropic-sonnet", retryPrompt)
          raw = result.object
          usedProvider = "anthropic"
        } catch (sonnetError) {
          const sonnetMessage = sonnetError instanceof Error ? sonnetError.message : String(sonnetError)
          logger.warn(LogCategory.LLM, "generate_scenario", "Sonnet retry also failed", {
            data: { error: sonnetMessage },
          })

          // Try OpenAI as last resort
          if (isOpenAIAvailable()) {
            const result = await callGenerateObject("openai", prompt)
            raw = result.object
            usedProvider = "openai"
          } else {
            throw sonnetError
          }
        }
      } else {
        // Primary was OpenAI, try Anthropic
        if (isAnthropicAvailable()) {
          const result = await callGenerateObject("anthropic", prompt)
          raw = result.object
          usedProvider = "anthropic"
        } else {
          throw primaryError
        }
      }
    }

    logger.info(LogCategory.LLM, "generate_scenario", "Structured object generated", {
      data: { provider: usedProvider, title: raw.title, nodeCount: raw.nodes.length },
    })

    // Step 5: Normalize and patch
    const scenario = normalizeAndPatchScenario(raw)

    // Step 6: Quality validation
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

type ProviderKey = "openai" | "anthropic" | "anthropic-sonnet"

function resolveProvider(preferred: "openai" | "anthropic" | "auto"): ProviderKey | null {
  if (preferred === "auto") {
    if (isAnthropicAvailable()) return "anthropic"
    if (isOpenAIAvailable()) return "openai"
    return null
  }

  if (preferred === "openai") {
    if (isOpenAIAvailable()) return "openai"
    if (isAnthropicAvailable()) return "anthropic"
    return null
  }

  if (preferred === "anthropic") {
    if (isAnthropicAvailable()) return "anthropic"
    if (isOpenAIAvailable()) return "openai"
    return null
  }

  return null
}

function getModel(providerKey: ProviderKey) {
  switch (providerKey) {
    case "anthropic": {
      const provider = createAnthropic({ apiKey: getAnthropicKey() })
      return provider(HAIKU_MODEL)
    }
    case "anthropic-sonnet": {
      const provider = createAnthropic({ apiKey: getAnthropicKey() })
      return provider(SONNET_MODEL)
    }
    case "openai": {
      const provider = createOpenAI({ apiKey: process.env.OPENAI_API_KEY })
      return provider(OPENAI_MODEL)
    }
  }
}

async function callGenerateObject(
  providerKey: ProviderKey,
  prompt: string
): Promise<{ object: typeof scenarioSchema._type }> {
  const model = getModel(providerKey)

  logger.debug(LogCategory.LLM, "generate_object", "Calling generateObject", {
    data: { provider: providerKey, promptLength: prompt.length },
  })

  // OpenAI strict JSON Schema mode rejects z.record(), z.discriminatedUnion(),
  // and deeply nested anyOf. Disable strict mode for OpenAI — the Zod schema
  // still validates the output post-generation.
  const openaiOptions = providerKey === "openai"
    ? { providerOptions: { openai: { strictJsonSchema: false } } }
    : {}

  const result = await generateObject({
    model,
    schema: scenarioSchema,
    schemaName: "CyberSecurityScenario",
    schemaDescription: "A complete cybersecurity incident response simulation scenario",
    system: prompt,
    prompt: "Generate the cybersecurity simulation scenario based on the instructions above.",
    maxOutputTokens: SCENARIO_MAX_TOKENS,
    temperature: 0.7,
    maxRetries: 2,
    ...openaiOptions,
  })

  logger.info(LogCategory.LLM, "generate_object", "generateObject completed", {
    data: {
      provider: providerKey,
      finishReason: result.finishReason,
      inputTokens: result.usage?.inputTokens,
      outputTokens: result.usage?.outputTokens,
      warnings: result.warnings?.map((w) => w.type) ?? [],
    },
  })

  return { object: result.object }
}
