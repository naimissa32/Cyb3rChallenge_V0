"use client"

import { cn } from "@/lib/utils"
import { ALL_PHASE_SPECS } from "@/lib/spike/director-engine"
import { useSpikeStore } from "@/lib/spike/spike-store"

export function DirectorBar(): React.ReactElement {
  const phase = useSpikeStore((s) => s.phase)
  const suggestion = useSpikeStore((s) => s.suggestion)

  return (
    <div className="flex-shrink-0 border-b border-white/5 bg-gradient-to-b from-[#0e0e14] to-[#0a0a0c]">
      <div className="px-4 py-3 flex items-stretch gap-6">
        {/* Phase tracker */}
        <div className="flex-shrink-0 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            {ALL_PHASE_SPECS.map((p) => {
              const active = p.id === phase.id
              const past = p.index < phase.index
              return (
                <div
                  key={p.id}
                  className={cn(
                    "h-1 rounded-full transition-all duration-500",
                    active && "w-12 bg-green-400",
                    past && "w-6 bg-green-500/60",
                    !active && !past && "w-6 bg-white/10",
                  )}
                />
              )
            })}
          </div>
          <div className="font-mono text-[9px] text-white/35 tracking-widest">
            FASE {phase.index}/{ALL_PHASE_SPECS.length}
          </div>
        </div>

        {/* Phase label + objective */}
        <div className="flex-shrink-0 border-l border-white/10 pl-6 min-w-[260px]">
          <div className="font-mono text-[10px] text-green-400 tracking-[0.2em] mb-1">
            {phase.label}
          </div>
          <div className="font-mono text-[12px] text-white/85 leading-snug">
            {phase.objective}
          </div>
        </div>

        {/* Next-step tip */}
        <div className="flex-1 border-l border-white/10 pl-6 min-w-0">
          <div className="font-mono text-[10px] text-white/35 tracking-widest mb-1">
            PRÓXIMO PASO
          </div>
          <div className="font-mono text-[12.5px] text-amber-200/95 leading-snug truncate">
            {suggestion.cardId ? (
              <>
                <span className="text-amber-300">▶</span> {suggestion.reason}
              </>
            ) : (
              <span className="text-white/40 italic">Sin sugerencias — incidente cerrado.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
