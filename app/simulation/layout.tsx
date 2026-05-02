/**
 * Simulation Layout (Server Component)
 *
 * Gate que corre antes de cualquier página bajo /simulation/*:
 * 1. No autenticado → /login
 * 2. Sin perfil o completedOnboarding=false → /onboarding
 * 3. OK → renderiza children
 *
 * Server-side: sin flash en cliente.
 */

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { prisma } from "@/lib/db/client"

export default async function SimulationLayout({
  children,
}: {
  children: React.ReactNode
}): Promise<React.ReactElement> {
  const supabase = await createClient()

  if (!supabase) {
    redirect("/login")
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId: user.id },
    select: { completedOnboarding: true },
  })

  if (!profile || !profile.completedOnboarding) {
    redirect("/onboarding")
  }

  return <>{children}</>
}
