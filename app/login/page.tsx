/**
 * Login Page
 * 
 * Allows users to sign in with email and password.
 */

import { login } from './actions'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/auth/login-form'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; error?: string; message?: string }>
}) {
  const supabase = await createClient()
  const params = await searchParams

  // If Supabase is configured and user is already logged in, redirect
  // IMPORTANT: redirect() throws NEXT_REDIRECT error which must propagate, not be caught
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      // Redirect to the original destination or home
      // This will throw NEXT_REDIRECT which Next.js handles automatically
      redirect(params.redirect || '/')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Bienvenido de nuevo</h1>
          <p className="mt-2 text-muted-foreground">
            Iniciá sesión para continuar
          </p>
        </div>
        <LoginForm login={login} />
      </div>
    </div>
  )
}
