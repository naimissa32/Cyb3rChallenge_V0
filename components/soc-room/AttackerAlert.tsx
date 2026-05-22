"use client"

import { useEffect, useRef, useState } from "react"
import { useSimulationStore } from "@/store/simulation-store"

const THREAT_ORDER = ["low", "medium", "high", "critical"] as const
type ThreatLevel = (typeof THREAT_ORDER)[number]

const ALERT_TEXT: Record<ThreatLevel, string> = {
  low:      "Threat level elevated — monitor the situation",
  medium:   "MEDIUM THREAT — Attacker advancing. Respond now.",
  high:     "HIGH THREAT — Active exploitation detected.",
  critical: "CRITICAL — Breach in progress. Contain immediately.",
}

// Full-room red alert overlay — triggered when threat level escalates
// (attacker events typically fire a 'threat' effect that raises the level)
export function AttackerAlert() {
  const [visible, setVisible] = useState(false)
  const threatLevel = useSimulationStore((s) => s.threatLevel)
  const prevThreatRef = useRef(threatLevel)

  useEffect(() => {
    const prev = prevThreatRef.current as ThreatLevel
    const curr = threatLevel as ThreatLevel
    const prevIdx = THREAT_ORDER.indexOf(prev)
    const currIdx = THREAT_ORDER.indexOf(curr)

    // Show alert only on escalation (threat went UP)
    if (currIdx > prevIdx) {
      setVisible(true)
      const timeout = setTimeout(() => setVisible(false), 4000)
      prevThreatRef.current = threatLevel
      return () => clearTimeout(timeout)
    }

    prevThreatRef.current = threatLevel
  }, [threatLevel])

  if (!visible) return null

  return (
    <div className="absolute inset-0 z-40 pointer-events-none" aria-live="assertive">
      {/* Red overlay */}
      <div className="absolute inset-0 bg-red-900/20 animate-pulse" />

      {/* Alert banner */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 w-full max-w-lg px-4">
        <div className="bg-red-900/90 border border-red-500 rounded px-4 py-3 font-mono text-xs">
          <div className="flex items-center gap-2 text-red-400 mb-1">
            <span className="animate-ping inline-block w-2 h-2 rounded-full bg-red-500" />
            <span className="font-semibold uppercase tracking-wider">THREAT ESCALATION</span>
          </div>
          <p className="text-red-300/80 leading-snug">
            {ALERT_TEXT[threatLevel as ThreatLevel] ?? "Threat activity detected."}
          </p>
        </div>
      </div>
    </div>
  )
}
