/**
 * OpenAI Client
 * 
 * Client for OpenAI API to generate cybersecurity challenges using GPT-4.
 */

import OpenAI from 'openai'

export const GPT_41_MODEL = 'gpt-4.1'
const DEFAULT_TIMEOUT = 90000 // 90 seconds — GPT-4.1 on large outputs can take time
const MAX_RETRIES = 3

// Lazy singleton — created on first call to avoid module-level throw when OPENAI_API_KEY is not set
let _openai: OpenAI | null = null

function getOpenAIClient(): OpenAI {
  if (_openai) return _openai
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not set in environment variables.')
  }
  _openai = new OpenAI({ apiKey, timeout: DEFAULT_TIMEOUT })
  return _openai
}

/**
 * Generate challenge using OpenAI
 * 
 * @param prompt - Full prompt with system message, context, and instructions
 * @param researchData - Optional research data for RAG
 * @returns Generated challenge as JSON string
 */
export async function generateChallengeWithOpenAI(
  prompt: string,
  researchData?: string,
  maxTokens: number = 4000,
  model: string = GPT_41_MODEL
): Promise<string> {
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: prompt,
    },
  ]

  // Add research context if available
  if (researchData) {
    messages.push({
      role: 'user',
      content: `Research Context:\n${researchData}\n\nGenerate the challenge based on this information.`,
    })
  }

  let lastError: Error | null = null

  // Retry with exponential backoff
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await getOpenAIClient().chat.completions.create({
        model,
        messages,
        response_format: { type: 'json_object' }, // Force JSON output
        temperature: 0.7, // Balance creativity and accuracy
        max_tokens: maxTokens,
      })

      const content = response.choices[0]?.message?.content
      if (!content) {
        throw new Error('Empty response from OpenAI')
      }

      return content
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      // Don't retry on certain errors
      if (error instanceof OpenAI.APIError) {
        if (error.status === 401 || error.status === 403) {
          throw new Error('OpenAI API authentication failed. Check your API key.')
        }
        if (error.status === 429) {
          // Check if it's quota exceeded vs rate limit
          const errorMessage = error.message?.toLowerCase() || ''
          const isQuotaExceeded = errorMessage.includes('quota') || 
                                 errorMessage.includes('billing') ||
                                 errorMessage.includes('exceeded your current quota')
          
          if (isQuotaExceeded) {
            // Quota exceeded - don't retry, throw immediately
            throw new Error(
              `OpenAI API quota exceeded: ${error.message}\n\n` +
              'To resolve:\n' +
              '1. Check your billing: https://platform.openai.com/account/billing\n' +
              '2. Add credits or upgrade your plan\n' +
              '3. Try again after updating your billing'
            )
          }
          
          // Rate limit (temporal) - retry with exponential backoff
          const retryAfter = (error as unknown as { response?: { headers?: Record<string, string> } }).response?.headers?.['retry-after']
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
          throw new Error(`OpenAI API error: ${error.message}`)
        }
      }

      // Exponential backoff for other errors
      if (attempt < MAX_RETRIES - 1) {
        const waitTime = Math.pow(2, attempt) * 1000
        await new Promise(resolve => setTimeout(resolve, waitTime))
      }
    }
  }

  throw new Error(`OpenAI API failed after ${MAX_RETRIES} attempts: ${lastError?.message || 'Unknown error'}`)
}

/**
 * Check if OpenAI is configured
 */
export function isOpenAIConfigured(): boolean {
  return !!process.env.OPENAI_API_KEY
}
