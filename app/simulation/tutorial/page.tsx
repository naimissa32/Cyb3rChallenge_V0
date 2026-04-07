"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSimulationStore } from "@/store/simulation-store"
import { TUTORIAL_SCENARIO } from "@/lib/simulation/tutorial-scenario"

/**
 * Tutorial entry point.
 * Loads the fixed tutorial scenario into the store and redirects to brief.
 */
export default function TutorialPage(): React.ReactElement {
  const router = useRouter()
  const setScenario = useSimulationStore((s) => s.setScenario)
  const resetSimulation = useSimulationStore((s) => s.resetSimulation)

  useEffect(() => {
    resetSimulation()
    setScenario(TUTORIAL_SCENARIO)
    router.replace(`/simulation/${TUTORIAL_SCENARIO.id}/brief`)
  }, [setScenario, resetSimulation, router])

  return (
    <div className="min-h-screen bg-[#060608] flex items-center justify-center">
      <span className="font-mono text-sm text-zinc-500 animate-pulse">
        Cargando tutorial...
      </span>
    </div>
  )
}
