import { notFound } from "next/navigation"
import { scenarioIAM } from "@/lib/simulation/scenario-iam"
import { SimulationController } from "@/components/simulation/simulation-controller"
import type { Scenario } from "@/types/simulation"

const SCENARIO_MAP: Record<string, Scenario> = {
  "iam-lateral-movement": scenarioIAM,
}

interface PlayPageProps {
  params: Promise<{ scenarioId: string }>
}

export default async function PlayPage({ params }: PlayPageProps) {
  const { scenarioId } = await params
  const scenario = SCENARIO_MAP[scenarioId]

  if (!scenario) {
    notFound()
  }

  return <SimulationController scenario={scenario} />
}
