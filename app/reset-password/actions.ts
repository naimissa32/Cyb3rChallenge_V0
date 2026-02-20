/**
 * Server Actions for Reset Password
 * 
 * Handles password reset with token.
 */

'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const resetPasswordSchema = z
  .object({
    password: z.string().min(1, 'Password is required').min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password').min(6, 'Password must be at least 6 characters'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

export async function resetPassword(formData: FormData) {
  const supabase = await createClient()
  if (!supabase) {
    redirect(`/reset-password?error=${encodeURIComponent('Authentication is not configured. Please set up Supabase.')}`)
  }

  // Validate input
  const password = formData.get('password')?.toString()
  const confirmPassword = formData.get('confirmPassword')?.toString()

  if (!password || !confirmPassword) {
    redirect(`/reset-password?error=${encodeURIComponent('All fields are required')}`)
  }

  const validationResult = resetPasswordSchema.safeParse({ password, confirmPassword })
  if (!validationResult.success) {
    const firstError = validationResult.error.errors[0]
    redirect(`/reset-password?error=${encodeURIComponent(firstError.message)}`)
  }

  // Check if user has a valid session (should be established by token verification)
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    redirect(`/reset-password?error=${encodeURIComponent('No valid session. Please use the link from your email or request a new password reset.')}`)
  }

  // Update password (requires active session)
  const { error } = await supabase.auth.updateUser({
    password: validationResult.data.password,
  })

  if (error) {
    redirect(`/reset-password?error=${encodeURIComponent(error.message)}`)
  }

  // Success - redirect to login
  redirect('/login?message=Password reset successfully! You can now sign in with your new password.')
}
