/**
 * Anthropic Client
 * 
 * Client for Anthropic API to generate cybersecurity challenges using Claude.
 */

import Anthropic from '@anthropic-ai/sdk'
import { logger, LogCategory } from '@/lib/utils/logger'

const DEFAULT_MODEL = 'claude-sonnet-4-5-20250929' // Claude Sonnet 4.5 — for challenges
const HAIKU_MODEL = 'claude-haiku-4-5-20251001'    // Claude Haiku 4.5 — for scenarios (5-10x faster)
const DEFAULT_TIMEOUT = 60000 // 60 seconds
const MAX_RETRIES = 3

/**
 * Clean and validate API key from environment variable
 * Removes whitespace, quotes, and validates format
 */
function cleanApiKey(rawKey: string | undefined): string | null {
  if (!rawKey) {
    return null
  }
  
  // Remove leading/trailing whitespace
  let cleaned = rawKey.trim()
  
  // Remove surrounding quotes if present (single or double)
  if ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
    cleaned = cleaned.slice(1, -1).trim()
  }
  
  // Validate format
  if (!cleaned.startsWith('sk-ant-')) {
    logger.warn(LogCategory.LLM, 'anthropic_config', 'API key format invalid', {
      data: {
        originalLength: rawKey.length,
        cleanedLength: cleaned.length,
        originalPrefix: rawKey.substring(0, 10) + '...',
        cleanedPrefix: cleaned.substring(0, 10) + '...',
        hasQuotes: rawKey.includes('"') || rawKey.includes("'"),
        hasWhitespace: rawKey !== rawKey.trim(),
      },
    })
    return null
  }
  
  return cleaned
}

// Get and clean API key from environment (check both variables)
const rawApiKey = getApiKeyFromEnv()
const apiKey = cleanApiKey(rawApiKey)
const usingKey2 = !!process.env.ANTHROPIC_API_KEY_2

// Log API key status (without exposing the actual key)
if (!apiKey) {
  logger.warn(LogCategory.LLM, 'anthropic_config', 'ANTHROPIC_API_KEY not found or invalid', {
    data: {
      hasKey2: !!process.env.ANTHROPIC_API_KEY_2,
      hasKey1: !!process.env.ANTHROPIC_API_KEY,
      rawKeyLength: rawApiKey?.length || 0,
      rawKeyPrefix: rawApiKey ? rawApiKey.substring(0, 10) + '...' : null,
      hasQuotes: rawApiKey ? (rawApiKey.includes('"') || rawApiKey.includes("'")) : false,
      hasWhitespace: rawApiKey ? (rawApiKey !== rawApiKey.trim()) : false,
    },
  })
} else {
  logger.debug(LogCategory.LLM, 'anthropic_config', 'ANTHROPIC_API_KEY found and cleaned', {
    data: {
      hasKey: true,
      usingKey2, // Indicates which variable is being used
      keyLength: apiKey.length,
      keyPrefix: apiKey.substring(0, 7) + '...', // Show first 7 chars for verification
      keyStartsWithSkAnt: apiKey.startsWith('sk-ant-'),
      wasCleaned: rawApiKey !== apiKey,
      originalLength: rawApiKey?.length || 0,
    },
  })
}

/**
 * Get API key from environment variables
 * Priority: ANTHROPIC_API_KEY_2 > ANTHROPIC_API_KEY
 */
function getApiKeyFromEnv(): string | undefined {
  // Try ANTHROPIC_API_KEY_2 first (new variable)
  if (process.env.ANTHROPIC_API_KEY_2) {
    return process.env.ANTHROPIC_API_KEY_2
  }
  // Fallback to ANTHROPIC_API_KEY (original variable)
  return process.env.ANTHROPIC_API_KEY
}

/**
 * Get or create Anthropic client with current API key
 * Creates client dynamically to ensure we always use the latest key from environment
 * Priority: ANTHROPIC_API_KEY_2 > ANTHROPIC_API_KEY
 */
function getAnthropicClient(): Anthropic | null {
  const rawKey = getApiKeyFromEnv()
  const currentKey = cleanApiKey(rawKey)
  if (!currentKey) {
    return null
  }
  
  return new Anthropic({
    apiKey: currentKey,
    timeout: DEFAULT_TIMEOUT,
  })
}

/**
 * Generate challenge using Anthropic
 * 
 * @param prompt - Full prompt with system message, context, and instructions
 * @param researchData - Optional research data for RAG
 * @returns Generated challenge as JSON string
 */
export { HAIKU_MODEL }

export async function generateChallengeWithAnthropic(
  prompt: string,
  researchData?: string,
  maxTokens: number = 4000,
  model: string = DEFAULT_MODEL
): Promise<string> {
  // Get current API key and create client dynamically (priority: ANTHROPIC_API_KEY_2 > ANTHROPIC_API_KEY)
  const currentRawKey = getApiKeyFromEnv()
  const currentKey = cleanApiKey(currentRawKey)
  const usingKey2 = !!process.env.ANTHROPIC_API_KEY_2
  
  if (!currentKey) {
    const error = new Error(
      'ANTHROPIC_API_KEY is not set or invalid in environment variables. ' +
      'Please check your .env file and ensure the key is properly formatted (starts with sk-ant-).'
    )
    logger.error(LogCategory.LLM, 'anthropic_auth', 'API key validation failed', {
      error,
      data: {
        hasKey2: !!process.env.ANTHROPIC_API_KEY_2,
        hasKey1: !!process.env.ANTHROPIC_API_KEY,
        hasRawKey: !!currentRawKey,
        rawKeyLength: currentRawKey?.length || 0,
        rawKeyPrefix: currentRawKey ? currentRawKey.substring(0, 10) + '...' : null,
      },
    })
    throw error
  }
  
  // Create client with current key
  const anthropic = getAnthropicClient()
  if (!anthropic) {
    const error = new Error('Failed to create Anthropic client. API key may be invalid.')
    logger.error(LogCategory.LLM, 'anthropic_auth', 'Client creation failed', {
      error,
      data: {
        hasKey: !!currentKey,
        keyLength: currentKey.length,
        keyPrefix: currentKey.substring(0, 7) + '...',
      },
    })
    throw error
  }

  const systemMessage = prompt
  const userMessage = researchData
    ? `Research Context:\n${researchData}\n\nGenerate the challenge based on this information.`
    : 'Generate the challenge.'

  logger.debug(LogCategory.LLM, 'anthropic_request', 'Preparing Anthropic API request', {
    data: {
      model,
      maxTokens,
      systemMessageLength: systemMessage.length,
      userMessageLength: userMessage.length,
      hasResearchData: !!researchData,
    },
  })

  let lastError: Error | null = null

  // Retry with exponential backoff
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      // Log detailed key information (first 20 chars for debugging, last 10 for verification)
      const keyStart = currentKey.substring(0, 20)
      const keyEnd = currentKey.substring(currentKey.length - 10)
      const keyHasSpaces = currentKey.includes(' ')
      const keyHasQuotes = currentKey.includes('"') || currentKey.includes("'")
      
      logger.debug(LogCategory.LLM, 'anthropic_request', `Attempting Anthropic API call (attempt ${attempt + 1}/${MAX_RETRIES})`, {
        data: {
          attempt: attempt + 1,
          maxRetries: MAX_RETRIES,
          usingKey2, // Which variable is being used
          apiKeyLength: currentKey.length,
          apiKeyStart: keyStart + '...',
          apiKeyEnd: '...' + keyEnd,
          keyHasSpaces,
          keyHasQuotes,
          keyStartsWithSkAnt: currentKey.startsWith('sk-ant-'),
          hasClient: !!anthropic,
        },
      })

      if (!anthropic) {
        throw new Error('Anthropic client not initialized. API key may be invalid.')
      }

      // Log the exact key being sent (for debugging - remove in production)
      logger.debug(LogCategory.LLM, 'anthropic_request', 'Sending request to Anthropic API', {
        data: {
          model,
          keyLength: currentKey.length,
          keyFirstChars: currentKey.substring(0, 15),
          keyLastChars: currentKey.substring(currentKey.length - 10),
        },
      })

      const response = await anthropic.messages.create({
        model,
        max_tokens: maxTokens,
        // Prompt caching: system prompt is cached for 5min — 40-60% faster on repeat calls.
        // cast needed because cache_control was added in SDK >0.24.3
        system: [
          {
            type: 'text',
            text: systemMessage,
            cache_control: { type: 'ephemeral' },
          } as unknown as Anthropic.TextBlockParam,
        ],
        messages: [
          {
            role: 'user',
            content: userMessage,
          },
        ],
      })

      logger.debug(LogCategory.LLM, 'anthropic_response', 'Anthropic API response received', {
        data: {
          hasContent: !!response.content,
          contentBlocks: response.content.length,
          usage: response.usage ? {
            inputTokens: response.usage.input_tokens,
            outputTokens: response.usage.output_tokens,
          } : null,
        },
      })

      // Detect truncation — stop_reason "max_tokens" means the response was cut off
      if (response.stop_reason === 'max_tokens') {
        logger.warn(LogCategory.LLM, 'anthropic_truncation', 'Response truncated by max_tokens', {
          data: {
            model,
            maxTokens,
            outputTokens: response.usage?.output_tokens,
            stopReason: response.stop_reason,
          },
        })
      }

      // Extract text content from response
      const content = response.content.find(
        (block): block is Anthropic.TextBlock => block.type === 'text'
      )

      if (!content || !content.text) {
        throw new Error('Empty response from Anthropic')
      }

      return content.text
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      // Log detailed error information
      logger.error(LogCategory.LLM, 'anthropic_error', `Anthropic API error (attempt ${attempt + 1}/${MAX_RETRIES})`, {
        error: lastError,
        data: {
          attempt: attempt + 1,
          maxRetries: MAX_RETRIES,
          errorType: error instanceof Anthropic.APIError ? 'APIError' : error instanceof Error ? error.constructor.name : 'Unknown',
          statusCode: error instanceof Anthropic.APIError ? error.status : undefined,
          errorMessage: lastError.message,
          hasApiKey: !!currentKey,
          apiKeyPrefix: currentKey ? currentKey.substring(0, 7) + '...' : 'N/A',
        },
      })
      
      // Don't retry on certain errors
      if (error instanceof Anthropic.APIError) {
        if (error.status === 401 || error.status === 403) {
          const detailedError = new Error(
            `Anthropic API authentication failed (${error.status}). ` +
            `Check your API key. ` +
            `API key present: ${!!currentKey}, ` +
            `Key prefix: ${currentKey ? currentKey.substring(0, 7) + '...' : 'N/A'}, ` +
            `Error: ${error.message}`
          )
          logger.error(LogCategory.LLM, 'anthropic_auth', 'Anthropic authentication failed', {
            error: detailedError,
            data: {
              statusCode: error.status,
              errorMessage: error.message,
              hasApiKey: !!currentKey,
              apiKeyLength: currentKey?.length || 0,
              apiKeyPrefix: currentKey ? currentKey.substring(0, 7) + '...' : 'N/A',
            },
          })
          throw detailedError
        }
        if (error.status === 429) {
          // Check if it's quota exceeded vs rate limit
          const errorMessage = error.message?.toLowerCase() || ''
          const isQuotaExceeded = errorMessage.includes('quota') || 
                                 errorMessage.includes('billing') ||
                                 errorMessage.includes('spend limit') ||
                                 errorMessage.includes('insufficient credits')
          
          if (isQuotaExceeded) {
            // Quota exceeded - don't retry, throw immediately
            throw new Error(
              `Anthropic API quota exceeded: ${error.message}\n\n` +
              'To resolve:\n' +
              '1. Check your billing: https://console.anthropic.com/settings/billing\n' +
              '2. Add credits or increase your spend limit\n' +
              '3. Try again after updating your billing'
            )
          }
          
          // Rate limit (temporal) - retry with exponential backoff
          const retryAfter = (error as { headers?: Record<string, string> }).headers?.['retry-after']
          const waitTime = retryAfter 
            ? parseInt(retryAfter) * 1000 
            : Math.pow(2, attempt) * 1000
          
          if (attempt < MAX_RETRIES - 1) {
            await new Promise(resolve => setTimeout(resolve, waitTime))
            continue
          }
        }
        if (error.status === 400) {
          // Bad request - don't retry
          throw new Error(`Anthropic API error: ${error.message}`)
        }
      }

      // Exponential backoff for other errors
      if (attempt < MAX_RETRIES - 1) {
        const waitTime = Math.pow(2, attempt) * 1000
        await new Promise(resolve => setTimeout(resolve, waitTime))
      }
    }
  }

  throw new Error(`Anthropic API failed after ${MAX_RETRIES} attempts: ${lastError?.message || 'Unknown error'}`)
}

/**
 * Check if Anthropic is configured
 */
export function isAnthropicConfigured(): boolean {
  // Check current API key from environment (priority: ANTHROPIC_API_KEY_2 > ANTHROPIC_API_KEY)
  const currentRawKey = getApiKeyFromEnv()
  const currentKey = cleanApiKey(currentRawKey)
  const isValid = !!currentKey && currentKey.startsWith('sk-ant-')
  const usingKey2 = !!process.env.ANTHROPIC_API_KEY_2
  
  logger.debug(LogCategory.LLM, 'anthropic_check', 'Checking Anthropic configuration', {
    data: {
      hasKey2: !!process.env.ANTHROPIC_API_KEY_2,
      hasKey1: !!process.env.ANTHROPIC_API_KEY,
      usingKey2, // Which variable is being used
      hasRawKey: !!currentRawKey,
      hasCleanedKey: !!currentKey,
      isValid,
      keyLength: currentKey?.length || 0,
      keyPrefix: currentKey ? currentKey.substring(0, 7) + '...' : null,
    },
  })
  
  return isValid
}
