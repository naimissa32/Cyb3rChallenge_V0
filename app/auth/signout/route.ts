/**
 * Sign Out Route
 * 
 * Handles user sign out from the server side.
 */

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
    const supabase = await createClient()

    if (supabase) {
        // Check if a user's logged in
        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (user) {
            await supabase.auth.signOut()
        }
    }

    revalidatePath('/', 'layout')
    return NextResponse.redirect(new URL('/login', req.url), {
        status: 302,
    })
}
