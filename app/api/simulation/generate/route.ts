/**
 * API Route: POST /api/simulation/generate
 *
 * Generates a dynamic simulation scenario from a topic.
 * Pipeline: research → scenario generation → validation → response.
 */

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { ApiErrorCode, createErrorResponse, createSuccessResponse } from "@/types/api"
import { checkRateLimit } from "@/lib/middleware/rate-limit"
import { logger, LogCategory } from "@/lib/utils/logger"
import { performResearch } from "@/lib/research/research-agent"
import { generateScenario } from "@/lib/simulation/scenario-generator"
import type { ScenarioGenerationInput } from "@/types/simulation"

const ENDPOINT = "/api/simulation/generate"

// 3 scenarios per hour — more expensive to generate than challenges
const RATE_LIMIT_CONFIG = {
  maxRequests: 3,
  windowMs: 60 * 60 * 1000,
}

const requestSchema = z.object({
  topic: z.string().min(3).max(500).trim(),
  role: z.enum(["ciso", "security-engineer", "soc-analyst", "student"]).optional(),
  sector: z.string().max(100).trim().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  focus: z.array(z.string().max(100)).max(5).optional(),
  context: z.string().max(500).trim().optional(),
})

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Rate limit
    const rateLimitResult = await checkRateLimit(request, ENDPOINT, RATE_LIMIT_CONFIG)
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.RATE_LIMIT_EXCEEDED,
          `Rate limit exceeded. Maximum ${RATE_LIMIT_CONFIG.maxRequests} scenarios per hour. Retry in ${rateLimitResult.retryAfter} seconds.`
        ),
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimitResult.retryAfter),
            "X-RateLimit-Remaining": String(rateLimitResult.remaining ?? 0),
          },
        }
      )
    }

    // Parse and validate body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Request body must be valid JSON"),
        { status: 400 }
      )
    }

    const parsed = requestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "Invalid request parameters",
          parsed.error.flatten()
        ),
        { status: 400 }
      )
    }

    const input: ScenarioGenerationInput = {
      topic: parsed.data.topic,
      role: parsed.data.role,
      sector: parsed.data.sector,
      difficulty: parsed.data.difficulty,
      focus: parsed.data.focus,
      context: parsed.data.context,
    }

    logger.info(LogCategory.API, "simulation_generate_post", "Scenario generation request received", {
      data: { topic: input.topic, role: input.role, sector: input.sector, difficulty: input.difficulty },
    })

    // Research phase
    const research = await performResearch({
      topic: input.topic,
      keywords: [input.topic, input.sector ?? "cybersecurity", "incident response"],
      focus: "all",
    })

    if (!research.validated) {
      logger.warn(LogCategory.API, "simulation_generate_post", "Research returned no validated data", {
        data: { topic: input.topic, sourcesCount: research.metadata.sourcesCount },
      })
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.INTERNAL_ERROR,
          "Could not gather enough threat intelligence for this topic. Try a more specific topic."
        ),
        { status: 422 }
      )
    }

    // Generation phase
    const result = await generateScenario(input, research, { preferredProvider: "auto" })

    if (!result.success || !result.scenario) {
      logger.error(LogCategory.API, "simulation_generate_post", "Scenario generation failed", {
        data: { error: result.error },
      })
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.INTERNAL_ERROR,
          result.error ?? "Scenario generation failed. Please try again."
        ),
        { status: 500 }
      )
    }

    logger.info(LogCategory.API, "simulation_generate_post", "Scenario generated successfully", {
      data: {
        scenarioId: result.scenario.id,
        provider: result.provider,
        nodeCount: result.scenario.nodes.length,
      },
    })

    return NextResponse.json(createSuccessResponse(result.scenario, "Scenario generated successfully"), {
      status: 201,
    })
  } catch (error) {
    logger.error(LogCategory.API, "simulation_generate_post", "Unexpected error during scenario generation", {
      error: error instanceof Error ? error : new Error(String(error)),
    })

    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}
