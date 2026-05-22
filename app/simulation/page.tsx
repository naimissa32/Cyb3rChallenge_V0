"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSimulationStore } from "@/store/simulation-store"
import type { Scenario } from "@/types/simulation"

// Minimal entry page: fetch news → 1-click generate → SOC room
// V1 playtest flow — no auth gate, no subscription check on this layer
export default function SimulationEntryPage() {
  const router = useRouter()
  const startScenario = useSimulationStore((s) => s.startScenario)

  const [topic, setTopic] = useState("")
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium")
  const [loading, setLoading] = useState(false)
  const [loadingNews, setLoadingNews] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch latest threat intelligence news as default topic
  useEffect(() => {
    async function fetchDefaultTopic() {
      try {
        const res = await fetch("/api/news?category=All")
        if (!res.ok) return
        const json = await res.json()
        const items = json?.data?.items ?? []
        if (items.length > 0) {
          // Use the first news headline as the default topic
          const headline = items[0].title ?? items[0].summary ?? ""
          setTopic(headline.slice(0, 300))
        }
      } catch {
        // Silently fall back to empty topic
      } finally {
        setLoadingNews(false)
      }
    }
    fetchDefaultTopic()
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!topic.trim() || loading) return
    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/simulation/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim(), difficulty }),
      })

      const json = await res.json()

      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Generation failed. Try a different topic.")
        return
      }

      const scenario = json.data.scenario as Scenario

      // Load into the simulation store
      startScenario(scenario)

      // Navigate to play (session ID = scenario.id for URL bookmarking)
      router.push(`/simulation/${scenario.id}/play`)
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }, [topic, difficulty, loading, startScenario, router])

  return (
    <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center p-4">
      <div className="w-full max-w-xl">

        {/* Header */}
        <div className="mb-8">
          <p className="font-mono text-green-500/50 text-xs uppercase tracking-widest mb-2">
            INCOMING THREAT INTELLIGENCE
          </p>
          <h1 className="font-mono text-green-400 text-2xl font-bold leading-tight">
            Cyb3rChallenge
          </h1>
          <p className="font-mono text-green-500/50 text-sm mt-1">
            Analyze the threat. Lead the response.
          </p>
        </div>

        {/* Topic input */}
        <div className="mb-4">
          <label className="font-mono text-green-500/50 text-xs uppercase tracking-wider block mb-2">
            Threat Topic
          </label>
          <textarea
            value={loadingNews ? "Fetching latest threat intelligence..." : topic}
            onChange={(e) => setTopic(e.target.value)}
            disabled={loadingNews || loading}
            rows={3}
            placeholder="e.g. Ransomware campaign targeting healthcare via exposed RDP — CVE-2024-..."
            className="w-full bg-black border border-green-500/20 focus:border-green-500/50 rounded px-3 py-2 font-mono text-xs text-green-400 placeholder-green-500/20 outline-none resize-none transition-colors disabled:opacity-40"
          />
        </div>

        {/* Difficulty */}
        <div className="mb-6">
          <label className="font-mono text-green-500/50 text-xs uppercase tracking-wider block mb-2">
            Difficulty
          </label>
          <div className="flex gap-2">
            {(["easy", "medium", "hard"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                disabled={loading}
                className={`flex-1 font-mono text-xs py-1.5 rounded border transition-all duration-200 ${
                  difficulty === d
                    ? "border-green-500/60 bg-green-500/10 text-green-400"
                    : "border-green-500/10 text-green-500/30 hover:border-green-500/30 hover:text-green-500/60"
                }`}
              >
                {d.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <p className="font-mono text-red-400 text-xs mb-4 border border-red-500/20 bg-red-900/10 rounded px-3 py-2">
            {error}
          </p>
        )}

        {/* Generate button */}
        <button
          onClick={handleGenerate}
          disabled={loading || loadingNews || !topic.trim()}
          className="w-full font-mono text-sm py-3 rounded border transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed border-green-500/60 bg-green-500/10 text-green-400 hover:bg-green-500/20 hover:border-green-500 active:scale-[0.99]"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="animate-spin inline-block w-3 h-3 border border-green-500 border-t-transparent rounded-full" />
              Analyzing threat intelligence...
            </span>
          ) : (
            "GENERATE CHALLENGE"
          )}
        </button>

        <p className="font-mono text-green-500/20 text-xs text-center mt-4">
          Powered by AI · Based on real threat intel
        </p>
      </div>
    </div>
  )
}
