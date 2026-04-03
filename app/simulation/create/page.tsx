import type { Metadata } from "next"
import { ScenarioCreator } from "@/components/simulation/scenario-creator"

export const metadata: Metadata = {
  title: "Create Simulation - Cyb3rChallenge",
  description: "Generate an AI-powered incident response simulation",
}

export default async function CreateSimulationPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string }>
}) {
  const { prompt } = await searchParams
  return (
    <div className="min-h-screen bg-background">
      <ScenarioCreator initialPrompt={prompt} />
    </div>
  )
}
