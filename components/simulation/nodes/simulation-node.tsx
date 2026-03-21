"use client"

// 1. React/Next.js imports
import React, { memo } from "react"

// 2. Third-party
import { Handle, Position } from "@xyflow/react"
import type { NodeProps, Node } from "@xyflow/react"

// 3. Internal
import { cn } from "@/lib/utils"
import type { NodeState, NodeKind, SimNode } from "@/types/simulation"

// 4. Types
export interface SimulationNodeData {
  simNode: SimNode
  currentState: NodeState
  [key: string]: unknown
}

type SimulationNodeType = Node<SimulationNodeData>

// ─── Style maps ───────────────────────────────────────────────────────────────

const STATE_BADGE: Record<Exclude<NodeState, "hidden" | "unknown">, string> = {
  suspicious: "SUSPICIOUS",
  compromised: "COMPROMISED",
  contained: "CONTAINED",
  safe: "SAFE",
}

const BADGE_STYLE: Record<Exclude<NodeState, "hidden" | "unknown">, string> = {
  suspicious: "bg-amber-500/20 text-amber-400 border border-amber-500/30",
  compromised: "bg-red-500/20 text-red-400 border border-red-500/30",
  contained: "bg-green-500/20 text-green-400 border border-green-500/30",
  safe: "bg-zinc-700/40 text-zinc-400 border border-zinc-600/30",
}

function getNodeStyle(state: NodeState, kind: NodeKind): React.CSSProperties {
  const isAttacker = kind === "attacker"

  switch (state) {
    case "hidden":
      return {
        opacity: 0.12,
        border: "1px solid rgba(255,255,255,0.05)",
        background: "#060608",
        boxShadow: "none",
        transition: "all 0.4s ease",
      }

    case "unknown":
      return {
        opacity: 0.45,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "rgba(255,255,255,0.03)",
        boxShadow: "none",
        transition: "all 0.4s ease",
      }

    case "suspicious":
      return {
        border: "1px solid rgb(245,158,11)",
        background: "rgba(245,158,11,0.08)",
        boxShadow:
          "0 0 8px rgba(245,158,11,0.5), 0 0 20px rgba(245,158,11,0.2), 0 0 40px rgba(245,158,11,0.08)",
        transition: "all 0.4s ease",
      }

    case "compromised":
      return {
        border: "1px solid rgb(239,68,68)",
        background: "rgba(239,68,68,0.1)",
        boxShadow: isAttacker
          ? "0 0 15px rgba(239,68,68,0.8), 0 0 35px rgba(239,68,68,0.4), 0 0 70px rgba(239,68,68,0.15), inset 0 0 20px rgba(239,68,68,0.05)"
          : "0 0 10px rgba(239,68,68,0.6), 0 0 25px rgba(239,68,68,0.25), 0 0 50px rgba(239,68,68,0.1)",
        transition: "all 0.4s ease",
        animation: isAttacker ? "attackerPulse 2s ease-in-out infinite" : "nodePulse 2.5s ease-in-out infinite",
      }

    case "contained":
      return {
        border: "1px solid rgb(34,197,94)",
        background: "rgba(34,197,94,0.08)",
        boxShadow: "0 0 8px rgba(34,197,94,0.5), 0 0 20px rgba(34,197,94,0.2)",
        transition: "all 0.4s ease",
      }

    case "safe":
      return {
        border: "1px solid rgb(82,82,91)",
        background: "rgba(82,82,91,0.1)",
        boxShadow: "none",
        transition: "all 0.4s ease",
      }
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

export const SimulationNode = memo(function SimulationNode({
  data,
}: NodeProps<SimulationNodeType>): React.ReactElement {
  const { simNode, currentState } = data
  const isHidden = currentState === "hidden"
  const isUnknown = currentState === "unknown"
  const nodeStyle = getNodeStyle(currentState, simNode.kind)
  const badgeLabel = STATE_BADGE[currentState as keyof typeof STATE_BADGE]
  const badgeStyle = BADGE_STYLE[currentState as keyof typeof BADGE_STYLE]

  return (
    <>
      <style>{`
        @keyframes attackerPulse {
          0%,100% { box-shadow: 0 0 15px rgba(239,68,68,0.8), 0 0 35px rgba(239,68,68,0.4), 0 0 70px rgba(239,68,68,0.15); }
          50%      { box-shadow: 0 0 25px rgba(239,68,68,1),   0 0 55px rgba(239,68,68,0.6), 0 0 100px rgba(239,68,68,0.25); }
        }
        @keyframes nodePulse {
          0%,100% { box-shadow: 0 0 10px rgba(239,68,68,0.6), 0 0 25px rgba(239,68,68,0.25), 0 0 50px rgba(239,68,68,0.1); }
          50%      { box-shadow: 0 0 16px rgba(239,68,68,0.8), 0 0 38px rgba(239,68,68,0.4), 0 0 70px rgba(239,68,68,0.18); }
        }
        @keyframes nodeReveal {
          from { opacity: 0; transform: scale(0.85); filter: brightness(2); }
          to   { opacity: 1; transform: scale(1);    filter: brightness(1); }
        }
        .node-reveal { animation: nodeReveal 0.45s cubic-bezier(0.34,1.56,0.64,1) both; }
      `}</style>
    <div
      className="relative rounded-lg min-w-[120px] max-w-[160px]"
      style={{
        ...nodeStyle,
        backdropFilter: "blur(4px)",
      }}
    >
      {/* React Flow handles — invisible but functional */}
      <Handle
        type="target"
        position={Position.Left}
        className="!opacity-0 !w-2 !h-2 !min-w-0 !min-h-0 !border-0 !bg-transparent"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!opacity-0 !w-2 !h-2 !min-w-0 !min-h-0 !border-0 !bg-transparent"
      />

      <div className="px-4 py-3 flex flex-col items-center gap-1.5">
        {/* Icon */}
        <div
          className={cn(
            "text-2xl leading-none select-none",
            (isHidden || isUnknown) && "grayscale"
          )}
          aria-hidden="true"
        >
          {isHidden ? "?" : simNode.icon}
        </div>

        {/* Label */}
        {!isHidden && (
          <span
            className={cn(
              "font-mono text-[11px] font-medium text-center leading-tight",
              currentState === "compromised"
                ? "text-red-300"
                : currentState === "suspicious"
                  ? "text-amber-300"
                  : currentState === "contained"
                    ? "text-green-300"
                    : "text-zinc-200"
            )}
          >
            {simNode.label}
          </span>
        )}

        {/* Sublabel */}
        {!isHidden && simNode.sublabel && (
          <span className="font-sans text-[10px] text-zinc-500 text-center leading-tight">
            {simNode.sublabel}
          </span>
        )}

        {/* State badge */}
        {badgeLabel && !isHidden && (
          <span
            className={cn(
              "font-mono text-[9px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded mt-0.5",
              badgeStyle
            )}
          >
            {badgeLabel}
          </span>
        )}
      </div>
    </div>
    </>
  )
})
