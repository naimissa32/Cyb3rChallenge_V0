import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { prisma } from "@/lib/db/client"
import { ScenarioCreator } from "@/components/simulation/scenario-creator"
import { UpgradeGate } from "@/components/simulation/upgrade-gate"

export const metadata: Metadata = {
  title: "Crear Simulación - Cyb3rChallenge",
  description: "Generá una simulación de incident response con IA",
}

export default async function CreateSimulationPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string; topic?: string }>
}) {
  const { prompt, topic } = await searchParams
  const initialTopic = prompt ?? topic

  // Check auth
  const supabase = await createClient()
  if (!supabase) {
    redirect("/login")
  }

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login")
  }

  // Check subscription tier — free users get 1 lifetime AI generation as a conversion hook
  const FREE_GENERATION_LIMIT = 1

  let subscription = await prisma.userSubscription.findUnique({
    where: { userId: user.id },
    select: { tier: true, status: true, freeGenerationsUsed: true },
  })

  // Auto-provision a free subscription row on first visit
  if (!subscription) {
    await prisma.userSubscription.create({
      data: { userId: user.id, tier: "free", status: "active" },
    })
    subscription = { tier: "free", status: "active", freeGenerationsUsed: 0 }
  }

  const tier = subscription.status === "active" ? subscription.tier : "free"
  const hasFreeGenerationsLeft = subscription.freeGenerationsUsed < FREE_GENERATION_LIMIT

  if (tier === "free" && !hasFreeGenerationsLeft) {
    // Fetch user profile to personalize upgrade suggestions
    const profile = await prisma.userProfile.findUnique({
      where: { userId: user.id },
      select: { stacks: { select: { stackId: true } } },
    })

    return (
      <UpgradeGate
        topic={initialTopic}
        stack={profile?.stacks?.[0]?.stackId}
      />
    )
  }

  // Fetch profile to pre-populate scenario context (no need to ask again)
  const userProfileData = await prisma.userProfile.findUnique({
    where: { userId: user.id },
    select: { roleId: true, defaultDifficulty: true, sector: true },
  })
  const userProfile = userProfileData
    ? { role: userProfileData.roleId, defaultDifficulty: userProfileData.defaultDifficulty, sector: userProfileData.sector }
    : null

  return (
    <div className="min-h-screen bg-background">
      <ScenarioCreator
        initialPrompt={initialTopic}
        userProfile={userProfile}
        fromOnboarding={!!topic}
      />
    </div>
  )
}
