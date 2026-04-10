"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useSimulationStore } from "@/store/simulation-store"
import { BriefScreen } from "@/components/simulation/brief-screen"
import type { Scenario } from "@/types/simulation"
import type { ApiResponse } from "@/types/api"

export default function BriefPage(): React.ReactElement | null {
  const scenario = useSimulationStore((s) => s.scenario)
  const setScenario = useSimulationStore((s) => s.setScenario)
  const router = useRouter()
  const params = useParams()
  const slug = params.id as string
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    // 1. Check Zustand store first
    if (scenario?.id === slug) return

    // 2. Check sessionStorage as faster fallback
    try {
      const cached = sessionStorage.getItem("cyb3r-last-scenario")
      if (cached) {
        const parsed = JSON.parse(cached) as Scenario
        if (parsed.id === slug) {
          setScenario(parsed)
          return
        }
      }
    } catch {
      // sessionStorage unavailable or parse error — continue to API fetch
    }

    // 3. Fetch from API
    async function fetchScenario(): Promise<void> {
      setLoading(true)
      try {
        const res = await fetch(`/api/catalog/${encodeURIComponent(slug)}`)
        if (!res.ok) {
          setError(true)
          return
        }
        const json = (await res.json()) as ApiResponse<{ scenario: Scenario }>
        if (json.success && json.data?.scenario) {
          // 4. Save to both store AND sessionStorage
          setScenario(json.data.scenario)
          try {
            sessionStorage.setItem(
              "cyb3r-last-scenario",
              JSON.stringify(json.data.scenario)
            )
          } catch {
            // sessionStorage quota exceeded or unavailable — ignore
          }
        } else {
          setError(true)
        }
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    void fetchScenario()
  }, [slug, scenario?.id, setScenario])

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060608]">
        <div className="text-center space-y-4">
          <p className="font-mono text-sm text-zinc-400">
            No se encontró el escenario.
          </p>
          <button
            onClick={() => router.push("/simulation/library")}
            className="font-mono text-xs text-green-500 hover:text-green-400 transition-colors"
          >
            Volver a la biblioteca
          </button>
        </div>
      </div>
    )
  }

  if (loading || !scenario) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060608]">
        <div className="flex items-center gap-3">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-green-500 border-t-transparent" />
          <span className="font-mono text-xs text-zinc-500">Cargando escenario...</span>
        </div>
      </div>
    )
  }

  return <BriefScreen />
}
