"use client"

import { useEffect, useRef } from "react"
import { useSimulationStore } from "@/store/simulation-store"
import { isTutorialScenario } from "@/lib/simulation/tutorial-scenario"
import type { SaveSessionInput } from "@/lib/validations/simulation"

/**
 * Hook that auto-saves the simulation session when the debrief screen is reached.
 * Fires once per debrief — uses a ref to prevent duplicate saves.
 */
export function useSaveSession(): { saved: boolean; error: string | null } {
  const screen = useSimulationStore((s) => s.screen)
  const scenario = useSimulationStore((s) => s.scenario)
  const score = useSimulationStore((s) => s.score)
  const scoreLog = useSimulationStore((s) => s.scoreLog)
  const debriefData = useSimulationStore((s) => s.debriefData)
  const isGameOver = useSimulationStore((s) => s.isGameOver)
  const gameOverReason = useSimulationStore((s) => s.gameOverReason)
  const artifactsViewedIds = useSimulationStore((s) => s.artifactsViewedIds)
  const hintCount = useSimulationStore((s) => s.hintCount)

  const savedRef = useRef(false)
  const errorRef = useRef<string | null>(null)

  useEffect(() => {
    if (screen !== "debrief" || !debriefData || !scenario || savedRef.current) return
    // Don't persist tutorial sessions — they're for learning mechanics, not measurement
    if (isTutorialScenario(scenario.id)) return

    savedRef.current = true

    const totalPositive = scoreLog.filter((e) => e.delta > 0).reduce((sum, e) => sum + e.delta, 0)
    const maxScore = Math.max(totalPositive, score, 800)

    let outcome: "success" | "failed" | "timeout" = "success"
    if (isGameOver && gameOverReason && gameOverReason !== "success") {
      outcome = gameOverReason.toLowerCase().includes("tiempo") ? "timeout" : "failed"
    }

    const payload: SaveSessionInput = {
      scenarioSlug: scenario.id,
      score,
      maxScore,
      timeSec: debriefData.totalTimeSeconds,
      difficulty: scenario.difficulty,
      outcome,
      skillProfile: debriefData.skillProfile,
      actionLog: debriefData.actionLog,
      terminalCommandLog: debriefData.terminalCommandLog,
      actualSequence: debriefData.actualSequence,
      optimalSequence: debriefData.optimalSequence,
      // Scorer inputs — server recomputes the profile from these
      artifactsViewedIds,
      totalArtifactCount: scenario.artifacts?.length ?? 0,
      hintCount,
      // Include scenario data for auto-persist
      scenarioData: JSON.stringify(scenario),
      scenarioTitle: scenario.title,
      scenarioSubtitle: scenario.subtitle,
      scenarioNarrative: scenario.narrative,
      scenarioCategory: scenario.category,
    }

    fetch("/api/simulation/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => null)
          errorRef.current = data?.error?.message ?? `HTTP ${res.status}`
          console.error("[useSaveSession] Failed to save:", errorRef.current)
        }
      })
      .catch((err) => {
        // Silently fail — saving is best-effort, don't break the debrief UX
        errorRef.current = err instanceof Error ? err.message : "Network error"
        console.error("[useSaveSession] Network error:", errorRef.current)
      })
  }, [screen, debriefData, scenario, score, scoreLog, isGameOver, gameOverReason, artifactsViewedIds, hintCount])

  return { saved: savedRef.current, error: errorRef.current }
}
