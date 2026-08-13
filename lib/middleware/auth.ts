/**
 * Authentication Middleware
 * 
 * Utilities for verifying user authentication in API routes.
 * Uses Supabase Auth to get the current user from the session.
 */

import { createClient } from '@/lib/supabase/server'
import { logger, LogCategory } from '@/lib/utils/logger'

export interface AuthResult {
  user: { id: string; email?: string } | null
  error: string | null
}

/**
 * Get the current authenticated user from the session
 * 
 * @returns User ID and email if authenticated, null otherwise
 */
export async function getCurrentUser(): Promise<AuthResult> {
  try {
    const supabase = await createClient()

    if (!supabase) {
      return { user: null, error: 'Supabase is not configured' }
    }

    // Use getUser() to validate the JWT signature
    // This ensures the session is valid and not expired
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error) {
      logger.warn(LogCategory.API, 'auth_error', 'Failed to get user from session', {
        error: new Error(error.message),
      })
      return { user: null, error: error.message }
    }

    if (!user) {
      return { user: null, error: 'Not authenticated' }
    }

    return {
      user: {
        id: user.id,
        email: user.email,
      },
      error: null,
    }
  } catch (error) {
    logger.error(LogCategory.API, 'auth_error', 'Unexpected error getting user', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return {
      user: null,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Require authentication for an API route
 * 
 * @returns User ID if authenticated, throws error otherwise
 * @throws Error if user is not authenticated
 */
export async function requireAuth(): Promise<{ id: string; email?: string }> {
  const { user, error } = await getCurrentUser()

  if (!user || error) {
    throw new Error(error || 'Authentication required')
  }

  return user
}
