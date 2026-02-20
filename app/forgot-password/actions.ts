/**
 * Server Actions for Forgot Password
 * 
 * Handles password reset email requests.
 */

'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const forgotPasswordSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
})

export async function requestPasswordReset(formData: FormData) {
  const supabase = await createClient()
  if (!supabase) {
    redirect(`/forgot-password?error=${encodeURIComponent('Authentication is not configured. Please set up Supabase.')}`)
  }

  // Validate input
  const email = formData.get('email')?.toString().trim()

  if (!email) {
    redirect(`/forgot-password?error=${encodeURIComponent('Email is required')}`)
  }

  const validationResult = forgotPasswordSchema.safeParse({ email })
  if (!validationResult.success) {
    const firstError = validationResult.error.errors[0]
    redirect(`/forgot-password?error=${encodeURIComponent(firstError.message)}`)
  }

  // Get the base URL for the redirect link
  // Supabase will send the email with a link to /auth/confirm, which then redirects to /reset-password
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL 
    ? `https://${process.env.VERCEL_URL}` 
    : 'http://localhost:3000')
  
  // Supabase expects the redirect to point to /auth/confirm endpoint
  const redirectTo = `${baseUrl}/auth/confirm`

  // Send password reset email
  const { data, error } = await supabase.auth.resetPasswordForEmail(validationResult.data.email, {
    redirectTo,
  })

  // Always show success message (security best practice - don't reveal if email exists)
  // Even if there's an error, we show a generic success message
  if (error) {
    // Log the error for debugging but don't expose it to the user
    console.error('Password reset email error:', error.message)
    
    // Check if it's a rate limit error
    if (error.message?.includes('rate limit') || error.message?.includes('too many')) {
      redirect(`/forgot-password?error=${encodeURIComponent('Too many requests. Please wait a few minutes before trying again.')}`)
    } else {
      // Generic success message even on error (security best practice)
      redirect(`/forgot-password?message=${encodeURIComponent('If an account with that email exists, we\'ve sent you a password reset link.')}`)
    }
  } else {
    // Success - show message
    redirect(`/forgot-password?message=${encodeURIComponent('Password reset email sent! Please check your inbox.')}`)
  }
}
