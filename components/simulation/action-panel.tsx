"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import { simLog, SIM_DEBUG } from "@/store/simulation-store"
import { useUISounds } from "@/hooks/use-ui-sounds"
import type { ActionId, ActionState, GameAction } from "@/types/simulation"

// ─── State config ─────────────────────────────────────────────────────────────

interface StateConfig {
  icon: string
  containerClass: string
  iconClass: string
  labelClass: string
  clickable: boolean
}

const STATE_CONFIG: Record<ActionState, StateConfig> = {
  recommended: {
    icon: "★",
    containerClass:
      "bg-green-500/12 border-2 border-green-500/50 cursor-pointer hover:bg-green-500/18 hover:border-green-500/70 transition-all duration-200 shadow-[0_0_16px_rgba(34,197,94,0.15)]",
    iconClass: "text-green-400",
    labelClass: "text-zinc-100 font-semibold",
    clickable: true,
  },
  available: {
    icon: "▶",
    containerClass:
      "border-2 border-green-500/30 bg-green-500/[0.06] cursor-pointer hover:bg-green-500/12 hover:border-green-500/50 transition-all duration-200 shadow-[0_0_8px_rgba(34,197,94,0.08)]",
    iconClass: "text-green-400",
    labelClass: "text-zinc-100",
    clickable: true,
  },
  locked: {
    icon: "○",
    containerClass: "border border-white/[0.04] bg-transparent opacity-25 cursor-not-allowed select-none",
    iconClass: "text-zinc-700",
    labelClass: "text-zinc-600",
    clickable: false,
  },
  executed: {
    icon: "✓",
    containerClass: "border border-green-500/15 bg-green-500/[0.03] opacity-45 cursor-default",
    iconClass: "text-green-600/70",
    labelClass: "text-zinc-600 line-through decoration-zinc-600/50",
    clickable: false,
  },
}

// ─── Single action card ───────────────────────────────────────────────────────

interface ActionCardProps {
  action: GameAction
  onHint: (id: ActionId) => void
  onSoundClick: () => void
  onSoundLocked: () => void
}

function ActionCard({ action, onHint, onSoundClick, onSoundLocked, index }: ActionCardProps & { index: number }) {
  const config = STATE_CONFIG[action.state]

  function handleClick() {
    if (config.clickable) {
      onSoundClick()
      onHint(action.id)
    } else {
      onSoundLocked()
    }
  }

  return (
    <div
      role={config.clickable ? "button" : undefined}
      tabIndex={config.clickable ? 0 : undefined}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          handleClick()
        }
      }}
      className={cn("rounded-md p-3 animate-action-in", config.containerClass)}
      style={{ animationDelay: `${index * 50}ms` }}
      aria-disabled={!config.clickable}
      title={action.state === "locked" ? "Complete previous actions to unlock" : undefined}
    >
      <div className="flex items-start gap-2">
        <span className={cn("font-mono text-[11px] mt-0.5 flex-shrink-0", config.iconClass)}>
          {config.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn("font-mono text-[11px] font-medium", config.labelClass)}>
              {action.label}
            </span>
            {action.state === "recommended" && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-green-500/15 text-green-400 font-mono text-[9px] tracking-wider">
                RECOMMENDED
              </span>
            )}
            {action.state === "locked" && (
              <span className="font-mono text-[9px] text-zinc-600 tracking-wider">LOCKED</span>
            )}
            {action.state === "executed" && (
              <span className="inline-flex items-center px-1 py-0.5 rounded bg-green-500/10 text-green-500/60 font-mono text-[9px]">
                DONE
              </span>
            )}
          </div>
          <p className="font-sans text-[11px] text-zinc-500 mt-0.5 leading-relaxed">
            {action.description}
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ActionPanel() {
  const actions = useSimulationStore((s) => s.actions)
  const scenario = useSimulationStore((s) => s.scenario)
  const currentStageIndex = useSimulationStore((s) => s.currentStageIndex)
  const score = useSimulationStore((s) => s.score)
  const hintAction = useSimulationStore((s) => s.hintAction)
  const { play } = useUISounds()

  const currentStage = scenario?.stages[currentStageIndex]

  // Log the decision set every time actions change — shows what the user sees
  const decisionCountRef = useRef(0)
  useEffect(() => {
    if (!SIM_DEBUG || actions.length === 0) return
    decisionCountRef.current += 1
    const optimalSeq: ActionId[] = scenario?.optimalSequence ?? []
    const available = actions.filter((a) => a.state === "available" || a.state === "recommended")
    const locked    = actions.filter((a) => a.state === "locked")
    const executed  = actions.filter((a) => a.state === "executed" && a.id !== "status")
    simLog("DECISION_STATE", {
      decisionPoint:     decisionCountRef.current,
      stage:             currentStage?.id ?? "—",
      stageLabel:        currentStage?.label ?? "—",
      score,
      available:         available.map((a) => ({ id: a.id, label: a.label, state: a.state })),
      locked:            locked.map((a) => ({ id: a.id, label: a.label })),
      executedSoFar:     executed.map((a) => a.id),
      optimalSequence:   optimalSeq,
      optimalRemaining:  optimalSeq.filter((id) => !executed.some((a) => a.id === id)),
      availableIsOptimal: available.some((a) => optimalSeq.includes(a.id)),
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions])

  return (
    <div className="h-full w-full flex flex-col">
      {/* Header */}
      <div className="h-10 px-4 flex items-center border-b border-white/5 flex-shrink-0">
        <span className="font-mono text-[10px] text-zinc-500 tracking-[2px] uppercase">
          Operations
        </span>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 py-3 min-h-0 flex flex-col gap-4">
        {/* Objective */}
        <div>
          <p className="font-mono text-[9px] text-zinc-500 tracking-[2px] uppercase mb-2">
            Objetivo actual
          </p>
          <p className="font-sans text-xs text-zinc-300 leading-relaxed">
            {currentStage?.objective ?? (
              <span className="text-zinc-600">— Sin escenario cargado —</span>
            )}
          </p>
        </div>

        {/* Divider */}
        <div className="h-px bg-white/5" />

        {/* Actions */}
        <div>
          <p className="font-mono text-[9px] text-zinc-500 tracking-[2px] uppercase mb-2">
            Acciones
          </p>
          <p className="font-sans text-[10px] text-zinc-600 mb-3 leading-relaxed">
            Hacé clic para ver el comando. Ejecutalo en el terminal para avanzar.
            {actions.filter((a) => a.state === "available" || a.state === "recommended").length > 1 && (
              <span className="ml-1 text-green-500/60">
                ({actions.filter((a) => a.state === "available" || a.state === "recommended").length} disponibles)
              </span>
            )}
          </p>
          {actions.length === 0 ? (
            <p className="font-mono text-[10px] text-white/10 text-center mt-4">
              — Sin acciones disponibles —
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {/* Completed actions — compact summary */}
              {(() => {
                const executed = actions.filter((a) => a.state === "executed" && a.id !== "status")
                if (executed.length === 0) return null
                return (
                  <div className="flex items-center gap-1.5 px-2 py-1.5 rounded bg-green-500/[0.03] border border-green-500/10 mb-1">
                    <span className="font-mono text-[9px] text-green-500/50">✓</span>
                    <span className="font-mono text-[10px] text-zinc-600">
                      {executed.length} {executed.length === 1 ? "acción completada" : "acciones completadas"}
                    </span>
                  </div>
                )
              })()}

              {/* Active actions — available, recommended, locked */}
              {actions
                .filter((a) => a.state !== "executed")
                .map((action, i) => (
                <ActionCard
                  key={action.id}
                  action={action}
                  index={i}
                  onHint={hintAction}
                  onSoundClick={() => play("click")}
                  onSoundLocked={() => play("locked")}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
