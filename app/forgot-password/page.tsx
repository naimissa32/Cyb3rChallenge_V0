/**
 * Forgot Password Page
 * 
 * Allows users to request a password reset email.
 */

import { ForgotPasswordForm } from '@/components/auth/forgot-password-form'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>
}) {
  const supabase = await createClient()
  const params = await searchParams

  // If user is already logged in, redirect to home
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      redirect('/simulation/dashboard')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Recuperar contraseña</h1>
          <p className="mt-2 text-muted-foreground">
            Ingresá tu email y te enviamos un link para restablecer tu contraseña
          </p>
        </div>
        <ForgotPasswordForm />
      </div>
    </div>
  )
}
