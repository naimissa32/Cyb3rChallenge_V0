"use client"

import { useEffect } from "react"
import { useSimulationStore } from "@/store/simulation-store"
import { BriefScreen } from "@/components/simulation/brief-screen"
import { SimulationShell } from "@/components/simulation/simulation-shell"
import { DebriefScreen } from "@/components/simulation/debrief-screen"
import type { Scenario } from "@/types/simulation"

interface SimulationControllerProps {
  scenario: Scenario
}

export function SimulationController({ scenario }: SimulationControllerProps) {
  const screen = useSimulationStore((s) => s.screen)
  const tick = useSimulationStore((s) => s.tick)

  useEffect(() => {
    // Ensure we always start at brief when the scenario changes
    useSimulationStore.getState().resetSimulation()
  }, [scenario.id])

  useEffect(() => {
    if (screen !== "playing") return

    const interval = setInterval(() => {
      tick()
    }, 1000)

    return () => clearInterval(interval)
  }, [screen, tick])

  if (screen === "brief") {
    return <BriefScreen scenario={scenario} />
  }

  if (screen === "playing") {
    return <SimulationShell />
  }

  return <DebriefScreen />
}
