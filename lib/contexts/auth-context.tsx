/**
 * Authentication Context
 * 
 * Provides authentication state and user information throughout the app.
 * Caches user data to avoid repeated API calls.
 */

'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

interface AuthContextType {
  user: User | null
  loading: boolean
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = async () => {
    try {
      const supabase = createClient()
      if (!supabase) {
        setUser(null)
        setLoading(false)
        return
      }

      // Use getSession() first to read cookies, then getUser() for full user data
      // This ensures we get the session even if cookies were just set
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !session) {
        // If no session, try getUser() as fallback
        const { data: { user: currentUser }, error } = await supabase.auth.getUser()

        if (error) {
          console.warn('Error getting user:', error)
          setUser(null)
        } else {
          setUser(currentUser)
        }
      } else {
        // We have a session, use the user from it
        setUser(session.user)
      }
    } catch (error) {
      console.error('Error refreshing user:', error)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    try {
      const supabase = createClient()
      if (supabase) {
        await supabase.auth.signOut()
      }
      setUser(null)
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  useEffect(() => {
    let mounted = true
    const maxRetries = 10 // Increased retries for server-side redirects

    // Initial load - use getSession() to read cookies immediately
    const initialLoad = async () => {
      const supabase = createClient()
      if (!supabase) {
        if (mounted) {
          setLoading(false)
        }
        return
      }

      // First, try to get session from cookies (faster)
      const { data: { session } } = await supabase.auth.getSession()
      if (mounted && session?.user) {
        setUser(session.user)
        setLoading(false)
        return true // Session found
      } else if (mounted) {
        // Fallback to getUser() if no session
        await refreshUser()
        return false // No session found
      }
      return false
    }

    // Listen for auth changes
    const supabase = createClient()
    if (!supabase) {
      setLoading(false)
      return
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return

      // Update user immediately when auth state changes
      setUser(session?.user ?? null)
      setLoading(false)

      // For SIGNED_IN event, also refresh to ensure we have latest user data
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        // Small delay to ensure cookies are set
        setTimeout(() => {
          if (mounted) {
            refreshUser()
          }
        }, 100)
      }
    })

    // Aggressive polling for session changes after page load
    // This is critical for detecting login that happened on the server
    const pollForSession = async (): Promise<boolean> => {
      if (!mounted) return false

      const supabase = createClient()
      if (!supabase) return false

      try {
        const { data: { session }, error } = await supabase.auth.getSession()

        if (mounted && session?.user) {
          // Session found - update user state immediately
          setUser(session.user)
          setLoading(false)
          return true // Session found, stop polling
        }
      } catch (error) {
        console.warn('Error polling for session:', error)
      }

      return false // No session found yet
    }

    // Start with initial load
    initialLoad().then((sessionFound) => {
      if (!mounted) return

      // If no session found initially, start aggressive polling
      if (!sessionFound) {
        // Start polling immediately and continue until session is found or max retries
        const startPolling = async () => {
          for (let i = 0; i < maxRetries && mounted; i++) {
            const found = await pollForSession()
            if (found) {
              break // Session found, stop polling
            }
            // Wait before next poll (shorter delay for first few attempts)
            await new Promise(resolve => setTimeout(resolve, i < 3 ? 100 : 200))
          }
        }
        startPolling()
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Additional refresh when page becomes visible (handles tab switches and redirects)
  useEffect(() => {
    let mounted = true

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && mounted) {
        refreshUser()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      mounted = false
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
