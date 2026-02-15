/**
 * AI/LLM Specialist Service
 * 
 * Main service that orchestrates challenge generation using LLMs.
 * Handles prompt building, LLM calls, response parsing, and validation.
 */

import type { ValidatedInformation } from '@/types/research'
import type { ChallengeCreateInput } from '@/lib/validations/challenge'
import { buildChallengePrompt, type UserParams } from '@/lib/llm/prompt-builder'
import { parseChallengeResponse, generateRetryPrompt } from '@/lib/llm/response-parser'
import { generateChallengeWithOpenAI, isOpenAIConfigured } from '@/lib/llm/openai-client'
import { generateChallengeWithAnthropic, isAnthropicConfigured } from '@/lib/llm/anthropic-client'

export interface ChallengeGenerationResult {
    success: boolean
    challenge?: ChallengeCreateInput
    researchSources?: Array<{ cve?: string; incident?: string; url: string }>
    error?: string
    provider?: 'openai' | 'anthropic'
}

/**
 * Generate challenge using LLM
 * 
 * @param userParams - User requirements (topic, focus, audience, etc.)
 * @param researchData - Validated research information
 * @param preferredProvider - Preferred LLM provider ('openai' | 'anthropic' | 'auto')
 * @returns Generated challenge or error
 */
export async function generateChallenge(
    userParams: UserParams,
    researchData: ValidatedInformation,
    preferredProvider: 'openai' | 'anthropic' | 'auto' = 'auto'
): Promise<ChallengeGenerationResult> {
    try {
        // Step 1: Build enriched prompt
        const prompt = buildChallengePrompt(userParams, researchData)

        // Step 2: Determine provider
        const provider = determineProvider(preferredProvider)
        if (!provider) {
            return {
                success: false,
                error: 'No LLM provider configured. Please set OPENAI_API_KEY or ANTHROPIC_API_KEY environment variable.',
            }
        }

        // Step 3: Generate challenge with LLM (with fallback)
        let response: string
        let usedProvider: 'openai' | 'anthropic'

        try {
            if (provider === 'openai') {
                response = await generateChallengeWithOpenAI(prompt, formatResearchData(researchData))
                usedProvider = 'openai'
            } else {
                response = await generateChallengeWithAnthropic(prompt, formatResearchData(researchData))
                usedProvider = 'anthropic'
            }
        } catch (error) {
            // Fallback to other provider if available
            const fallbackProvider = provider === 'openai' ? 'anthropic' : 'openai'

            if (fallbackProvider === 'openai' && isOpenAIConfigured()) {
                console.warn(`Primary provider (${provider}) failed, falling back to OpenAI`)
                response = await generateChallengeWithOpenAI(prompt, formatResearchData(researchData))
                usedProvider = 'openai'
            } else if (fallbackProvider === 'anthropic' && isAnthropicConfigured()) {
                console.warn(`Primary provider (${provider}) failed, falling back to Anthropic`)
                response = await generateChallengeWithAnthropic(prompt, formatResearchData(researchData))
                usedProvider = 'anthropic'
            } else {
                throw error
            }
        }

        // Step 4: Parse and validate response
        const parsed = await parseChallengeResponse(response, (error) => {
            // If parsing fails, we could retry with improved prompt
            // For now, just return the error
            return generateRetryPrompt(error)
        })

        // Step 5: Build challenge input
        const challenge: ChallengeCreateInput = {
            title: parsed.title,
            scenario: parsed.scenario,
            questions: parsed.questions,
        }

        return {
            success: true,
            challenge,
            researchSources: parsed.researchSources,
            provider: usedProvider,
        }
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error)
        console.error('Error generating challenge:', errorMessage)

        return {
            success: false,
            error: errorMessage,
        }
    }
}

/**
 * Determine which provider to use
 */
function determineProvider(preferred: 'openai' | 'anthropic' | 'auto'): 'openai' | 'anthropic' | null {
    if (preferred === 'auto') {
        // Prefer Anthropic if both are available (user preference)
        if (isAnthropicConfigured()) {
            return 'anthropic'
        }
        if (isOpenAIConfigured()) {
            return 'openai'
        }
        return null
    }

    if (preferred === 'openai' && isOpenAIConfigured()) {
        return 'openai'
    }

    if (preferred === 'anthropic' && isAnthropicConfigured()) {
        return 'anthropic'
    }

    // Fallback to other provider if preferred is not available
    if (preferred === 'openai' && isAnthropicConfigured()) {
        return 'anthropic'
    }

    if (preferred === 'anthropic' && isOpenAIConfigured()) {
        return 'openai'
    }

    return null
}

/**
 * Format research data for LLM context
 */
function formatResearchData(researchData: ValidatedInformation): string {
    const sections: string[] = []

    // CVEs
    if (researchData.vulnerabilities.length > 0) {
        sections.push(`CVEs: ${researchData.vulnerabilities.map(v => `${v.cve} (${v.severity})`).join(', ')}`)
    }

    // Attack Structure
    if (researchData.attackStructure.mitreTechniques.length > 0) {
        sections.push(`MITRE ATT&CK Techniques: ${researchData.attackStructure.mitreTechniques.slice(0, 5).join(', ')}`)
    }

    // Resolution
    if (researchData.resolution.patches.length > 0) {
        sections.push(`Patches Available: ${researchData.resolution.patches.length} patches`)
    }

    // Context
    if (researchData.context.rootCause) {
        sections.push(`Root Cause: ${researchData.context.rootCause.substring(0, 200)}...`)
    }

    // Sources
    if (researchData.sources.length > 0) {
        sections.push(`Sources: ${researchData.sources.length} research sources`)
    }

    return sections.join('\n')
}
