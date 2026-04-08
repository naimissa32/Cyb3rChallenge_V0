"use client"

import type React from "react"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSimulationStore } from "@/store/simulation-store"
import { DebriefScreen } from "@/components/simulation/debrief-screen"

export default function DebriefPage(): React.ReactElement | null {
  const scenario = useSimulationStore((s) => s.scenario)
  const router = useRouter()

  useEffect(() => {
    if (scenario === null) {
      router.replace("/simulation/create")
    }
  }, [scenario, router])

  if (scenario === null) return null

  return <DebriefScreen />
}
