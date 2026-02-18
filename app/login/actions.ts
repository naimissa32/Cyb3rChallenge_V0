/**
 * Server Actions for Login
 * 
 * Handles user authentication with Supabase Auth.
 */

'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { loginSchema } from '@/lib/validations/auth'

export async function login(formData: FormData) {
  const supabase = await createClient()
  if (!supabase) {
    redirect(`/login?error=${encodeURIComponent('Authentication is not configured. Please set up Supabase.')}`)
  }

  // Validate input
  const email = formData.get('email')?.toString().trim()
  const password = formData.get('password')?.toString()

  // Check for null/empty values before validation
  if (!email || !password) {
    redirect(`/login?error=${encodeURIComponent('Email and password are required')}`)
  }

  const rawData = {
    email,
    password,
  }

  const validationResult = loginSchema.safeParse(rawData)
  if (!validationResult.success) {
    const firstError = validationResult.error.errors[0]
    redirect(`/login?error=${encodeURIComponent(firstError.message)}`)
  }

  const data = validationResult.data

  const { error } = await supabase.auth.signInWithPassword(data)

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/', 'layout')

  // Redirect to home after successful login
  // The client component (LoginForm) will handle window.location.href for full page reload
  // to ensure cookies are immediately available when AuthContext initializes
  redirect('/')
}
