/**
 * Input Sanitizer
 * 
 * Utilities for sanitizing and validating user input to prevent:
 * - XSS attacks
 * - Prompt injection in LLM calls
 * - SQL injection (though Prisma handles this)
 */

import { logger, LogCategory } from '@/lib/utils/logger'

export interface SanitizationOptions {
  maxLength?: number
  allowHtml?: boolean
  allowedChars?: RegExp
  trimWhitespace?: boolean
}

const DEFAULT_OPTIONS: Required<SanitizationOptions> = {
  maxLength: 1000,
  allowHtml: false,
  allowedChars: /^[\w\s\-.,!?;:()\[\]{}'"@#$%^&*+=|\\/<>`~\-_]+$/,
  trimWhitespace: true,
}

/**
 * Sanitizes user input to prevent XSS and injection attacks
 * 
 * @param input - Raw user input
 * @param options - Sanitization options
 * @returns Sanitized input
 */
export function sanitizeInput(
  input: string,
  options: SanitizationOptions = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  let sanitized = input

  // Trim whitespace if enabled
  if (opts.trimWhitespace) {
    sanitized = sanitized.trim()
  }

  // Check length
  if (sanitized.length > opts.maxLength) {
    logger.warn(LogCategory.VALIDATION, 'input_too_long', 'Input exceeds maximum length', {
      data: { length: sanitized.length, maxLength: opts.maxLength },
    })
    sanitized = sanitized.substring(0, opts.maxLength)
  }

  // Remove HTML tags if not allowed
  if (!opts.allowHtml) {
    // Remove HTML tags (basic sanitization)
    sanitized = sanitized.replace(/<[^>]*>/g, '')
    // Escape HTML entities
    sanitized = sanitized
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;')
  }

  // Validate allowed characters
  if (opts.allowedChars && !opts.allowedChars.test(sanitized)) {
    logger.warn(LogCategory.VALIDATION, 'invalid_characters', 'Input contains invalid characters', {
      data: { input: sanitized.substring(0, 100) }, // Log first 100 chars only
    })
    // Remove invalid characters
    sanitized = sanitized.split('').filter((char) => opts.allowedChars!.test(char)).join('')
  }

  return sanitized
}

/**
 * Validates input length
 * 
 * @param input - Input to validate
 * @param maxLength - Maximum allowed length
 * @returns True if valid, false otherwise
 */
export function validateLength(input: string, maxLength: number): boolean {
  return input.length <= maxLength
}

/**
 * Sanitizes input specifically for LLM prompts to prevent prompt injection
 * 
 * @param input - User input to sanitize for LLM
 * @returns Sanitized input safe for LLM
 */
export function sanitizeForLLM(input: string): string {
  // Remove common prompt injection patterns
  let sanitized = input

  // Remove attempts to override system prompts
  sanitized = sanitized.replace(/ignore\s+(previous|above|all)\s+(instructions?|prompts?)/gi, '')
  sanitized = sanitized.replace(/forget\s+(previous|above|all)\s+(instructions?|prompts?)/gi, '')
  sanitized = sanitized.replace(/system\s*:\s*/gi, '')
  sanitized = sanitized.replace(/assistant\s*:\s*/gi, '')
  sanitized = sanitized.replace(/user\s*:\s*/gi, '')

  // Remove attempts to extract system prompts
  sanitized = sanitized.replace(/show\s+(me\s+)?(your|the)\s+(system\s+)?(prompt|instructions?)/gi, '')
  sanitized = sanitized.replace(/what\s+(are\s+)?(your|the)\s+(system\s+)?(prompt|instructions?)/gi, '')

  // Remove attempts to change role
  sanitized = sanitized.replace(/you\s+are\s+(now|a|an)\s+/gi, '')
  sanitized = sanitized.replace(/act\s+as\s+(if\s+)?(you\s+are\s+)?/gi, '')

  // Remove newlines that could break prompt structure
  sanitized = sanitized.replace(/\n{3,}/g, '\n\n') // Max 2 consecutive newlines

  // Apply standard sanitization
  sanitized = sanitizeInput(sanitized, {
    maxLength: 2000, // Slightly longer for LLM input
    allowHtml: false,
    trimWhitespace: true,
  })

  return sanitized
}

/**
 * Validates that input is not empty after sanitization
 * 
 * @param input - Input to validate
 * @returns True if input is valid (non-empty after sanitization)
 */
export function validateNonEmpty(input: string): boolean {
  const sanitized = sanitizeInput(input, { trimWhitespace: true })
  return sanitized.length > 0
}

/**
 * Validates input for challenge creation
 * 
 * @param input - Input to validate
 * @param fieldName - Name of the field (for error messages)
 * @returns Validation result
 */
export function validateChallengeInput(
  input: string,
  fieldName: string = 'input'
): { valid: boolean; error?: string; sanitized?: string } {
  // Check if empty
  if (!input || input.trim().length === 0) {
    return {
      valid: false,
      error: `${fieldName} cannot be empty`,
    }
  }

  // Check length
  if (input.length > 1000) {
    return {
      valid: false,
      error: `${fieldName} must be 1000 characters or less`,
    }
  }

  // Sanitize
  const sanitized = sanitizeInput(input, {
    maxLength: 1000,
    allowHtml: false,
    trimWhitespace: true,
  })

  // Check if sanitization removed everything
  if (sanitized.length === 0) {
    return {
      valid: false,
      error: `${fieldName} contains only invalid characters`,
    }
  }

  return {
    valid: true,
    sanitized,
  }
}

/**
 * Legacy function for backward compatibility
 * 
 * @deprecated Use validateChallengeInput instead
 */
export function validateMessage(message: string): string {
  const result = validateChallengeInput(message, 'message')
  if (!result.valid || !result.sanitized) {
    throw new Error(result.error || 'Invalid message')
  }
  return result.sanitized
}

/**
 * Legacy function for backward compatibility
 * 
 * @deprecated Use validateChallengeInput instead
 */
export function validateTopic(topic: string): string {
  const result = validateChallengeInput(topic, 'topic')
  if (!result.valid || !result.sanitized) {
    throw new Error(result.error || 'Invalid topic')
  }
  return result.sanitized
}
