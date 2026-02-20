/**
 * Email Confirmation Route
 *
 * Handles email confirmation after user signs up and password recovery links.
 * Supports both token_hash+type (verifyOtp) and code (PKCE exchangeCodeForSession) flows.
 */

import { type EmailOtpType } from '@supabase/supabase-js'
import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { getSupabaseKey } from '@/lib/supabase/env-validation'

function createSupabaseResponse(request: NextRequest) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = getSupabaseKey()
    if (!url || !key) return { supabase: null, response: null }
    let response = NextResponse.next({ request })
    const supabase = createServerClient(url, key, {
        cookies: {
            getAll() {
                return request.cookies.getAll()
            },
            setAll(cookiesToSet) {
                cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
                response = NextResponse.next({ request })
                cookiesToSet.forEach(({ name, value, options }) =>
                    response!.cookies.set(name, value, options)
                )
            },
        },
    })
    return { supabase, response }
}

function redirectWithCookies(
    response: NextResponse,
    redirectTo: URL,
    target: NextResponse
) {
    response.cookies.getAll().forEach((cookie) => {
        target.cookies.set(cookie.name, cookie.value, {
            httpOnly: cookie.httpOnly,
            secure: cookie.secure,
            sameSite: cookie.sameSite as 'lax' | 'strict' | 'none' | undefined,
            path: cookie.path,
            maxAge: cookie.maxAge,
        })
    })
    return target
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const token_hash = searchParams.get('token_hash')
    const type = searchParams.get('type') as EmailOtpType | null
    const code = searchParams.get('code')

    // Create redirect link without the secret token
    const redirectTo = request.nextUrl.clone()

    // PKCE flow: Supabase sends ?code=... (e.g. recovery email link)
    if (code && !token_hash) {
        const env = createSupabaseResponse(request)
        if (!env.supabase || !env.response) {
            redirectTo.pathname = '/login'
            redirectTo.searchParams.set('error', 'Authentication is not configured')
            return NextResponse.redirect(redirectTo)
        }
        const { data, error } = await env.supabase.auth.exchangeCodeForSession(code)
        if (error) {
            redirectTo.pathname = '/login'
            redirectTo.searchParams.delete('code')
            redirectTo.searchParams.set('error', 'Invalid or expired link')
            return NextResponse.redirect(redirectTo)
        }
        if (!data.session) {
            redirectTo.pathname = '/login'
            redirectTo.searchParams.delete('code')
            redirectTo.searchParams.set('error', 'Invalid or expired link')
            return NextResponse.redirect(redirectTo)
        }
        redirectTo.pathname = '/reset-password'
        redirectTo.searchParams.delete('code')
        redirectTo.searchParams.delete('type')
        const redirectResponse = NextResponse.redirect(redirectTo)
        return redirectWithCookies(env.response, redirectTo, redirectResponse)
    }

    if (token_hash && type) {
        const env = createSupabaseResponse(request)
        if (!env.supabase || !env.response) {
            redirectTo.pathname = '/login'
            redirectTo.searchParams.set('error', 'Authentication is not configured')
            return NextResponse.redirect(redirectTo)
        }
        const { supabase, response } = env

        // Handle password recovery type
        if (type === 'recovery') {
            const { data, error: verifyError } = await supabase.auth.verifyOtp({
                type: 'recovery',
                token_hash: token_hash,
            })

            if (verifyError) {
                redirectTo.pathname = '/reset-password'
                redirectTo.searchParams.delete('token_hash')
                redirectTo.searchParams.delete('type')
                redirectTo.searchParams.set('error', 'Invalid or expired reset link. Please request a new one.')
                return NextResponse.redirect(redirectTo)
            }

            if (!data.session) {
                redirectTo.pathname = '/reset-password'
                redirectTo.searchParams.delete('token_hash')
                redirectTo.searchParams.delete('type')
                redirectTo.searchParams.set('error', 'Failed to establish session. Please request a new password reset.')
                return NextResponse.redirect(redirectTo)
            }

            redirectTo.pathname = '/reset-password'
            redirectTo.searchParams.delete('token_hash')
            redirectTo.searchParams.delete('type')
            const redirectResponse = NextResponse.redirect(redirectTo)
            return redirectWithCookies(response, redirectTo, redirectResponse)
        }

        // Handle other types (email confirmation, etc.)
        const { error } = await supabase.auth.verifyOtp({
            type,
            token_hash,
        })

        if (!error) {
            redirectTo.pathname = '/'
            redirectTo.searchParams.delete('token_hash')
            redirectTo.searchParams.delete('type')
            redirectTo.searchParams.delete('next')
            const redirectResponse = NextResponse.redirect(redirectTo)
            return redirectWithCookies(response, redirectTo, redirectResponse)
        }
    }

    // Return the user to an error page with some instructions
    redirectTo.pathname = '/login'
    redirectTo.searchParams.set('error', 'Invalid or expired link')
    return NextResponse.redirect(redirectTo)
}
