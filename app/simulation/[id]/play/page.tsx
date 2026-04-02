"use client"

import type React from "react"
import { useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { useSimulationStore } from "@/store/simulation-store"
import { SimulationShell } from "@/components/simulation/simulation-shell"

export default function PlayPage(): React.ReactElement | null {
  const scenario = useSimulationStore((s) => s.scenario)
  const screen = useSimulationStore((s) => s.screen)
  const tick = useSimulationStore((s) => s.tick)
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  // If no scenario in store (e.g. after page refresh), send back to create
  useEffect(() => {
    if (scenario === null) {
      router.replace("/simulation/create")
    }
  }, [scenario, router])

  // Timer: tick every second while playing
  useEffect(() => {
    if (screen !== "playing") return
    const interval = setInterval(() => {
      tick()
    }, 1000)
    return () => clearInterval(interval)
  }, [screen, tick])

  // Navigate to debrief when game ends
  useEffect(() => {
    if (screen === "debrief") {
      router.push(`/simulation/${id}/debrief`)
    }
  }, [screen, router, id])

  if (scenario === null) return null

  return <SimulationShell />
}
