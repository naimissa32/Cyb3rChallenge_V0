"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useSimulationStore } from "@/store/simulation-store"
import { SocShell } from "@/components/simulation/soc-shell"

export default function PlayPage(): React.ReactElement | null {
  const scenario = useSimulationStore((s) => s.scenario)
  const screen = useSimulationStore((s) => s.screen)
  const tick = useSimulationStore((s) => s.tick)
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  // Wait for Zustand persist to hydrate from localStorage before redirecting.
  // Without this guard, scenario === null on first render (pre-hydration)
  // would immediately redirect even when localStorage has a valid scenario.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => { setHydrated(true) }, [])

  // If no scenario in store (e.g. after page refresh), send back to create
  useEffect(() => {
    if (!hydrated) return
    if (scenario === null) {
      router.replace("/simulation/create")
    }
  }, [scenario, router, hydrated])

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

  return <SocShell />
}
