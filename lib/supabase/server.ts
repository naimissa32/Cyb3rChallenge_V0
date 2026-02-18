/**
 * Supabase Client for Server (Server Components, Server Actions, Route Handlers)
 * 
 * Use this client in Server Components, Server Actions, and Route Handlers.
 * This client uses cookies to maintain the user session.
 */

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getSupabaseKey } from './env-validation'

export async function createClient() {
    const cookieStore = await cookies()
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    
    // If Supabase is not configured, return null instead of throwing
    // This allows the app to work without auth (for development/testing)
    if (!url) {
        return null
    }

    try {
        const key = getSupabaseKey()
        if (!key) {
            return null
        }
        
        return createServerClient(url, key,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll()
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, options)
                        )
                    } catch {
                        // The `setAll` method was called from a Server Component.
                        // This can be ignored if you have middleware refreshing
                        // user sessions.
                    }
                },
            },
        }
        )
    } catch (error) {
        // If there's an error creating the client, return null instead of throwing
        // This allows the app to work without auth (for development/testing)
        console.warn('Failed to create Supabase client:', error)
        return null
    }
}
