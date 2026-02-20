/**
 * Supabase Middleware for Next.js
 * 
 * Creates a Supabase client for use in Next.js middleware.
 * This is used to refresh expired Auth tokens and protect routes.
 */

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseKey } from './env-validation'

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({
        request,
    })

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url) {
        // If Supabase is not configured, allow the request to continue
        // This allows the app to work without auth (for development/testing)
        return supabaseResponse
    }

    let supabase
    try {
        const key = getSupabaseKey()
        if (!key) {
            // If no key is configured, allow request to continue
            return supabaseResponse
        }
        supabase = createServerClient(url, key,
            {
                cookies: {
                    getAll() {
                        return request.cookies.getAll()
                    },
                    setAll(cookiesToSet) {
                        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
                        supabaseResponse = NextResponse.next({
                            request,
                        })
                        cookiesToSet.forEach(({ name, value, options }) =>
                            supabaseResponse.cookies.set(name, value, options)
                        )
                    },
                },
            }
        )
    } catch (error) {
        // If there's an error creating the client (e.g., missing key), allow request to continue
        console.warn('Supabase client creation failed in middleware:', error)
        return supabaseResponse
    }

    // IMPORTANT: Use getClaims() to validate the JWT signature
    // This ensures the session is valid and not expired
    // Handle refresh token errors gracefully - these are common when tokens expire
    let user
    try {
        const { data, error } = await supabase.auth.getClaims()

        // If there's a refresh token error, silently clear the session
        if (error && (error.message?.includes('refresh_token') || error.message?.includes('Refresh Token'))) {
            // Clear invalid session cookies
            try {
                await supabase.auth.signOut({ scope: 'local' })
            } catch {
                // Ignore errors during cleanup
            }
            user = null
        } else {
            user = data?.claims
        }
    } catch (error) {
        // If getClaims fails, try to get user another way or continue without auth
        // This prevents the app from crashing on invalid tokens
        user = null
    }

    // Protect routes that require authentication
    // Allow access to login, signup, auth callback routes, and public pages
    // For API routes, we'll handle authentication in the route handlers themselves
    // This middleware only refreshes the session, it doesn't block API routes
    const publicPaths = [
        '/login',
        '/signup',
        '/auth',
        '/api/',
        '/_next/',
        '/',
    ]

    // Routes that require authentication
    const protectedPaths = [
        '/create-challenge',
        '/challenges',
        '/profile',
        '/my-challenges',
    ]

    const isPublicPath = publicPaths.some((path) =>
        request.nextUrl.pathname.startsWith(path)
    )

    const isProtectedPath = protectedPaths.some((path) =>
        request.nextUrl.pathname.startsWith(path)
    )

    // Redirect to login if accessing protected path without authentication
    if (!user && isProtectedPath) {
        const url = request.nextUrl.clone()
        url.pathname = '/login'
        url.searchParams.set('redirect', request.nextUrl.pathname)
        return NextResponse.redirect(url)
    }

    return supabaseResponse
}
