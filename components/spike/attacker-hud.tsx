"use client"

import { cn } from "@/lib/utils"
import { useSpikeStore } from "@/lib/spike/spike-store"
import type { AttackerState } from "@/types/spike"

const STATE_LABEL: Record<AttackerState, string> = {
  recon: "RECON",
  decide: "DECIDE",
  execute: "EXECUTE",
  pivot: "PIVOT",
  escalate: "ESCALATE",
  abort: "RETREATING",
  aborted: "ABORTED",
  gameOver: "BREACH",
}

const STATE_COLOR: Record<AttackerState, string> = {
  recon: "text-white/60",
  decide: "text-amber-300",
  execute: "text-red-300",
  pivot: "text-amber-400",
  escalate: "text-red-400",
  abort: "text-green-300",
  aborted: "text-green-400",
  gameOver: "text-red-500",
}

export function AttackerHUD(): React.ReactElement {
  const resources = useSpikeStore((s) => s.attackerResources)
  const state = useSpikeStore((s) => s.attackerState)
  const elapsed = useSpikeStore((s) => s.elapsedSeconds)
  const score = useSpikeStore((s) => s.score)
  const flags = useSpikeStore((s) => s.flags)

  return (
    <div className="flex-shrink-0 border-b border-white/5 bg-[#080810] px-3 py-2">
      <div className="flex items-center gap-4 flex-wrap">
        <Block
          label="ADVERSARY"
          value={STATE_LABEL[state]}
          valueClass={cn("font-bold tracking-wider", STATE_COLOR[state])}
          pulse={state === "execute" || state === "escalate"}
        />
        <Bar label="STEALTH" value={resources.stealth} max={100} tone="cyan" />
        <Bar label="THREAT" value={resources.threatLevel} max={100} tone="red" />
        <Block
          label="INITIATIVE"
          value={`${resources.initiative}s`}
          valueClass={cn(
            "font-mono tabular-nums",
            resources.initiative <= 3 ? "text-red-400 animate-pulse" : "text-amber-300"
          )}
        />
        <div className="ml-auto flex items-center gap-3">
          <Block
            label="ELAPSED"
            value={formatTime(elapsed)}
            valueClass="text-white/70 font-mono tabular-nums"
          />
          <Block
            label="SCORE"
            value={`${score}`}
            valueClass="text-green-400 font-bold tabular-nums"
          />
        </div>
      </div>
      {flags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {flags.map((f) => (
            <span
              key={f}
              className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm bg-amber-500/10 text-amber-300 border border-amber-500/30"
            >
              ⚐ {f}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function Block({
  label,
  value,
  valueClass,
  pulse,
}: {
  label: string
  value: string
  valueClass: string
  pulse?: boolean
}): React.ReactElement {
  return (
    <div className={cn("flex items-center gap-2", pulse && "animate-pulse")}>
      <span className="font-mono text-[9px] text-white/30 tracking-widest">{label}</span>
      <span className={cn("font-mono text-[11px]", valueClass)}>{value}</span>
    </div>
  )
}

function Bar({
  label,
  value,
  max,
  tone,
}: {
  label: string
  value: number
  max: number
  tone: "cyan" | "red"
}): React.ReactElement {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  const fill = tone === "cyan" ? "bg-cyan-400/70" : "bg-red-400/70"
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-[9px] text-white/30 tracking-widest">{label}</span>
      <div className="w-20 h-1.5 bg-white/10 rounded-sm overflow-hidden">
        <div className={cn("h-full transition-all duration-500", fill)} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-[10px] text-white/60 tabular-nums w-7 text-right">{value}</span>
    </div>
  )
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}
