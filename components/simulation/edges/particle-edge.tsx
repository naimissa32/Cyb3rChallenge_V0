"use client"

// 1. React/Next.js imports
import React, { useId } from "react"

// 2. Third-party
import { getBezierPath, EdgeLabelRenderer } from "@xyflow/react"
import type { EdgeProps } from "@xyflow/react"

// 3. Internal
import type { EdgeState, EdgeKind } from "@/types/simulation"

// 4. Types
interface ParticleEdgeData {
  edgeState: EdgeState
  kind: EdgeKind
  label?: string
}

type ParticleEdgeProps = EdgeProps & {
  data?: ParticleEdgeData
}

const PARTICLE_CONFIG: Record<
  Exclude<EdgeState, "hidden">,
  { color: string; count: number; dur: string; strokeColor: string; strokeDash?: string; opacity: number }
> = {
  active: {
    color: "#ef4444",
    count: 3,
    dur: "1.5s",
    strokeColor: "rgba(239,68,68,0.6)",
    opacity: 1,
  },
  discovered: {
    color: "#f59e0b",
    count: 1,
    dur: "3s",
    strokeColor: "rgba(245,158,11,0.5)",
    opacity: 1,
  },
  blocked: {
    color: "transparent",
    count: 0,
    dur: "0s",
    strokeColor: "rgba(82,82,91,0.4)",
    strokeDash: "6 4",
    opacity: 0.5,
  },
}

export function ParticleEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
}: ParticleEdgeProps): React.ReactElement | null {
  const uid = useId()
  const edgeState = data?.edgeState ?? "discovered"

  if (edgeState === "hidden") return null

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  })

  const config = PARTICLE_CONFIG[edgeState]

  return (
    <>
      {/* SVG glow filter */}
      <defs>
        <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={edgeState === "active" ? "3" : "2"} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Glow trail path (active only) */}
      {edgeState === "active" && (
        <path
          d={edgePath}
          fill="none"
          stroke="rgba(239,68,68,0.15)"
          strokeWidth={6}
          opacity={0.6}
        />
      )}

      {/* Base path */}
      <path
        id={`${uid}-path`}
        d={edgePath}
        fill="none"
        stroke={config.strokeColor}
        strokeWidth={edgeState === "active" ? 2 : 1.5}
        strokeDasharray={config.strokeDash}
        opacity={config.opacity}
        markerEnd={markerEnd}
        style={{ transition: "stroke 0.4s ease, opacity 0.4s ease" }}
      />

      {/* Particles via animateMotion */}
      {edgeState !== "blocked" &&
        Array.from({ length: config.count }).map((_, i) => (
          <circle
            key={`${uid}-particle-${i}`}
            r={edgeState === "active" ? 4 : 3}
            fill={config.color}
            filter={`url(#${uid}-glow)`}
          >
            <animateMotion
              dur={config.dur}
              repeatCount="indefinite"
              begin={`${i * (parseFloat(config.dur) / config.count)}s`}
            >
              <mpath href={`#${uid}-path`} />
            </animateMotion>
          </circle>
        ))}

      {/* Edge label */}
      {data?.label && (
        <EdgeLabelRenderer>
          <div
            className="absolute pointer-events-none"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
          >
            <span
              className="font-mono text-[10px] px-1.5 py-0.5 rounded"
              style={{
                background: "rgba(6,6,8,0.85)",
                color:
                  edgeState === "active"
                    ? "#ef4444"
                    : edgeState === "discovered"
                      ? "#f59e0b"
                      : "rgba(82,82,91,0.8)",
                border: `1px solid ${
                  edgeState === "active"
                    ? "rgba(239,68,68,0.3)"
                    : edgeState === "discovered"
                      ? "rgba(245,158,11,0.3)"
                      : "rgba(82,82,91,0.2)"
                }`,
              }}
            >
              {data.label}
            </span>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}
