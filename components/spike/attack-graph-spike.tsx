"use client"

import { useMemo } from "react"

import { cn } from "@/lib/utils"
import { useSpikeStore } from "@/lib/spike/spike-store"
import type {
  SpikeCard,
  SpikeEdge,
  SpikeEdgeVisibility,
  SpikeNode,
  SpikeNodeType,
  SpikeNodeVisibility,
} from "@/types/spike"

const NODE_W = 168
const NODE_H = 56

const NODE_TYPE_GLYPH: Record<SpikeNodeType, string> = {
  attacker: "☠",
  identity: "☉",
  compute: "▣",
  role: "◇",
  data: "▤",
  network: "≋",
}

const NODE_VIS_STYLE: Record<SpikeNodeVisibility, string> = {
  hidden: "border-white/5 bg-[#0a0a0c]/40 text-white/15",
  discovered: "border-white/15 bg-[#0a0a0c] text-white/50",
  analyzed: "border-white/30 bg-[#0e0e12] text-white/85",
  monitored: "border-amber-500/40 bg-amber-500/5 text-amber-200",
}

const EDGE_VIS_COLOR: Record<SpikeEdgeVisibility, string> = {
  unknown: "rgba(255,255,255,0.05)",
  inferred: "rgba(255,255,255,0.25)",
  confirmed: "rgba(34,197,94,0.55)",
  traversed: "rgba(239,68,68,0.65)",
}

export function AttackGraphSpike(): React.ReactElement {
  const nodes = useSpikeStore((s) => s.nodes)
  const edges = useSpikeStore((s) => s.edges)
  const cards = useSpikeStore((s) => s.cards)
  const selectedCardId = useSpikeStore((s) => s.selectedCardId)
  const attackerCurrentNodeId = useSpikeStore((s) => s.attackerCurrentNodeId)
  const attackerCurrentExecution = useSpikeStore((s) => s.attackerCurrentExecution)
  const playCard = useSpikeStore((s) => s.playCard)
  const selectCard = useSpikeStore((s) => s.selectCard)
  const suggestion = useSpikeStore((s) => s.suggestion)
  const suggestedTargetNodeId = suggestion.cardId === selectedCardId ? suggestion.targetNodeId : null
  const suggestedTargetEdgeId = suggestion.cardId === selectedCardId ? suggestion.targetEdgeId : null

  const selectedCard = useMemo(
    () => (selectedCardId ? cards.find((c) => c.id === selectedCardId) ?? null : null),
    [cards, selectedCardId]
  )

  const isValidNodeTarget = (node: SpikeNode): boolean => {
    if (!selectedCard) return false
    if (selectedCard.targetKind !== "node") return false
    if (node.visibility === "hidden") return false
    if (selectedCard.validNodeTypes && !selectedCard.validNodeTypes.includes(node.type)) return false
    return true
  }

  const isValidEdgeTarget = (edge: SpikeEdge): boolean => {
    if (!selectedCard) return false
    if (selectedCard.targetKind !== "edge") return false
    if (edge.blocked) return false
    if (edge.visibility === "unknown") return false
    return true
  }

  const handleNodeClick = (node: SpikeNode): void => {
    if (!selectedCard) return
    if (!isValidNodeTarget(node)) return
    playCard(selectedCard.id, { nodeId: node.id })
  }

  const handleEdgeClick = (edge: SpikeEdge): void => {
    if (!selectedCard) return
    if (!isValidEdgeTarget(edge)) return
    playCard(selectedCard.id, { edgeId: edge.id })
  }

  const dimensions = computeViewBox(nodes)

  return (
    <div className="relative w-full h-full bg-[#060608] overflow-hidden">
      <div className="absolute inset-x-0 top-0 px-3 py-1.5 border-b border-white/5 bg-[#0a0a0c] flex items-center gap-2 z-10">
        <span className="font-mono text-[10px] text-green-400 tracking-widest">⊞ ATTACK GRAPH</span>
        <span className="font-mono text-[10px] text-white/30">·</span>
        <span className="font-mono text-[10px] text-white/40">
          {visibleNodeCount(nodes)}/{nodes.length} nodos visibles · {confirmedEdgeCount(edges)}/{edges.length} edges confirmados
        </span>
        {selectedCard && (
          <button
            onClick={() => selectCard(null)}
            className="ml-auto font-mono text-[10px] text-white/40 hover:text-white/70"
          >
            esc · deseleccionar
          </button>
        )}
      </div>

      <svg
        viewBox={dimensions.viewBox}
        className="w-full h-full pt-7"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(255,255,255,0.3)" />
          </marker>
          <marker id="arrow-confirmed" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(34,197,94,0.6)" />
          </marker>
          <marker id="arrow-traversed" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(239,68,68,0.7)" />
          </marker>
        </defs>

        {/* Edges */}
        {edges.map((edge) => {
          const from = nodes.find((n) => n.id === edge.from)
          const to = nodes.find((n) => n.id === edge.to)
          if (!from || !to) return null
          if (edge.visibility === "unknown") return null

          const start = nodeCenter(from)
          const end = nodeCenter(to)
          const color = EDGE_VIS_COLOR[edge.visibility]
          const valid = isValidEdgeTarget(edge)
          const blocked = edge.blocked
          const traversing =
            attackerCurrentExecution?.edgeId === edge.id

          const markerId =
            edge.visibility === "traversed"
              ? "arrow-traversed"
              : edge.visibility === "confirmed"
                ? "arrow-confirmed"
                : "arrow"

          const isSuggested = edge.id === suggestedTargetEdgeId && valid

          return (
            <g
              key={edge.id}
              onClick={() => handleEdgeClick(edge)}
              className={cn(valid && !blocked && "cursor-pointer")}
            >
              {isSuggested && (
                <line
                  x1={start.x}
                  y1={start.y}
                  x2={end.x}
                  y2={end.y}
                  stroke="rgba(34,197,94,0.55)"
                  strokeWidth={14}
                  className="spike-edge-pulse"
                />
              )}
              <line
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                stroke={blocked ? "rgba(34,197,94,0.4)" : color}
                strokeWidth={valid ? 3 : 1.5}
                strokeDasharray={
                  edge.visibility === "inferred" ? "4 3" : blocked ? "6 3" : undefined
                }
                markerEnd={`url(#${markerId})`}
                className={cn(traversing && "animate-pulse")}
              />
              {valid && (
                <line
                  x1={start.x}
                  y1={start.y}
                  x2={end.x}
                  y2={end.y}
                  stroke="rgba(34,197,94,0.25)"
                  strokeWidth={10}
                  className="cursor-pointer"
                />
              )}
              {/* TTP label */}
              <text
                x={(start.x + end.x) / 2}
                y={(start.y + end.y) / 2 - 4}
                textAnchor="middle"
                className="font-mono fill-white/35"
                style={{ fontSize: "9px" }}
              >
                {edge.ttp}
              </text>
              {blocked && (
                <text
                  x={(start.x + end.x) / 2}
                  y={(start.y + end.y) / 2 + 10}
                  textAnchor="middle"
                  className="font-mono fill-green-400"
                  style={{ fontSize: "9px" }}
                >
                  ✓ BLOCKED
                </text>
              )}
            </g>
          )
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const valid = isValidNodeTarget(node)
          const isAttackerHere = node.id === attackerCurrentNodeId && node.type !== "attacker"
          const isSuggested = node.id === suggestedTargetNodeId && valid
          return (
            <g
              key={node.id}
              transform={`translate(${node.position.x}, ${node.position.y})`}
              onClick={() => handleNodeClick(node)}
              className={cn(valid && "cursor-pointer")}
            >
              {/* Suggested-target halo: SVG circle outside the foreignObject */}
              {isSuggested && (
                <>
                  <rect
                    x={-NODE_W / 2 - 8}
                    y={-NODE_H / 2 - 8}
                    width={NODE_W + 16}
                    height={NODE_H + 16}
                    rx={10}
                    fill="none"
                    stroke="rgba(34,197,94,0.85)"
                    strokeWidth={2}
                    className="spike-node-halo"
                  />
                  <text
                    x={0}
                    y={-NODE_H / 2 - 16}
                    textAnchor="middle"
                    className="font-mono fill-green-300 spike-node-tag"
                    style={{ fontSize: "10px", fontWeight: 600 }}
                  >
                    ▶ APOYÁ ACÁ
                  </text>
                </>
              )}
              {/* Generic valid-target ring (when card selected, all valid nodes show this) */}
              {valid && !isSuggested && (
                <rect
                  x={-NODE_W / 2 - 4}
                  y={-NODE_H / 2 - 4}
                  width={NODE_W + 8}
                  height={NODE_H + 8}
                  rx={8}
                  fill="none"
                  stroke="rgba(34,197,94,0.55)"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
              )}
              <foreignObject width={NODE_W} height={NODE_H} x={-NODE_W / 2} y={-NODE_H / 2}>
                <div
                  className={cn(
                    "h-full w-full rounded-md border px-2.5 py-1.5 flex items-center gap-2 transition-all duration-200",
                    NODE_VIS_STYLE[node.visibility],
                    node.compromised && !node.contained && "border-red-500/50 bg-red-500/5",
                    node.contained && "border-green-500/50 bg-green-500/5",
                    valid && "ring-1 ring-green-500/60 shadow-[0_0_20px_rgba(34,197,94,0.2)] -translate-y-0.5",
                    isAttackerHere && "shadow-[0_0_24px_rgba(239,68,68,0.4)]"
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-[18px] leading-none",
                      node.type === "attacker" && "text-red-400",
                      node.type === "data" && "text-amber-300",
                      node.type === "identity" && "text-blue-300",
                      node.type === "compute" && "text-cyan-300"
                    )}
                  >
                    {NODE_TYPE_GLYPH[node.type]}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-mono text-[10.5px] truncate font-semibold">
                      {node.visibility === "hidden" ? "███████" : node.label}
                    </div>
                    {node.sublabel && node.visibility !== "hidden" && (
                      <div className="font-mono text-[9px] text-white/40 truncate">{node.sublabel}</div>
                    )}
                  </div>
                  {node.type === "data" && node.visibility !== "hidden" && (
                    <span className="font-mono text-[9px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-sm px-1 py-0.5 leading-none">
                      v{node.targetValue}
                    </span>
                  )}
                  {node.compromised && !node.contained && (
                    <span className="absolute top-0 right-1 font-mono text-[8px] text-red-300 leading-none">●</span>
                  )}
                </div>
              </foreignObject>
            </g>
          )
        })}
      </svg>
      <style>{`
        @keyframes spikeNodeHaloKf {
          0%, 100% { opacity: 0.55; stroke-width: 2; }
          50%      { opacity: 1;    stroke-width: 3; }
        }
        .spike-node-halo { animation: spikeNodeHaloKf 1.6s ease-in-out infinite; }

        @keyframes spikeNodeTagKf {
          0%, 100% { opacity: 0.6; }
          50%      { opacity: 1; }
        }
        .spike-node-tag { animation: spikeNodeTagKf 1.6s ease-in-out infinite; }

        @keyframes spikeEdgePulseKf {
          0%, 100% { opacity: 0.25; }
          50%      { opacity: 0.65; }
        }
        .spike-edge-pulse { animation: spikeEdgePulseKf 2s ease-in-out infinite; }
      `}</style>
    </div>
  )
}

function nodeCenter(node: SpikeNode): { x: number; y: number } {
  return { x: node.position.x, y: node.position.y }
}

function computeViewBox(nodes: SpikeNode[]): { viewBox: string } {
  if (nodes.length === 0) return { viewBox: "0 0 800 400" }
  const xs = nodes.map((n) => n.position.x)
  const ys = nodes.map((n) => n.position.y)
  const minX = Math.min(...xs) - NODE_W
  const maxX = Math.max(...xs) + NODE_W
  const minY = Math.min(...ys) - NODE_H * 1.5
  const maxY = Math.max(...ys) + NODE_H * 1.5
  return { viewBox: `${minX} ${minY} ${maxX - minX} ${maxY - minY}` }
}

function visibleNodeCount(nodes: SpikeNode[]): number {
  return nodes.filter((n) => n.visibility !== "hidden").length
}

function confirmedEdgeCount(edges: SpikeEdge[]): number {
  return edges.filter((e) => e.visibility === "confirmed" || e.visibility === "traversed").length
}
