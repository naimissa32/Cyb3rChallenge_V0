"use client"

import { useEffect, useRef } from "react"

import { cn } from "@/lib/utils"
import { useSpikeStore } from "@/lib/spike/spike-store"
import type { SpikeChatMessage, SpikeChatRole } from "@/types/spike"

const ROLE_STYLE: Record<SpikeChatRole, { label: string; badge: string; tint: string; border: string }> = {
  "security-lead": {
    label: "Security Lead",
    badge: "SL",
    tint: "text-green-300",
    border: "border-green-500/20",
  },
  "threat-intel": {
    label: "Threat Intel",
    badge: "TI",
    tint: "text-red-300",
    border: "border-red-500/20",
  },
  system: {
    label: "system",
    badge: "·",
    tint: "text-white/50",
    border: "border-white/5",
  },
}

export function IncidentLog(): React.ReactElement {
  const chat = useSpikeStore((s) => s.chat)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (ref.current) {
      ref.current.scrollTop = ref.current.scrollHeight
    }
  }, [chat.length])

  return (
    <div className="flex flex-col h-full bg-[#0a0a0c]">
      <div className="flex-shrink-0 px-3 py-2 border-b border-white/5">
        <span className="font-mono text-[10px] text-green-400 tracking-widest">⌬ INCIDENT LOG</span>
      </div>
      <div ref={ref} className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {chat.length === 0 && (
          <div className="font-mono text-[11px] text-white/30 italic">Sin mensajes todavía.</div>
        )}
        {chat.map((msg) => (
          <Message key={msg.id} msg={msg} />
        ))}
      </div>
    </div>
  )
}

function Message({ msg }: { msg: SpikeChatMessage }): React.ReactElement {
  const style = ROLE_STYLE[msg.role]
  const isPressure = msg.isPressure === true

  if (msg.role === "system") {
    return (
      <div className="font-mono text-[10px] text-white/45 italic">
        <span className="text-white/25 mr-2 tabular-nums">{formatTime(msg.timestamp)}</span>
        {msg.text}
      </div>
    )
  }

  // Mentor messages can include a CTA on a separate line — separate them visually.
  const lines = msg.text.split("\n")
  const ctaLine = lines.length > 1 && lines[lines.length - 1]?.trim().startsWith("▶") ? lines.pop() ?? null : null
  const bodyText = lines.join("\n")

  return (
    <div
      className={cn(
        "rounded-md border px-3 py-2",
        style.border,
        "bg-[#0e0e12]",
        isPressure && "ring-1 ring-red-500/40 bg-red-500/[0.04]",
      )}
    >
      <div className="flex items-center gap-2 mb-1">
        <span
          className={cn(
            "w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold border",
            style.border,
            style.tint,
          )}
        >
          {style.badge}
        </span>
        <span className={cn("font-mono text-[10px] font-semibold", style.tint)}>{style.label}</span>
        {isPressure && (
          <span className="font-mono text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded-sm bg-red-500/15 text-red-300 border border-red-500/30">
            ⚠ pressure
          </span>
        )}
        <span className="ml-auto font-mono text-[9px] text-white/30 tabular-nums">
          {formatTime(msg.timestamp)}
        </span>
      </div>
      <div className="font-mono text-[11.5px] text-white/85 leading-relaxed whitespace-pre-line">
        {bodyText}
      </div>
      {ctaLine && (
        <div
          className={cn(
            "mt-2 px-2 py-1.5 rounded-sm border font-mono text-[11px] leading-snug",
            isPressure
              ? "border-red-500/30 bg-red-500/[0.06] text-red-200"
              : "border-amber-500/25 bg-amber-500/[0.05] text-amber-200",
          )}
        >
          {ctaLine}
        </div>
      )}
    </div>
  )
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}
