/**
 * Environment Variable Validation for Supabase
 * 
 * Validates that required Supabase environment variables are configured.
 * Provides helpful error messages if they're missing.
 */

/**
 * Validates Supabase environment variables
 * 
 * @throws Error if required variables are missing
 */
export function validateSupabaseEnv(): void {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL is not set. Please configure it in your .env.local file. ' +
      'Get it from: Supabase Dashboard → Project Settings → API → Project URL'
    )
  }

  if (!publishableKey && !anonKey) {
    throw new Error(
      'Neither NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY nor NEXT_PUBLIC_SUPABASE_ANON_KEY is set. ' +
      'Please configure at least one in your .env.local file. ' +
      'Get it from: Supabase Dashboard → Project Settings → API'
    )
  }

  // Validate URL format
  if (!url.startsWith('https://')) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL must start with https://. ' +
      `Current value: ${url.substring(0, 20)}...`
    )
  }
}

/**
 * Gets the Supabase publishable key (prioritizes new key over legacy)
 * Returns null if no key is configured (allows app to work without auth)
 */
export function getSupabaseKey(): string | null {
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (publishableKey) {
    return publishableKey
  }

  if (anonKey) {
    return anonKey
  }

  // Return null instead of throwing - allows app to work without auth
  return null
}
