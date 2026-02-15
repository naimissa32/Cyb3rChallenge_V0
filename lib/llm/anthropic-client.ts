/**
 * Anthropic Client
 * 
 * Client for Anthropic API to generate cybersecurity challenges using Claude.
 */

import Anthropic from '@anthropic-ai/sdk'

const DEFAULT_MODEL = 'claude-3-5-sonnet-20241022'
const DEFAULT_TIMEOUT = 30000 // 30 seconds
const MAX_RETRIES = 3

// Initialize Anthropic client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  timeout: DEFAULT_TIMEOUT,
})

/**
 * Generate challenge using Anthropic
 * 
 * @param prompt - Full prompt with system message, context, and instructions
 * @param researchData - Optional research data for RAG
 * @returns Generated challenge as JSON string
 */
export async function generateChallengeWithAnthropic(
  prompt: string,
  researchData?: string
): Promise<string> {
  const systemMessage = prompt
  const userMessage = researchData
    ? `Research Context:\n${researchData}\n\nGenerate the challenge based on this information.`
    : 'Generate the challenge.'

  let lastError: Error | null = null

  // Retry with exponential backoff
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await anthropic.messages.create({
        model: DEFAULT_MODEL,
        max_tokens: 4000,
        system: systemMessage,
        messages: [
          {
            role: 'user',
            content: userMessage,
          },
        ],
      })

      // Extract text content from response
      const content = response.content.find(
        (block): block is Anthropic.MessageParam.TextBlock => block.type === 'text'
      )

      if (!content || !content.text) {
        throw new Error('Empty response from Anthropic')
      }

      return content.text
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      // Don't retry on certain errors
      if (error instanceof Anthropic.APIError) {
        if (error.status === 401 || error.status === 403) {
          throw new Error('Anthropic API authentication failed. Check your API key.')
        }
        if (error.status === 429) {
          // Rate limit - wait longer
          const waitTime = Math.pow(2, attempt) * 1000
          await new Promise(resolve => setTimeout(resolve, waitTime))
          continue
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
  return !!process.env.ANTHROPIC_API_KEY
}
