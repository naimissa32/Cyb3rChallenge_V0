"use client"

import { useMemo, useState, useEffect, useRef } from "react"
import { useSimulationStore } from "@/store/simulation-store"
import type { ThreatFeedEntry } from "@/types/simulation"

export function ThreatFeed(): React.ReactElement | null {
  const scenario       = useSimulationStore((s) => s.scenario)
  const elapsedSeconds = useSimulationStore((s) => s.elapsedSeconds)
  const screen         = useSimulationStore((s) => s.screen)

  // All entries that have triggered so far, sorted newest-first
  const triggered = useMemo<ThreatFeedEntry[]>(() => {
    if (!scenario?.threatFeed) return []
    return [...scenario.threatFeed]
      .filter((e) => e.triggerAfterSeconds <= elapsedSeconds)
      .sort((a, b) => b.triggerAfterSeconds - a.triggerAfterSeconds)
  }, [scenario?.threatFeed, elapsedSeconds])

  // Track which entry is currently displayed so we can animate on change
  const [displayedText, setDisplayedText] = useState<string>("")
  const [animKey, setAnimKey]             = useState(0)
  const prevTriggerRef                    = useRef<number | null>(null)

  useEffect(() => {
    if (triggered.length === 0) return
    const latest = triggered[0]!
    if (latest.triggerAfterSeconds !== prevTriggerRef.current) {
      prevTriggerRef.current = latest.triggerAfterSeconds
      setDisplayedText(latest.text)
      setAnimKey((k) => k + 1)
    }
  }, [triggered])

  if (screen !== "playing" || triggered.length === 0) return null

  return (
    <>
      <div className="h-7 flex-shrink-0 flex items-center gap-3 px-4 bg-red-950/20 border-b border-red-500/15 overflow-hidden">
        {/* Label */}
        <span className="flex items-center gap-1.5 flex-shrink-0">
          <span className="relative flex h-1.5 w-1.5 flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500" />
          </span>
          <span className="font-mono text-[9px] text-red-400/80 tracking-[2px] uppercase select-none">
            Threat Feed
          </span>
        </span>

        {/* Separator */}
        <span className="h-3 w-px bg-red-500/20 flex-shrink-0" />

        {/* Message — re-animates each time a new entry triggers */}
        <span
          key={animKey}
          className="font-mono text-[10px] text-red-300/65 truncate threat-feed-in"
        >
          {displayedText}
        </span>

        {/* Entry count badge */}
        {triggered.length > 1 && (
          <span className="ml-auto flex-shrink-0 font-mono text-[9px] text-red-400/40">
            +{triggered.length - 1}
          </span>
        )}
      </div>

      <style>{`
        @keyframes threatFeedIn {
          0%   { opacity: 0; transform: translateX(-6px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        .threat-feed-in { animation: threatFeedIn 400ms ease-out both; }
      `}</style>
    </>
  )
}
