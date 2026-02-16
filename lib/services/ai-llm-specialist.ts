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
import { logger, LogCategory, measureTime } from '@/lib/utils/logger'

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
    const generationStartTime = Date.now()
    
    logger.info(LogCategory.LLM, 'generate_challenge', 'Starting challenge generation', {
        data: {
            topic: userParams.topic,
            questionCount: userParams.questionCount,
            preferredProvider,
        },
    })

    try {
        // Step 1: Build enriched prompt
        logger.debug(LogCategory.LLM, 'build_prompt', 'Building challenge prompt')
        const promptStartTime = Date.now()
        const prompt = buildChallengePrompt(userParams, researchData)
        const promptDuration = Date.now() - promptStartTime
        logger.info(LogCategory.LLM, 'build_prompt', 'Prompt built successfully', {
            duration: promptDuration,
            data: { promptLength: prompt.length },
        })

        // Step 2: Determine provider
        const openaiConfigured = isOpenAIConfigured()
        const anthropicConfigured = isAnthropicConfigured()
        
        logger.debug(LogCategory.LLM, 'determine_provider', 'Checking LLM provider availability', {
            data: {
                preferredProvider,
                openaiConfigured,
                anthropicConfigured,
            },
        })
        
        const provider = determineProvider(preferredProvider)
        if (!provider) {
            logger.error(LogCategory.LLM, 'determine_provider', 'No LLM provider configured', {
                data: {
                    openaiConfigured,
                    anthropicConfigured,
                    preferredProvider,
                },
            })
            return {
                success: false,
                error: 'No LLM provider configured. Please set OPENAI_API_KEY or ANTHROPIC_API_KEY environment variable.',
            }
        }
        
        logger.info(LogCategory.LLM, 'determine_provider', 'Provider determined', {
            data: {
                provider,
                preferredProvider,
                openaiConfigured,
                anthropicConfigured,
            },
        })

        // Step 3: Generate challenge with LLM (with fallback)
        let response: string
        let usedProvider: 'openai' | 'anthropic'

        let primaryError: Error | null = null
        
        try {
            logger.info(LogCategory.LLM, 'llm_call', 'Calling LLM', {
                data: { provider },
            })
            
            const llmCallStartTime = Date.now()
            if (provider === 'openai') {
                response = await measureTime(
                    LogCategory.LLM,
                    'openai_call',
                    () => generateChallengeWithOpenAI(prompt, formatResearchData(researchData))
                )
                usedProvider = 'openai'
            } else {
                response = await measureTime(
                    LogCategory.LLM,
                    'anthropic_call',
                    () => generateChallengeWithAnthropic(prompt, formatResearchData(researchData))
                )
                usedProvider = 'anthropic'
            }
            const llmCallDuration = Date.now() - llmCallStartTime
            logger.info(LogCategory.LLM, 'llm_call', 'LLM call completed', {
                duration: llmCallDuration,
                data: { provider: usedProvider, responseLength: response.length },
            })
        } catch (error) {
            primaryError = error instanceof Error ? error : new Error(String(error))
            logger.warn(LogCategory.LLM, 'llm_call', 'Primary provider failed, attempting fallback', {
                data: { provider, error: primaryError.message },
            })
            
            // Fallback to other provider if available
            const fallbackProvider = provider === 'openai' ? 'anthropic' : 'openai'

            try {
                if (fallbackProvider === 'openai' && isOpenAIConfigured()) {
                    logger.info(LogCategory.LLM, 'llm_fallback', 'Falling back to OpenAI', {
                        data: { primaryProvider: provider },
                    })
                    const fallbackStartTime = Date.now()
                    response = await measureTime(
                        LogCategory.LLM,
                        'openai_fallback_call',
                        () => generateChallengeWithOpenAI(prompt, formatResearchData(researchData))
                    )
                    const fallbackDuration = Date.now() - fallbackStartTime
                    usedProvider = 'openai'
                    logger.info(LogCategory.LLM, 'llm_fallback', 'Fallback to OpenAI succeeded', {
                        duration: fallbackDuration,
                    })
                } else if (fallbackProvider === 'anthropic' && isAnthropicConfigured()) {
                    logger.info(LogCategory.LLM, 'llm_fallback', 'Falling back to Anthropic', {
                        data: { primaryProvider: provider },
                    })
                    const fallbackStartTime = Date.now()
                    response = await measureTime(
                        LogCategory.LLM,
                        'anthropic_fallback_call',
                        () => generateChallengeWithAnthropic(prompt, formatResearchData(researchData))
                    )
                    const fallbackDuration = Date.now() - fallbackStartTime
                    usedProvider = 'anthropic'
                    logger.info(LogCategory.LLM, 'llm_fallback', 'Fallback to Anthropic succeeded', {
                        duration: fallbackDuration,
                    })
                } else {
                    // Both providers failed or not configured
                    const errorMessage = primaryError.message
                    const isQuotaError = errorMessage.includes('429') || errorMessage.includes('quota')
                    const isAuthError = errorMessage.includes('401') || errorMessage.includes('403')
                    
                    if (isQuotaError) {
                        throw new Error(
                            'Both AI providers exceeded their quota limits. Please check your OpenAI and Anthropic API billing. ' +
                            `Primary error: ${errorMessage}`
                        )
                    } else if (isAuthError) {
                        throw new Error(
                            'AI provider authentication failed. Please check your API keys. ' +
                            `Primary error: ${errorMessage}`
                        )
                    } else {
                        throw new Error(
                            `Both AI providers failed. Primary error: ${errorMessage}. ` +
                            'Please check your API keys and try again later.'
                        )
                    }
                }
            } catch (fallbackError) {
                // Both providers failed
                const fallbackErrorMessage = fallbackError instanceof Error ? fallbackError.message : String(fallbackError)
                const primaryErrorMessage = primaryError.message
                
                const isQuotaError = fallbackErrorMessage.includes('429') || primaryErrorMessage.includes('429') || 
                                   fallbackErrorMessage.includes('quota') || primaryErrorMessage.includes('quota')
                
                if (isQuotaError) {
                    throw new Error(
                        'Both AI providers (OpenAI and Anthropic) exceeded their quota limits.\n\n' +
                        'To resolve this:\n' +
                        '1. Check OpenAI billing: https://platform.openai.com/account/billing\n' +
                        '2. Check Anthropic billing: https://console.anthropic.com/settings/billing\n' +
                        '3. Add credits or upgrade your plan for at least one provider\n' +
                        '4. Try again after updating your billing\n\n' +
                        `Primary error: ${primaryErrorMessage}\n` +
                        `Fallback error: ${fallbackErrorMessage}`
                    )
                } else {
                    throw new Error(
                        `Both AI providers failed.\n\n` +
                        `Primary (${provider}): ${primaryErrorMessage}\n` +
                        `Fallback (${fallbackProvider}): ${fallbackErrorMessage}\n\n` +
                        'Please check your API keys and try again later.'
                    )
                }
            }
        }

        // Step 4: Parse and validate response
        logger.debug(LogCategory.LLM, 'parse_response', 'Parsing LLM response')
        const parseStartTime = Date.now()
        const parsed = await measureTime(
            LogCategory.LLM,
            'parse_response',
            () => parseChallengeResponse(response, (error) => {
                logger.warn(LogCategory.LLM, 'parse_response', 'Parsing error, generating retry prompt', {
                    error: error instanceof Error ? error : new Error(String(error)),
                })
                return generateRetryPrompt(error)
            })
        )
        const parseDuration = Date.now() - parseStartTime
        logger.info(LogCategory.LLM, 'parse_response', 'Response parsed successfully', {
            duration: parseDuration,
            data: {
                title: parsed.title,
                questionsCount: parsed.questions.length,
                researchSourcesCount: parsed.researchSources?.length || 0,
            },
        })

        // Step 5: Build challenge input
        const challenge: ChallengeCreateInput = {
            title: parsed.title,
            scenario: parsed.scenario,
            questions: parsed.questions,
        }

        const totalDuration = Date.now() - generationStartTime
        logger.info(LogCategory.LLM, 'generate_challenge', 'Challenge generation completed successfully', {
            duration: totalDuration,
            data: {
                provider: usedProvider,
                title: challenge.title,
                questionsCount: challenge.questions.length,
            },
        })

        return {
            success: true,
            challenge,
            researchSources: parsed.researchSources,
            provider: usedProvider,
        }
    } catch (error) {
        const totalDuration = Date.now() - generationStartTime
        const errorMessage = error instanceof Error ? error.message : String(error)
        logger.error(LogCategory.LLM, 'generate_challenge', 'Challenge generation failed', {
            duration: totalDuration,
            error: error instanceof Error ? error : new Error(String(error)),
        })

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
