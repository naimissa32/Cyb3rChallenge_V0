"use client"

import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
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
      "bg-green-500/8 border border-green-500/30 cursor-pointer hover:bg-green-500/12 transition-colors duration-200",
    iconClass: "text-green-400",
    labelClass: "text-zinc-200",
    clickable: true,
  },
  available: {
    icon: "▶",
    containerClass:
      "border border-white/5 bg-transparent cursor-pointer hover:bg-white/[0.03] hover:border-white/10 transition-colors duration-200",
    iconClass: "text-green-500",
    labelClass: "text-zinc-300",
    clickable: true,
  },
  locked: {
    icon: "◈",
    containerClass: "border border-white/[0.03] bg-transparent opacity-40 cursor-not-allowed",
    iconClass: "text-zinc-600",
    labelClass: "text-zinc-500",
    clickable: false,
  },
  executed: {
    icon: "✓",
    containerClass: "border border-white/[0.03] bg-transparent opacity-30 cursor-default",
    iconClass: "text-zinc-500",
    labelClass: "text-zinc-600 line-through",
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

function ActionCard({ action, onHint, onSoundClick, onSoundLocked }: ActionCardProps) {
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
      className={cn("rounded-md p-3", config.containerClass)}
      aria-disabled={!config.clickable}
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
                RECOMENDADO
              </span>
            )}
            {action.state === "locked" && (
              <span className="font-mono text-[9px] text-zinc-600 tracking-wider">LOCKED</span>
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
  const hintAction = useSimulationStore((s) => s.hintAction)
  const { play } = useUISounds()

  const currentStage = scenario?.stages[currentStageIndex]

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
          </p>
          {actions.length === 0 ? (
            <p className="font-mono text-[10px] text-white/10 text-center mt-4">
              — Sin acciones disponibles —
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {actions.map((action) => (
                <ActionCard
                  key={action.id}
                  action={action}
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
