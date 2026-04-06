"use client"

import type { ActionExecutionLog, ActionId } from "@/types/simulation"

interface DecisionTimelineProps {
  actionLog: ActionExecutionLog[]
  optimalSequence: ActionId[]
  totalTimeSeconds: number
}

const QUALITY_COLOR: Record<string, string> = {
  optimal:    "#22c55e", // green-500
  acceptable: "#fbbf24", // amber-400
  premature:  "#f87171", // red-400
}

const SVG_W = 900
const SVG_H = 120
const AXIS_Y = 72
const PAD_X = 40
const TRACK_W = SVG_W - PAD_X * 2

function timeToX(seconds: number, total: number): number {
  return PAD_X + (seconds / Math.max(total, 1)) * TRACK_W
}

function shortLabel(id: ActionId): string {
  return id.slice(0, 3).toUpperCase()
}

function formatMs(ms: number): string {
  return `${Math.round(ms / 1000)}s`
}

export function DecisionTimeline({
  actionLog,
  optimalSequence,
  totalTimeSeconds,
}: DecisionTimelineProps) {
  const optimalStep = TRACK_W / Math.max(optimalSequence.length - 1, 1)

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        width="100%"
        aria-label="Decision timeline"
        role="img"
      >
        {/* Axis line */}
        <line
          x1={PAD_X}
          y1={AXIS_Y}
          x2={SVG_W - PAD_X}
          y2={AXIS_Y}
          stroke="#27272a"
          strokeWidth={1.5}
        />

        {/* Axis labels */}
        <text x={PAD_X} y={AXIS_Y + 16} fontSize={9} fill="#52525b" fontFamily="monospace" textAnchor="middle">
          0s
        </text>
        <text x={SVG_W - PAD_X} y={AXIS_Y + 16} fontSize={9} fill="#52525b" fontFamily="monospace" textAnchor="middle">
          {totalTimeSeconds}s
        </text>

        {/* Optimal sequence dashed reference line + ghost nodes */}
        {optimalSequence.map((id, i) => {
          const x = PAD_X + i * (optimalSequence.length > 1 ? optimalStep : 0)
          return (
            <g key={`opt-${id}-${i}`}>
              {i < optimalSequence.length - 1 && (
                <line
                  x1={x}
                  y1={AXIS_Y}
                  x2={x + optimalStep}
                  y2={AXIS_Y}
                  stroke="#22c55e"
                  strokeWidth={0.8}
                  strokeDasharray="4 4"
                  opacity={0.2}
                />
              )}
              <circle cx={x} cy={AXIS_Y} r={4} fill="none" stroke="#22c55e" strokeWidth={0.8} opacity={0.25} />
            </g>
          )
        })}

        {/* Player decision nodes */}
        {actionLog.map((entry, i) => {
          const x = timeToX(entry.executedAtSeconds, totalTimeSeconds)
          const color = QUALITY_COLOR[entry.quality] ?? "#71717a"
          const label = shortLabel(entry.actionId)
          const time = formatMs(entry.responseTimeMs)

          return (
            <g key={`node-${entry.actionId}-${i}`}>
              {/* Action label above */}
              <text
                x={x}
                y={AXIS_Y - 18}
                fontSize={8}
                fill={color}
                fontFamily="monospace"
                textAnchor="middle"
                opacity={0.9}
              >
                {label}
              </text>

              {/* Connector tick */}
              <line x1={x} y1={AXIS_Y - 10} x2={x} y2={AXIS_Y - 7} stroke={color} strokeWidth={1} opacity={0.5} />

              {/* Node circle */}
              <circle cx={x} cy={AXIS_Y} r={6} fill={color} opacity={0.9} />

              {/* Response time below */}
              <text
                x={x}
                y={AXIS_Y + 18}
                fontSize={8}
                fill="#a1a1aa"
                fontFamily="monospace"
                textAnchor="middle"
              >
                {time}
              </text>
            </g>
          )
        })}
      </svg>

      {/* Legend */}
      <div className="flex gap-4 mt-1 px-1" aria-label="Legend">
        {(["optimal", "acceptable", "premature"] as const).map((q) => (
          <span key={q} className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400">
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: QUALITY_COLOR[q] }}
              aria-hidden="true"
            />
            {q}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-600">
          <span className="inline-block w-4 border-t border-dashed border-green-500/30" aria-hidden="true" />
          optimal path
        </span>
      </div>
    </div>
  )
}
