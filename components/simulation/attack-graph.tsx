"use client"

// 1. React/Next.js imports
import React, { useMemo } from "react"

// 2. Third-party
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  MarkerType,
} from "@xyflow/react"
import type { Node, Edge, NodeTypes, EdgeTypes } from "@xyflow/react"
import "@xyflow/react/dist/style.css"

// 3. Internal
import { useSimulationStore } from "@/store/simulation-store"
import { SimulationNode } from "@/components/simulation/nodes/simulation-node"
import type { SimulationNodeData } from "@/components/simulation/nodes/simulation-node"
import { ParticleEdge } from "@/components/simulation/edges/particle-edge"
import type { EdgeState, EdgeKind } from "@/types/simulation"

// ─── Layout positions (IAM scenario kill chain) ───────────────────────────────

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  "attacker": { x: 100, y: 180 },
  "iam-service-account": { x: 340, y: 180 },
  "ec2-instance": { x: 580, y: 180 },
  "app-server-role": { x: 580, y: 340 },
  "s3-bucket": { x: 820, y: 340 },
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

    return scenario.nodes.map((simNode) => {
      const currentState = nodeStates[simNode.id] ?? simNode.state
      const position = NODE_POSITIONS[simNode.id] ?? { x: 0, y: 0 }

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
        fitViewOptions={{ padding: 0.25, maxZoom: 1.2 }}
        panOnDrag={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: true }}
        style={{ background: "#060608" }}
      >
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
