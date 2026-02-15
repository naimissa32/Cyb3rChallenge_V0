/**
 * Database Helper Functions
 * 
 * Utilities for working with Prisma JSON fields and data serialization.
 */

/**
 * Parse a JSON string field from Prisma to TypeScript type
 * 
 * @param jsonString - JSON string from Prisma (can be null/undefined)
 * @param defaultValue - Default value if field is null/undefined
 * @returns Parsed JSON object or default value
 */
export function parseJsonField<T>(
  jsonString: string | null | undefined,
  defaultValue: T
): T {
  if (!jsonString) {
    return defaultValue
  }

  try {
    return JSON.parse(jsonString) as T
  } catch (error) {
    console.error('Error parsing JSON field:', error)
    return defaultValue
  }
}

/**
 * Stringify a TypeScript object to JSON string for Prisma
 * 
 * @param data - Data to stringify (can be null/undefined)
 * @returns JSON string or null
 */
export function stringifyJsonField<T>(
  data: T | null | undefined
): string | null {
  if (data === null || data === undefined) {
    return null
  }

  try {
    return JSON.stringify(data)
  } catch (error) {
    console.error('Error stringifying JSON field:', error)
    return null
  }
}

/**
 * Parse researchSources field (string[] from JSON string)
 */
export function parseResearchSources(
  jsonString: string | null | undefined
): string[] {
  return parseJsonField<string[]>(jsonString, [])
}

/**
 * Stringify researchSources field (string[] to JSON string)
 */
export function stringifyResearchSources(
  sources: string[] | null | undefined
): string | null {
  return stringifyJsonField(sources)
}

/**
 * Parse metadata field (Record<string, unknown> from JSON string)
 */
export function parseMetadata(
  jsonString: string | null | undefined
): Record<string, unknown> | null {
  return parseJsonField<Record<string, unknown>>(jsonString, null)
}

/**
 * Stringify metadata field (Record<string, unknown> to JSON string)
 */
export function stringifyMetadata(
  metadata: Record<string, unknown> | null | undefined
): string | null {
  return stringifyJsonField(metadata)
}

/**
 * Parse sources field in Question (string[] from JSON string)
 */
export function parseQuestionSources(
  jsonString: string | null | undefined
): string[] {
  return parseJsonField<string[]>(jsonString, [])
}

/**
 * Stringify sources field in Question (string[] to JSON string)
 */
export function stringifyQuestionSources(
  sources: string[] | null | undefined
): string | null {
  return stringifyJsonField(sources)
}
