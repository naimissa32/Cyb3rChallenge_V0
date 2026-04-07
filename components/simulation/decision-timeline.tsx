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

const ACTION_LABELS: Record<string, string> = {
  "assess-alert": "Evaluar",
  "collect-evidence": "Evidencia",
  "analyze-indicators": "Analizar",
  "map-attack": "Mapear",
  "assess-impact": "Impacto",
  "contain-primary": "Contener",
  "contain-secondary": "Contener 2",
  "eradicate-root": "Erradicar",
  "verify-recover": "Verificar",
  "document-findings": "Documentar",
  "status": "Status",
}

const SVG_W = 900
const SVG_H = 140
const AXIS_Y = 80
const PAD_X = 50
const TRACK_W = SVG_W - PAD_X * 2

function timeToX(seconds: number, total: number): number {
  return PAD_X + (seconds / Math.max(total, 1)) * TRACK_W
}

function formatMs(ms: number): string {
  return `${Math.round(ms / 1000)}s`
}

export function DecisionTimeline({
  actionLog,
  optimalSequence,
  totalTimeSeconds,
}: DecisionTimelineProps): React.ReactElement {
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
        <text x={PAD_X} y={AXIS_Y + 22} fontSize={10} fill="#52525b" fontFamily="monospace" textAnchor="middle">
          0:00
        </text>
        <text x={SVG_W - PAD_X} y={AXIS_Y + 22} fontSize={10} fill="#52525b" fontFamily="monospace" textAnchor="middle">
          {Math.floor(totalTimeSeconds / 60)}:{String(totalTimeSeconds % 60).padStart(2, "0")}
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
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                  opacity={0.35}
                />
              )}
              <circle cx={x} cy={AXIS_Y} r={5} fill="none" stroke="#22c55e" strokeWidth={1} opacity={0.3} />
            </g>
          )
        })}

        {/* Player decision nodes */}
        {actionLog.map((entry, i) => {
          const x = timeToX(entry.executedAtSeconds, totalTimeSeconds)
          const color = QUALITY_COLOR[entry.quality] ?? "#71717a"
          const label = ACTION_LABELS[entry.actionId] ?? entry.actionId
          const time = formatMs(entry.responseTimeMs)

          return (
            <g key={`node-${entry.actionId}-${i}`}>
              {/* Action label above */}
              <text
                x={x}
                y={AXIS_Y - 24}
                fontSize={10}
                fill={color}
                fontFamily="monospace"
                textAnchor="middle"
                fontWeight="500"
              >
                {label}
              </text>

              {/* Connector tick */}
              <line x1={x} y1={AXIS_Y - 14} x2={x} y2={AXIS_Y - 8} stroke={color} strokeWidth={1} opacity={0.6} />

              {/* Node circle — 7px radius */}
              <circle cx={x} cy={AXIS_Y} r={7} fill={color} opacity={0.9} />

              {/* Response time below */}
              <text
                x={x}
                y={AXIS_Y + 22}
                fontSize={9}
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
      <div className="flex gap-4 mt-2 px-1" aria-label="Legend">
        {(["optimal", "acceptable", "premature"] as const).map((q) => (
          <span key={q} className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400">
            <span
              className="inline-block size-2.5 rounded-full"
              style={{ backgroundColor: QUALITY_COLOR[q] }}
              aria-hidden="true"
            />
            {q === "optimal" ? "Óptima" : q === "acceptable" ? "Aceptable" : "Prematura"}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-600">
          <span className="inline-block w-5 border-t-2 border-dashed border-green-500/40" aria-hidden="true" />
          camino óptimo
        </span>
      </div>
    </div>
  )
}
