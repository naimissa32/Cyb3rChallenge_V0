/**
 * Player Name Validator
 * 
 * Validates player names according to best practices:
 * - Length: 1-50 characters (per plan spec)
 * - Allowed characters: letters, numbers, spaces, hyphens
 * - Filters inappropriate words
 * - Case-insensitive uniqueness (handled in API)
 */

// Basic list of inappropriate words (can be expanded)
const INAPPROPRIATE_WORDS = [
  'admin',
  'administrator',
  'root',
  'system',
  'null',
  'undefined',
  'test',
  'guest',
  'anonymous',
  // Add more as needed
]

/**
 * Validates a player name
 * 
 * @param name - The name to validate
 * @returns Validation result with isValid flag and error message if invalid
 */
export function validatePlayerName(name: string): { isValid: boolean; error?: string } {
  // Trim whitespace
  const trimmedName = name.trim()

  // Check length
  if (trimmedName.length === 0) {
    return { isValid: false, error: 'Name cannot be empty' }
  }

  if (trimmedName.length > 50) {
    return { isValid: false, error: 'Name must be 50 characters or less' }
  }

  // Check allowed characters: letters, numbers, spaces, hyphens, underscores
  // Allow Unicode letters for international support
  const allowedPattern = /^[\p{L}\p{N}\s\-_]+$/u
  if (!allowedPattern.test(trimmedName)) {
    return {
      isValid: false,
      error: 'Name can only contain letters, numbers, spaces, hyphens, and underscores',
    }
  }

  // Check for inappropriate words (case-insensitive)
  const lowerName = trimmedName.toLowerCase()
  for (const word of INAPPROPRIATE_WORDS) {
    // Check if the word appears as a whole word (not part of another word)
    const wordRegex = new RegExp(`\\b${word}\\b`, 'i')
    if (wordRegex.test(lowerName)) {
      return {
        isValid: false,
        error: 'Name contains inappropriate content',
      }
    }
  }

  // Check for only whitespace
  if (trimmedName.replace(/\s/g, '').length === 0) {
    return { isValid: false, error: 'Name cannot be only whitespace' }
  }

  return { isValid: true }
}

/**
 * Sanitizes a player name by trimming and normalizing
 * 
 * @param name - The name to sanitize
 * @returns Sanitized name
 */
export function sanitizePlayerName(name: string): string {
  return name.trim().replace(/\s+/g, ' ') // Replace multiple spaces with single space
}
