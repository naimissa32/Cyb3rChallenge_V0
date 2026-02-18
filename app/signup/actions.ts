/**
 * Server Actions for Signup
 * 
 * Handles user registration with Supabase Auth.
 */

'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { signupSchema } from '@/lib/validations/auth'

export async function signup(formData: FormData) {
  const supabase = await createClient()
  if (!supabase) {
    redirect(`/signup?error=${encodeURIComponent('Authentication is not configured. Please set up Supabase.')}`)
  }

  // Validate input
  const email = formData.get('email')?.toString().trim()
  const password = formData.get('password')?.toString()
  const confirmPassword = formData.get('confirmPassword')?.toString()

  // Check for null/empty values before validation
  if (!email || !password || !confirmPassword) {
    redirect(`/signup?error=${encodeURIComponent('All fields are required')}`)
  }

  const rawData = {
    email,
    password,
    confirmPassword,
  }

  const validationResult = signupSchema.safeParse(rawData)
  if (!validationResult.success) {
    const firstError = validationResult.error.errors[0]
    redirect(`/signup?error=${encodeURIComponent(firstError.message)}`)
  }

  const data = {
    email: validationResult.data.email,
    password: validationResult.data.password,
  }

  const { error } = await supabase.auth.signUp(data)

  if (error) {
    redirect(`/signup?error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/', 'layout')
  // Redirect to login with success message
  redirect('/login?message=Check your email to confirm your account')
}
