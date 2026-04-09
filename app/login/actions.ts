/**
 * Server Actions for Login
 * 
 * Handles user authentication with Supabase Auth.
 */

'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/db/client'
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

  // Check if user has completed onboarding
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const profile = await prisma.userProfile.findUnique({
      where: { userId: user.id },
      select: { completedOnboarding: true },
    })

    if (!profile || !profile.completedOnboarding) {
      redirect('/onboarding')
    }
  }

  redirect('/simulation/dashboard')
}
