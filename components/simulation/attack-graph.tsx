"use client"

// 1. React/Next.js imports
import React, { useMemo, useEffect, useRef } from "react"

// 2. Third-party
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  MarkerType,
  useReactFlow,
} from "@xyflow/react"
import type { Node, Edge, NodeTypes, EdgeTypes } from "@xyflow/react"
import "@xyflow/react/dist/style.css"

// 3. Internal
import { useSimulationStore } from "@/store/simulation-store"
import { SimulationNode } from "@/components/simulation/nodes/simulation-node"
import type { SimulationNodeData } from "@/components/simulation/nodes/simulation-node"
import { ParticleEdge } from "@/components/simulation/edges/particle-edge"
import type { EdgeState, EdgeKind } from "@/types/simulation"

// ─── Dynamic layout (BFS from attacker/root node) ─────────────────────────────

function computeLayout(
  nodes: { id: string; kind: string }[],
  edges: { source: string; target: string }[]
): Record<string, { x: number; y: number }> {
  const outgoing = new Map<string, string[]>()
  const incoming = new Map<string, string[]>()

  for (const node of nodes) {
    outgoing.set(node.id, [])
    incoming.set(node.id, [])
  }
  for (const edge of edges) {
    outgoing.get(edge.source)?.push(edge.target)
    incoming.get(edge.target)?.push(edge.source)
  }

  // Start from attacker node, or first node with no incoming edges
  const startNode =
    nodes.find((n) => n.kind === "attacker") ??
    nodes.find((n) => (incoming.get(n.id)?.length ?? 0) === 0) ??
    nodes[0]

  if (!startNode) return {}

  // BFS to assign depth levels
  const depth = new Map<string, number>()
  const queue: string[] = [startNode.id]
  depth.set(startNode.id, 0)

  while (queue.length > 0) {
    const current = queue.shift()!
    const currentDepth = depth.get(current) ?? 0
    for (const neighbor of outgoing.get(current) ?? []) {
      if (!depth.has(neighbor)) {
        depth.set(neighbor, currentDepth + 1)
        queue.push(neighbor)
      }
    }
  }

  // Assign disconnected nodes beyond the deepest level
  let maxDepth = depth.size > 0 ? Math.max(...depth.values()) : -1
  for (const node of nodes) {
    if (!depth.has(node.id)) depth.set(node.id, ++maxDepth)
  }

  // Group nodes by depth level
  const byDepth = new Map<number, string[]>()
  for (const [id, d] of depth.entries()) {
    const group = byDepth.get(d) ?? []
    group.push(id)
    byDepth.set(d, group)
  }

  // Assign positions: symmetric N8N-style layout with generous spacing
  // H_SPACING: horizontal distance between depth levels
  // V_SPACING: vertical distance between nodes at the same level
  const H_SPACING = 280
  const V_SPACING = 180
  const START_X   = 80
  const CENTER_Y  = 220

  const positions: Record<string, { x: number; y: number }> = {}
  for (const [d, ids] of byDepth.entries()) {
    const totalHeight = (ids.length - 1) * V_SPACING
    ids.forEach((id, i) => {
      positions[id] = {
        x: START_X + d * H_SPACING,
        y: CENTER_Y - totalHeight / 2 + i * V_SPACING,
      }
    })
  }

  return positions
}

// ─── Graph controller (auto-fitView on visible node changes) ─────────────────

interface GraphControllerProps {
  nodes: Node<SimulationNodeData>[]
}

function GraphController({ nodes }: GraphControllerProps): null {
  const { fitView } = useReactFlow()
  const prevCountRef = useRef<number>(-1)

  const visibleCount = nodes.filter(
    (n) => n.data.currentState !== "hidden"
  ).length

  useEffect(() => {
    if (visibleCount !== prevCountRef.current) {
      prevCountRef.current = visibleCount
      const id = setTimeout(() => {
        fitView({ padding: 0.3, duration: 600 })
      }, 80)
      return () => clearTimeout(id)
    }
  }, [visibleCount, fitView])

  return null
}

// ─── Node / Edge type registrations ──────────────────────────────────────────

const nodeTypes: NodeTypes = {
  simulation: SimulationNode,
}

const edgeTypes: EdgeTypes = {
  particle: ParticleEdge,
}

// ─── Marker helpers ───────────────────────────────────────────────────────────

function getEdgeMarkerColor(edgeState: EdgeState): string {
  switch (edgeState) {
    case "active":
      return "rgba(239,68,68,0.6)"
    case "discovered":
      return "rgba(245,158,11,0.5)"
    case "blocked":
      return "rgba(82,82,91,0.4)"
    default:
      return "transparent"
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AttackGraph(): React.ReactElement {
  const scenario = useSimulationStore((s) => s.scenario)
  const nodeStates = useSimulationStore((s) => s.nodeStates)
  const edgeStates = useSimulationStore((s) => s.edgeStates)

  const nodes: Node<SimulationNodeData>[] = useMemo(() => {
    if (!scenario) return []

    const positions = computeLayout(scenario.nodes, scenario.edges)

    return scenario.nodes.map((simNode) => {
      const currentState = nodeStates[simNode.id] ?? simNode.state
      const position = positions[simNode.id] ?? { x: 0, y: 0 }

      return {
        id: simNode.id,
        type: "simulation",
        position,
        data: {
          simNode,
          currentState,
        },
        // Disable selection highlight — we handle styling ourselves
        selectable: false,
        focusable: false,
      }
    })
  }, [scenario, nodeStates])

  const edges: Edge[] = useMemo(() => {
    if (!scenario) return []

    const result: Edge[] = []

    for (const simEdge of scenario.edges) {
      const currentState = edgeStates[simEdge.id] ?? simEdge.state

      if (currentState === "hidden") continue

      const markerColor = getEdgeMarkerColor(currentState)

      result.push({
        id: simEdge.id,
        source: simEdge.source,
        target: simEdge.target,
        type: "particle",
        data: {
          edgeState: currentState,
          kind: simEdge.kind,
          label: simEdge.label,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: markerColor,
          width: 16,
          height: 16,
        },
        selectable: false,
        focusable: false,
      })
    }

    return result
  }, [scenario, edgeStates])

  return (
    <div
      className="w-full h-full"
      style={{ background: "#060608" }}
      aria-label="Attack graph visualization"
      role="img"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.4, maxZoom: 1.5 }}
        minZoom={0.3}
        maxZoom={2.0}
        panOnDrag={true}
        zoomOnScroll={true}
        zoomOnPinch={true}
        zoomOnDoubleClick={true}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: true }}
        style={{ background: "#060608" }}
      >
        <GraphController nodes={nodes} />
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color="rgba(255,255,255,0.04)"
          style={{ background: "#060608" }}
        />
      </ReactFlow>
    </div>
  )
}
