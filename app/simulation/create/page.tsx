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
  searchParams: Promise<{ prompt?: string }>
}) {
  const { prompt } = await searchParams

  // Check auth
  const supabase = await createClient()
  if (!supabase) {
    redirect("/login")
  }

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login")
  }

  // Check subscription tier — free users cannot generate custom scenarios
  const subscription = await prisma.userSubscription.findUnique({
    where: { userId: user.id },
    select: { tier: true, status: true },
  })

  const tier = (subscription?.status === "active" ? subscription.tier : null) ?? "free"

  if (tier === "free") {
    return <UpgradeGate />
  }

  return (
    <div className="min-h-screen bg-background">
      <ScenarioCreator initialPrompt={prompt} />
    </div>
  )
}
