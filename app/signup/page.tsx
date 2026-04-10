/**
 * Signup Page
 * 
 * Allows users to create a new account with email and password.
 */

import { signup } from './actions'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { SignupForm } from '@/components/auth/signup-form'

export default async function SignupPage() {
  const supabase = await createClient()

  // If Supabase is configured and user is already logged in, redirect to home
  // IMPORTANT: redirect() throws NEXT_REDIRECT error which must propagate, not be caught
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      // This will throw NEXT_REDIRECT which Next.js handles automatically
      redirect('/')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Crear una cuenta</h1>
          <p className="mt-2 text-muted-foreground">
            Registrate para empezar a crear challenges de ciberseguridad
          </p>
        </div>
        <SignupForm signup={signup} />
      </div>
    </div>
  )
}
