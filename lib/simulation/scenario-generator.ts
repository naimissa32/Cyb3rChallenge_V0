/**
 * Scenario Generator
 *
 * Orchestrates the full pipeline: prompt building → LLM call → parsing.
 * Follows the same pattern as lib/services/ai-llm-specialist.ts.
 */

import { createHash } from "crypto"
import type { CompleteResearchResult } from "@/types/research"
import type { ScenarioGenerationInput, Scenario, SkillProfile, ScenarioRubric, AttackChainStep, PreventionControls } from "@/types/simulation"
import type { NistMappingEntry } from "@/types/mitre-nist"
import { buildScenarioPrompt, buildEducationalEnrichmentPrompt } from "@/lib/simulation/scenario-prompt-builder"
import { parseScenarioResponse, generateScenarioRetryPrompt } from "@/lib/simulation/scenario-parser"
import { validateScenarioQuality } from "@/lib/simulation/scenario-quality-validator"
import { generateScenarioRubric, type EvaluationFramework } from "@/lib/simulation/rubric-engine"
import { deriveEvaluationFramework } from "@/lib/simulation/framework-selector"
import { generateChallengeWithOpenAI, isOpenAIConfigured, GPT_41_MODEL } from "@/lib/llm/openai-client"
import { generateChallengeWithAnthropic, isAnthropicConfigured } from "@/lib/llm/anthropic-client"
import { logger, LogCategory } from "@/lib/utils/logger"
import { prisma } from "@/lib/db/client"

// Educational fields (S0/S3b/keyLearnings) moved to parallel Haiku call — gameplay JSON is now smaller.
// Easy → ~4500-5500 tokens for 12 sections (was 8000 with S0/S3b/keyLearnings)
const EASY_MAX_TOKENS = 7500
// Medium → ~7500-8500 tokens for 12 sections (was 11000 with 14 sections)
const MEDIUM_MAX_TOKENS = 9000
// Hard → complex nodes/edges but still 12 sections
const HARD_MAX_TOKENS = 10500
// Educational enrichment on Haiku — cveReferences, attackChain, preventionControls, keyLearnings
const EDUCATIONAL_MAX_TOKENS = 2500

export interface ScenarioGenerationResult {
  success: boolean
  scenario?: Scenario
  rubric?: ScenarioRubric
  framework?: EvaluationFramework
  contentHash?: string
  error?: string
  provider?: "openai" | "anthropic"
  /** MITRE technique ID used as anchor, if nistMapping was provided */
  mitreTechniqueId?: string
  /** MITRE tactic ID of the anchor technique */
  mitreTacticId?: string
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
  /**
   * MITRE ATT&CK + NIST 800-61 mapping for the primary technique.
   * When provided: injects hard constraints into the prompt and enables
   * 4 additional post-generation quality checks.
   * Without this: pipeline behaves identically to previous behavior.
   */
  nistMapping?: NistMappingEntry
}

/**
 * Educational enrichment fields generated in parallel with the main scenario call.
 * All fields are optional — if Haiku fails, the scenario is still valid (degrades gracefully).
 */
interface EducationalEnrichment {
  cveReferences?: string[]
  cvssScore?: string
  exploitMechanism?: string
  attackChain?: AttackChainStep[]
  realIncidentContext?: string
  preventionControls?: PreventionControls
  keyLearnings?: {
    techniquesExercised: { id: string; name: string; observation: string }[]
    conceptKey: string
  }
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
  const { preferredProvider = "auto", userProfiles, framework: frameworkOverride, sector, companySize, regulations, teamProfileId, seniority, nistMapping } = options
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

    const prompt = buildScenarioPrompt(input, validated, { userProfiles, framework, seniority, nistMapping })

    // Start educational enrichment in parallel — Haiku ~5-8s, GPT-4.1 ~80-100s
    // By the time the main LLM returns, enrichment is already resolved. Zero added latency.
    const educationalPromise = generateEducationalEnrichment(input, validated)

    logger.info(LogCategory.LLM, "build_scenario_prompt", "Scenario prompt built", {
      data: { promptLength: prompt.length },
    })

    // ── [GEN DEBUG] Full prompt sent to LLM ──────────────────────────────────
    console.log("\n" + "═".repeat(72))
    console.log("[GEN] PROMPT ENVIADO AL LLM")
    console.log("  topic     :", input.topic)
    console.log("  role      :", input.role ?? "—")
    console.log("  sector    :", input.sector ?? "—")
    console.log("  difficulty:", input.difficulty ?? "medium")
    console.log("  framework :", framework)
    console.log("  seniority :", seniority ?? "—")
    console.log("  chars     :", prompt.length, "| ~tokens:", Math.round(prompt.length / 4))
    console.log("─".repeat(72))
    console.log(prompt)
    console.log("═".repeat(72) + "\n")

    // Step 2: Determine provider
    // GPT-4.1 (OpenAI) for all difficulties — Anthropic/Sonnet as contingency fallback
    const difficulty = input.difficulty ?? "medium"
    const effectiveProvider = "openai"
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

    // ── [GEN DEBUG] Raw LLM response ─────────────────────────────────────────
    console.log("\n" + "═".repeat(72))
    console.log("[GEN] RAW RESPONSE DEL LLM")
    console.log("  provider  :", usedProvider)
    console.log("  chars     :", rawResponse.length, "| ~tokens:", Math.round(rawResponse.length / 4))
    console.log("  startsWithBrace:", rawResponse.trimStart().startsWith("{"))
    console.log("─".repeat(72))
    console.log(rawResponse)
    console.log("═".repeat(72) + "\n")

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

      const retryHint = generateScenarioRetryPrompt(parseMessage, input.difficulty)

      logger.info(LogCategory.LLM, "generate_scenario", "Retrying with GPT-4.1", {
        data: { retryHint: retryHint.substring(0, 200) },
      })

      // Retry with GPT-4.1 and corrective instructions
      const RETRY_MAX_TOKENS = 14000
      const retryPrompt = `${prompt}\n\n${retryHint}`
      const retryResponse = await generateChallengeWithOpenAI(
        retryPrompt,
        `Generate the complete scenario JSON. CRITICAL: Output ONLY a single valid JSON object. No markdown, no explanation, no text before or after the JSON. Do not truncate.`,
        RETRY_MAX_TOKENS,
        GPT_41_MODEL
      )
      scenario = await parseScenarioResponse(retryResponse)
    }

    // Sanitize broken graph references BEFORE quality validation.
    // The LLM occasionally generates node/edge IDs in nodes[] but references slightly
    // different IDs in actionEffects (typos, case, truncation). These are cosmetic effects
    // (graph animations) — removing them silently is far better than failing + retrying.
    scenario = sanitizeGraphReferences(scenario)

    // Merge educational enrichment — already resolved by now (parallel Haiku call)
    const educationalFields = await educationalPromise
    scenario = mergeEducationalEnrichment(scenario, educationalFields)

    // ── [GEN DEBUG] Parsed scenario structure ────────────────────────────────
    console.log("\n" + "═".repeat(72))
    console.log("[GEN] SCENARIO PARSEADO")
    console.log("  id         :", scenario.id)
    console.log("  title      :", scenario.title)
    console.log("  subtitle   :", scenario.subtitle)
    console.log("  difficulty :", scenario.difficulty)
    console.log("  category   :", scenario.category)
    console.log("  estimatedMin:", scenario.estimatedMinutes)
    console.log("  scope      :", scenario.scope ?? "—")
    console.log("─".repeat(72))
    console.log("  NARRATIVE:")
    console.log("  ", scenario.narrative)
    console.log("─".repeat(72))
    console.log("  OBJECTIVES:")
    scenario.objectives.forEach((o, i) => console.log(`    ${i + 1}. ${o}`))
    console.log("─".repeat(72))
    console.log("  STAGES:")
    scenario.stages.forEach((s) =>
      console.log(`    [${s.id}] ${s.label} — ${s.durationSeconds}s — ${s.objective}`)
    )
    console.log("─".repeat(72))
    console.log("  ACTIONS:", `(${scenario.actions.length} total)`)
    scenario.actions.forEach((a) => {
      const effects = scenario.actionEffects?.[a.id] ?? []
      const scoreEffect = effects.find((e) => e.type === "score")
      const unlocks = effects
        .filter((e) => e.type === "unlock-action")
        .map((e) => (e as { type: "unlock-action"; actionId: string }).actionId)
      const scoreDelta = scoreEffect && scoreEffect.type === "score" ? scoreEffect.delta : undefined
      console.log(`    [${a.state ?? "?"}] ${a.id} — "${a.label}"`)
      console.log(`           score delta: ${scoreDelta !== undefined ? scoreDelta : "⚠ MISSING"} | unlocks: ${unlocks.join(", ") || "none"} | effects: ${effects.length}`)
    })
    console.log("─".repeat(72))
    console.log("  OPTIMAL SEQUENCE:")
    console.log("  ", (scenario.optimalSequence ?? []).join(" → ") || "⚠ NOT SET")
    console.log("─".repeat(72))
    console.log("  NODES:", `(${scenario.nodes.length})`)
    scenario.nodes.forEach((n) => console.log(`    [${n.state}] ${n.id} — ${n.label}`))
    console.log("─".repeat(72))
    console.log("  ATTACKER EVENTS:", `(${scenario.attackerEvents.length})`)
    scenario.attackerEvents.forEach((e) => {
      const chatEffect = e.effects.find((ef) => ef.type === "chat")
      const chatMsg = chatEffect && chatEffect.type === "chat" ? chatEffect.message.text : "—"
      console.log(`    t=${e.triggerAfterSeconds}s [stage: ${e.triggerIfStageIs ?? "any"}] id:${e.id}`)
      console.log(`      effects: ${e.effects.map((ef) => ef.type).join(", ")}`)
      console.log(`      chat: ${typeof chatMsg === "string" ? chatMsg.substring(0, 120) : "—"}`)
    })
    console.log("═".repeat(72) + "\n")

    // ── [GEN DEBUG] ChallengeDesign (hilo conductor, traps, fictional context) ──
    console.log("\n" + "═".repeat(72))
    console.log("[GEN] CHALLENGE DESIGN")
    if (scenario.challengeDesign) {
      const cd = scenario.challengeDesign
      console.log("  hiloConductor :", cd.hiloConductor)
      console.log("  narrativeFrame:", cd.narrativeFrame, "(A=first-responder B=called-in C=lead D=drill-real E=outsourced F=red-to-blue)")
      console.log("─".repeat(72))
      console.log("  FICTIONAL CONTEXT:")
      console.log("    company   :", cd.fictionalContext.companyName)
      console.log("    sector    :", cd.fictionalContext.companySector)
      console.log("    caseNumber:", cd.fictionalContext.caseNumber)
      console.log("    stakes    :", cd.fictionalContext.stakes)
      console.log("    time      :", cd.fictionalContext.timeContext)
      console.log("─".repeat(72))
      console.log("  TRAP MAP:", `(${Object.keys(cd.trapMap ?? {}).length} traps)`)
      for (const [actionId, trap] of Object.entries(cd.trapMap ?? {})) {
        if (!trap) continue
        console.log(`    [${actionId}]`)
        console.log(`      archetype   : ${trap.archetype} — ${trapDescription(trap.archetype)}`)
        console.log(`      deliveryMode: ${trap.deliveryMode} — ${deliveryDescription(trap.deliveryMode)}`)
        console.log(`      stage       : ${trap.stageId}`)
        if (trap.socialTrigger) console.log(`      socialTrigger: "${trap.socialTrigger}"`)
      }
    } else {
      console.log("  ⚠ challengeDesign NOT PRESENT in scenario")
    }
    console.log("═".repeat(72) + "\n")

    // ── [GEN DEBUG] Initial chat messages ────────────────────────────────────
    console.log("\n" + "═".repeat(72))
    console.log("[GEN] INITIAL CHAT", `(${scenario.initialChat.length} messages)`)
    scenario.initialChat.forEach((msg, i) => {
      console.log(`  [${i + 1}] [${msg.role}] ${msg.roleLabel ?? ""}`)
      console.log(`       "${msg.text}"`)
    })
    console.log("═".repeat(72) + "\n")

    // ── [GEN DEBUG] Artifacts ─────────────────────────────────────────────────
    console.log("\n" + "═".repeat(72))
    console.log("[GEN] ARTIFACTS", `(${scenario.artifacts.length} total)`)
    scenario.artifacts.forEach((art) => {
      console.log(`  [${art.id}] "${art.title}" (${art.kind}) — visibleOnStart: ${art.visibleOnStart}`)
      console.log("  CONTENT PREVIEW:")
      console.log("  " + art.content.substring(0, 400).replace(/\n/g, "\n  "))
      if (art.content.length > 400) console.log(`  ... (${art.content.length - 400} more chars)`)
      console.log("")
    })
    console.log("═".repeat(72) + "\n")

    // ── [GEN DEBUG] Action Feedback (post-action messages to user) ────────────
    if (scenario.actionFeedback && Object.keys(scenario.actionFeedback).length > 0) {
      console.log("\n" + "═".repeat(72))
      console.log("[GEN] ACTION FEEDBACK")
      for (const [actionId, feedback] of Object.entries(scenario.actionFeedback)) {
        if (!feedback) continue
        console.log(`  [${actionId}]`)
        console.log(`    correct   : "${feedback.correctFeedback}"`)
        console.log(`    premature : "${feedback.prematureFeedback}"`)
        console.log(`    skillTested: "${feedback.skillTested}"`)
      }
      console.log("═".repeat(72) + "\n")
    }

    // ── [GEN DEBUG] Premature action penalties ────────────────────────────────
    if (scenario.prematureActionPenalties && Object.keys(scenario.prematureActionPenalties).length > 0) {
      console.log("\n" + "═".repeat(72))
      console.log("[GEN] PREMATURE PENALTIES")
      for (const [actionId, penalty] of Object.entries(scenario.prematureActionPenalties)) {
        if (!penalty) continue
        console.log(`  [${actionId}] penalty=${penalty.penalty} | requires first: [${penalty.requiredFirst.join(", ")}]`)
        console.log(`    warning: "${penalty.warningMessage}"`)
      }
      console.log("═".repeat(72) + "\n")
    }

    // Step 5: Quality validation — errors are fatal, warnings are logged
    const qualityIssues = validateScenarioQuality(scenario, seniority ?? input.seniority, nistMapping)
    const errors = qualityIssues.filter((i) => i.level === "error")
    const warnings = qualityIssues.filter((i) => i.level === "warning")

    if (warnings.length > 0) {
      logger.warn(LogCategory.LLM, "generate_scenario", "Scenario quality warnings", {
        data: { warnings: warnings.map((w) => w.message) },
      })
    }

    // ── [GEN DEBUG] Quality validation summary ───────────────────────────────
    console.log("\n" + "═".repeat(72))
    console.log("[GEN] QUALITY VALIDATION")
    if (qualityIssues.length === 0) {
      console.log("  ✓ All checks passed — scenario is valid")
    } else {
      const passCount = 8 - qualityIssues.length  // 8 total checks in validator
      console.log(`  PASS: ${Math.max(0, passCount)} | WARN: ${warnings.length} | FAIL (ERROR): ${errors.length}`)
      warnings.forEach((w) => console.log(`  ⚠ WARN [${w.code}] ${w.message}`))
      errors.forEach((e)   => console.log(`  ✗ FAIL [${e.code}] ${e.message}`))
    }
    console.log("═".repeat(72) + "\n")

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

    return {
      success: true,
      scenario,
      rubric,
      framework,
      contentHash,
      provider: usedProvider,
      mitreTechniqueId: nistMapping?.techniqueId,
      mitreTacticId: nistMapping?.tacticId,
    }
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

function trapDescription(archetype: string): string {
  const map: Record<string, string> = {
    T1: "Urgency Override — contain before investigating",
    T2: "Scope Blindspot — partial containment, ignores lateral movement",
    T3: "Evidence Destroyer — eradicate before collecting evidence",
    T4: "False Recovery — recover before root cause is confirmed gone",
    T5: "Analysis Paralysis — keep investigating when action window is closing",
    T6: "Partial Closure — document superficially, miss root cause confirmation",
  }
  return map[archetype] ?? archetype
}

function deliveryDescription(mode: string): string {
  const map: Record<string, string> = {
    A: "Silent — action appears available, no external pressure",
    B: "Character pressure — chat message pushes wrong action",
    C: "Event pressure — attacker event fires just before decision point",
  }
  return map[mode] ?? mode
}

/**
 * Removes actionEffects entries that reference nodeIds/edgeIds/artifactIds that don't exist.
 *
 * Context: The LLM generates node IDs ("aws-iam-role") and then independently
 * references them in actionEffects — small discrepancies (typos, truncation) cause
 * INVALID_NODE_REF / INVALID_EDGE_REF errors in the quality validator, which are fatal
 * and trigger a full retry (doubling generation time).
 *
 * These effects are cosmetic only (graph animations). Stripping broken refs silently
 * keeps the scenario structurally valid without any impact on gameplay logic.
 */
function sanitizeGraphReferences(scenario: Scenario): Scenario {
  const nodeIds = new Set(scenario.nodes.map((n) => n.id))
  const edgeIds = new Set(scenario.edges.map((e) => e.id))
  const artifactIds = new Set(scenario.artifacts.map((a) => a.id))

  let brokenCount = 0
  const sanitizedEffects: typeof scenario.actionEffects = {}

  for (const [actionId, effects] of Object.entries(scenario.actionEffects)) {
    const cleaned = effects.filter((effect) => {
      if (effect.type === "node-state" && !nodeIds.has(effect.nodeId)) {
        brokenCount++
        return false
      }
      if (effect.type === "edge-state" && !edgeIds.has(effect.edgeId)) {
        brokenCount++
        return false
      }
      if (effect.type === "unlock-artifact" && !artifactIds.has(effect.artifactId)) {
        brokenCount++
        return false
      }
      return true
    })
    sanitizedEffects[actionId as import("@/types/simulation").ActionId] = cleaned
  }

  if (brokenCount > 0) {
    logger.warn(LogCategory.LLM, "sanitize_graph_references", `Removed ${brokenCount} broken graph references from actionEffects`, {
      data: { brokenCount },
    })
  }

  return { ...scenario, actionEffects: sanitizedEffects }
}

/**
 * Generates educational enrichment fields using claude-haiku in parallel with the main LLM call.
 * Never throws — returns an empty object on failure so the scenario is still valid.
 * ~5-8s on Haiku vs ~80-100s for the main GPT-4.1 call → zero added latency.
 */
async function generateEducationalEnrichment(
  input: ScenarioGenerationInput,
  validated: NonNullable<import("@/types/research").CompleteResearchResult["validated"]>
): Promise<EducationalEnrichment> {
  if (!isAnthropicConfigured()) return {}

  try {
    const HAIKU_MODEL = "claude-haiku-4-5-20251001"
    const enrichmentPrompt = buildEducationalEnrichmentPrompt(input, validated)

    const raw = await generateChallengeWithAnthropic(
      enrichmentPrompt,
      `Output ONLY a single valid JSON object. No markdown, no explanation. The entire response must be parseable by JSON.parse().`,
      EDUCATIONAL_MAX_TOKENS,
      HAIKU_MODEL
    )

    // Extract JSON from response (may have leading/trailing whitespace)
    const jsonStart = raw.indexOf("{")
    const jsonEnd = raw.lastIndexOf("}")
    if (jsonStart === -1 || jsonEnd === -1) return {}

    const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1)) as Record<string, unknown>

    const enrichment: EducationalEnrichment = {}

    if (Array.isArray(parsed.cveReferences)) enrichment.cveReferences = parsed.cveReferences as string[]
    if (typeof parsed.cvssScore === "string" && parsed.cvssScore) enrichment.cvssScore = parsed.cvssScore
    if (typeof parsed.exploitMechanism === "string" && parsed.exploitMechanism) enrichment.exploitMechanism = parsed.exploitMechanism
    if (Array.isArray(parsed.attackChain) && parsed.attackChain.length > 0) {
      enrichment.attackChain = parsed.attackChain as AttackChainStep[]
    }
    if (typeof parsed.realIncidentContext === "string" && parsed.realIncidentContext) enrichment.realIncidentContext = parsed.realIncidentContext

    if (parsed.preventionControls && typeof parsed.preventionControls === "object") {
      const pc = parsed.preventionControls as Record<string, unknown>
      enrichment.preventionControls = {
        immediatePatches:      Array.isArray(pc.immediatePatches)      ? pc.immediatePatches as string[]      : [],
        hardeningSteps:        Array.isArray(pc.hardeningSteps)        ? pc.hardeningSteps as string[]        : [],
        detectionRules:        Array.isArray(pc.detectionRules)        ? pc.detectionRules as string[]        : [],
        credentialHygiene:     Array.isArray(pc.credentialHygiene)     ? pc.credentialHygiene as string[]     : [],
        frameworkPhaseMapping: (pc.frameworkPhaseMapping && typeof pc.frameworkPhaseMapping === "object")
          ? pc.frameworkPhaseMapping as Record<string, string>
          : {},
      }
    }

    if (parsed.keyLearnings && typeof parsed.keyLearnings === "object") {
      const kl = parsed.keyLearnings as Record<string, unknown>
      if (Array.isArray(kl.techniquesExercised) && typeof kl.conceptKey === "string") {
        enrichment.keyLearnings = {
          techniquesExercised: kl.techniquesExercised as { id: string; name: string; observation: string }[],
          conceptKey: kl.conceptKey,
        }
      }
    }

    logger.info(LogCategory.LLM, "generate_educational_enrichment", "Educational enrichment generated", {
      data: {
        hasCveRefs: (enrichment.cveReferences?.length ?? 0) > 0,
        hasAttackChain: (enrichment.attackChain?.length ?? 0) > 0,
        hasPreventionControls: !!enrichment.preventionControls,
        hasKeyLearnings: !!enrichment.keyLearnings,
      },
    })

    return enrichment
  } catch (err) {
    logger.warn(LogCategory.LLM, "generate_educational_enrichment", "Educational enrichment failed (non-critical)", {
      error: err instanceof Error ? err : new Error(String(err)),
    })
    return {}
  }
}

/**
 * Merges educational enrichment fields into the parsed scenario.
 * Only sets fields that don't already exist in the scenario (LLM may have included some).
 */
function mergeEducationalEnrichment(scenario: Scenario, enrichment: EducationalEnrichment): Scenario {
  if (!enrichment || Object.keys(enrichment).length === 0) return scenario

  const merged = { ...scenario }

  if (!merged.cveReferences && enrichment.cveReferences?.length)    merged.cveReferences    = enrichment.cveReferences
  if (!merged.cvssScore && enrichment.cvssScore)                     merged.cvssScore        = enrichment.cvssScore
  if (!merged.exploitMechanism && enrichment.exploitMechanism)       merged.exploitMechanism = enrichment.exploitMechanism
  if (!merged.attackChain && enrichment.attackChain?.length)         merged.attackChain      = enrichment.attackChain
  if (!merged.realIncidentContext && enrichment.realIncidentContext)  merged.realIncidentContext = enrichment.realIncidentContext
  if (!merged.preventionControls && enrichment.preventionControls)   merged.preventionControls  = enrichment.preventionControls

  // keyLearnings lives inside challengeDesign.debriefNarrative
  if (enrichment.keyLearnings && merged.challengeDesign?.debriefNarrative && !merged.challengeDesign.debriefNarrative.keyLearnings) {
    merged.challengeDesign = {
      ...merged.challengeDesign,
      debriefNarrative: {
        ...merged.challengeDesign.debriefNarrative,
        keyLearnings: enrichment.keyLearnings,
      },
    }
  }

  return merged
}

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
    // Easy: GPT-4.1 primary. On failure the caller falls back to Anthropic/Haiku.
    return generateChallengeWithOpenAI(
      prompt,
      `Generate the complete scenario JSON.`,
      maxTokens,
      GPT_41_MODEL
    )
  }

  // Anthropic path:
  // Easy (contingency) → Haiku | Medium/Hard → Sonnet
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
