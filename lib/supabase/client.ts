/**
 * Supabase Client for Browser (Client Components)
 * 
 * Use this client in Client Components that run in the browser.
 * This client uses cookies to maintain the user session.
 */

import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseKey } from './env-validation'

export function createClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url) {
        // Return null if Supabase is not configured (allows app to work without auth)
        return null
    }
    const key = getSupabaseKey()
    if (!key) {
        // Return null if no key is configured (allows app to work without auth)
        return null
    }
    return createBrowserClient(url, key)
}
