import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { prisma } from "@/lib/db/client"
import { ScenarioBuilderForm } from "@/components/admin/scenario-builder-form"

export const metadata = {
  title: "Challenge Builder · Admin",
}

async function requireAdmin(): Promise<void> {
  const supabase = await createClient()
  if (!supabase) redirect("/login")

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.id) redirect("/login")

  const sub = await prisma.userSubscription.findUnique({
    where: { userId: user.id },
    select: { isAdmin: true },
  })
  if (!sub?.isAdmin) redirect("/")
}

export default async function AdminNewScenarioPage() {
  await requireAdmin()
  return <ScenarioBuilderForm />
}
