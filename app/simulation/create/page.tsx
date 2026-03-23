import type { Metadata } from "next"
import { ScenarioCreator } from "@/components/simulation/scenario-creator"

export const metadata: Metadata = {
  title: "Create Simulation - Cyb3rChallenge",
  description: "Generate an AI-powered incident response simulation",
}

export default function CreateSimulationPage() {
  return (
    <div className="min-h-screen bg-background">
      <ScenarioCreator />
    </div>
  )
}
