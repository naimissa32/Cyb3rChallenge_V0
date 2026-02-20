/**
 * Reset Password Page
 * 
 * Allows users to reset their password using a token from the email.
 */

import { ResetPasswordForm } from '@/components/auth/reset-password-form'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; token_hash?: string; type?: string }>
}) {
  const supabase = await createClient()
  const params = await searchParams

  // If user is already logged in, redirect to home
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      redirect('/')
    }
  }

  // Check if we have a token from the email link (direct access - should not happen normally)
  const tokenHash = params.token_hash
  const type = params.type

  // If we have a token in URL (direct access), verify it to establish a session
  if (tokenHash && type === 'recovery') {
    if (supabase) {
      const { data, error } = await supabase.auth.verifyOtp({
        type: 'recovery',
        token_hash: tokenHash,
      })

      if (error) {
        redirect(`/reset-password?error=${encodeURIComponent('Invalid or expired reset link. Please request a new one.')}`)
      }

      // Verify session was established
      if (!data.session) {
        redirect(`/reset-password?error=${encodeURIComponent('Failed to establish session. Please request a new password reset.')}`)
      }
      // Token verified successfully - session is now established
    }
  }

  // Check if user has a valid session (should be established by /auth/confirm or token verification above)
  if (supabase) {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      // No valid session - user needs to use the link from email
      redirect(`/login?error=${encodeURIComponent('No valid session. Please use the link from your email to reset your password.')}`)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Set new password</h1>
          <p className="mt-2 text-muted-foreground">
            Enter your new password below
          </p>
        </div>
        <ResetPasswordForm tokenHash={tokenHash} />
      </div>
    </div>
  )
}
