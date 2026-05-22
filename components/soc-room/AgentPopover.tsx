"use client"

import { useCallback } from "react"
import { cn } from "@/lib/utils"
import { SOC_AGENTS, type SocAgentId } from "@/components/soc-room/config/soc-layout"
import type { GameAction, ActionId } from "@/types/simulation"

interface AgentPopoverProps {
  agentKey: SocAgentId
  actions: GameAction[]
  onExecute: (actionId: ActionId) => void
  onClose: () => void
}

// Short labels for IR actions shown in the popover
const ACTION_LABELS: Record<ActionId, string> = {
  "assess-alert":       "Assess Alert",
  "collect-evidence":   "Collect Evidence",
  "analyze-indicators": "Analyze Indicators",
  "map-attack":         "Map Attack Vector",
  "assess-impact":      "Assess Impact",
  "contain-primary":    "Primary Containment",
  "contain-secondary":  "Secondary Containment",
  "eradicate-root":     "Eradicate Root Cause",
  "verify-recover":     "Verify & Recover",
  "document-findings":  "Document Findings",
  "status":             "Check Status",
}

export function AgentPopover({ agentKey, actions, onExecute, onClose }: AgentPopoverProps) {
  const agent = SOC_AGENTS[agentKey]

  const handleExecute = useCallback(
    (actionId: ActionId) => {
      onExecute(actionId)
      onClose()
    },
    [onExecute, onClose],
  )

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="relative bg-black border border-green-500/40 rounded-lg p-4 w-full max-w-sm mx-4 mb-4 sm:mb-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="font-mono text-green-500 text-sm font-semibold">{agent.name}</p>
            <p className="font-mono text-green-500/50 text-xs">{agent.role}</p>
          </div>
          <button
            onClick={onClose}
            className="text-green-500/40 hover:text-green-500 font-mono text-xs transition-colors"
          >
            [ESC]
          </button>
        </div>

        {/* Actions */}
        {actions.length === 0 ? (
          <p className="font-mono text-green-500/40 text-xs py-2">
            No actions available for this agent right now.
          </p>
        ) : (
          <div className="space-y-1">
            <p className="font-mono text-green-500/40 text-xs mb-2 uppercase tracking-wider">
              Assign task:
            </p>
            {actions.map((action) => (
              <button
                key={action.id}
                onClick={() => handleExecute(action.id as ActionId)}
                className={cn(
                  "w-full text-left font-mono text-xs px-3 py-2 rounded",
                  "border transition-all duration-200",
                  action.state === "recommended"
                    ? "border-green-500/60 bg-green-500/10 text-green-400 hover:bg-green-500/20"
                    : "border-green-500/20 bg-transparent text-green-500/70 hover:border-green-500/40 hover:text-green-400",
                )}
              >
                <span className="text-green-500/40 mr-2">›</span>
                {ACTION_LABELS[action.id as ActionId] ?? action.id}
                {action.state === "recommended" && (
                  <span className="ml-2 text-green-500/60 text-xs">[recommended]</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
