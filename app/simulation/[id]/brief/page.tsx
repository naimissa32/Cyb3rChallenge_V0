"use client"

import type React from "react"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSimulationStore } from "@/store/simulation-store"
import { BriefScreen } from "@/components/simulation/brief-screen"

export default function BriefPage(): React.ReactElement | null {
  const scenario = useSimulationStore((s) => s.scenario)
  const router = useRouter()

  useEffect(() => {
    if (scenario === null) {
      router.replace("/simulation/create")
    }
  }, [scenario, router])

  if (scenario === null) return null

  return <BriefScreen />
}
