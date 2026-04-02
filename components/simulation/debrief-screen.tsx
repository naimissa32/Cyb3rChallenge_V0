"use client"

// 1. React/Next.js imports
import { useCallback } from "react"
import { useRouter } from "next/navigation"
import type React from "react"

// 2. Third-party
import { toast } from "sonner"

// 3. Internal
import { useSimulationStore } from "@/store/simulation-store"
import { cn } from "@/lib/utils"
import type { NodeState, ScoreEntry } from "@/types/simulation"

// ─── Types ────────────────────────────────────────────────────────────────────

interface DebriefNode {
  id: string
  label: string
}

interface LearningPoint {
  number: number
  title: string
  description: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_SCORE = 800

// Max nodes to show in the attack path SVG
const MAX_ATTACK_PATH_NODES = 5

// Human-readable state labels for the legend
const STATE_LABELS: Partial<Record<NodeState, string>> = {
  compromised: "compromised",
  contained:   "contained",
  suspicious:  "suspicious",
  safe:        "safe",
  unknown:     "unknown",
}

// ─── Node color helpers ───────────────────────────────────────────────────────

function getNodeStrokeColor(state: NodeState): string {
  switch (state) {
    case "compromised":
      return "#f87171"
    case "contained":
      return "#4ade80"
    case "suspicious":
      return "#fbbf24"
    default:
      return "#52525b"
  }
}

function getNodeTextFill(state: NodeState): string {
  switch (state) {
    case "compromised":
      return "#f87171"
    case "contained":
      return "#4ade80"
    case "suspicious":
      return "#fbbf24"
    default:
      return "#52525b"
  }
}

function getNodeTextClass(state: NodeState): string {
  switch (state) {
    case "compromised":
      return "text-red-400"
    case "contained":
      return "text-green-400"
    case "suspicious":
      return "text-amber-400"
    default:
      return "text-zinc-500"
  }
}

function shouldShowCheck(state: NodeState): boolean {
  return state === "contained" || state === "safe"
}

// ─── Title renderer ───────────────────────────────────────────────────────────

function renderTitle(title: string): React.ReactNode {
  const keyword = "Compromise"
  const idx = title.indexOf(keyword)
  if (idx === -1) return <span>{title}</span>

  return (
    <>
      <span>{title.slice(0, idx)}</span>
      <span className="text-green-400">{keyword}</span>
      <span>{title.slice(idx + keyword.length)}</span>
    </>
  )
}

// ─── Attack Path SVG ──────────────────────────────────────────────────────────

interface AttackPathProps {
  nodes: DebriefNode[]
  nodeStates: Record<string, NodeState>
}

function AttackPathSvg({ nodes, nodeStates }: AttackPathProps): React.ReactElement {
  const nodeWidth = 72
  const nodeHeight = 40
  const arrowGap = 32
  const totalNodes = nodes.length
  const svgWidth = totalNodes * nodeWidth + (totalNodes - 1) * arrowGap
  const svgHeight = 80
  const centerY = svgHeight / 2

  const hasUncontained = nodes.some((n) => nodeStates[n.id] === "compromised")

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        width={svgWidth}
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        aria-label="Attack path diagram"
        role="img"
        className="overflow-visible"
      >
        {nodes.map((node, i) => {
          const x = i * (nodeWidth + arrowGap)
          const state = nodeStates[node.id] ?? "unknown"
          const strokeColor = getNodeStrokeColor(state)
          const textFill = getNodeTextFill(state)
          const showCheck = shouldShowCheck(state)

          return (
            <g key={node.id}>
              {/* Arrow between nodes */}
              {i > 0 && (
                <g>
                  <line
                    x1={x - arrowGap}
                    y1={centerY}
                    x2={x - 4}
                    y2={centerY}
                    stroke="rgba(255,255,255,0.15)"
                    strokeWidth={1.5}
                  />
                  <polygon
                    points={`${x - 4},${centerY - 4} ${x + 2},${centerY} ${x - 4},${centerY + 4}`}
                    fill="rgba(255,255,255,0.15)"
                  />
                </g>
              )}

              {/* Node rect */}
              <rect
                x={x}
                y={centerY - nodeHeight / 2}
                width={nodeWidth}
                height={nodeHeight}
                rx={4}
                fill="rgba(13,13,15,0.9)"
                stroke={strokeColor}
                strokeWidth={1.5}
                strokeOpacity={0.7}
              />

              {/* Node label — truncated to fit */}
              <text
                x={x + nodeWidth / 2}
                y={centerY + 1}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={textFill}
                fontSize={10}
                fontFamily="monospace"
                fontWeight={600}
              >
                {node.label.length > 8 ? node.label.slice(0, 7) + "…" : node.label}
              </text>

              {/* Check mark for contained/safe */}
              {showCheck && (
                <text
                  x={x + nodeWidth - 6}
                  y={centerY - nodeHeight / 2 + 8}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#4ade80"
                  fontSize={9}
                  fontFamily="monospace"
                >
                  ✓
                </text>
              )}
            </g>
          )
        })}
      </svg>

      {hasUncontained && (
        <p className="font-mono text-xs text-red-400 tracking-widest uppercase animate-pulse">
          ⚠ NODO NO CONTENIDO
        </p>
      )}
    </div>
  )
}

// ─── Score Breakdown ──────────────────────────────────────────────────────────

interface ScoreBreakdownProps {
  scoreLog: ScoreEntry[]
}

function ScoreBreakdown({ scoreLog }: ScoreBreakdownProps): React.ReactElement {
  const positives = scoreLog.filter((e) => e.delta > 0)
  const negatives = scoreLog.filter((e) => e.delta < 0)

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      <div className="flex flex-col gap-2">
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase mb-1">
          Acciones positivas
        </p>
        {positives.length === 0 ? (
          <p className="font-mono text-xs text-zinc-600 italic">
            Sin acciones positivas registradas
          </p>
        ) : (
          positives.map((entry, i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <span className="font-sans text-sm text-zinc-300 truncate">{entry.label}</span>
              <span className="font-mono text-sm text-green-400 flex-shrink-0">+{entry.delta}</span>
            </div>
          ))
        )}
      </div>

      <div className="flex flex-col gap-2">
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase mb-1">
          Penalizaciones
        </p>
        {negatives.length === 0 ? (
          <p className="font-mono text-xs text-zinc-600 italic">Sin penalizaciones</p>
        ) : (
          negatives.map((entry, i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <span className="font-sans text-sm text-zinc-300 truncate">{entry.label}</span>
              <span className="font-mono text-sm text-red-400 flex-shrink-0">{entry.delta}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function DebriefScreen(): React.ReactElement {
  const router = useRouter()
  const scenario = useSimulationStore((s) => s.scenario)
  const setScenario = useSimulationStore((s) => s.setScenario)
  const score = useSimulationStore((s) => s.score)
  const scoreLog = useSimulationStore((s) => s.scoreLog)
  const nodeStates = useSimulationStore((s) => s.nodeStates)
  const isGameOver = useSimulationStore((s) => s.isGameOver)
  const gameOverReason = useSimulationStore((s) => s.gameOverReason)
  const resetSimulation = useSimulationStore((s) => s.resetSimulation)

  const isFailed = isGameOver && gameOverReason !== null && gameOverReason !== "success"
  const title = scenario?.title ?? "AWS IAM Compromise"

  // Build attack path from scenario nodes (skip "hidden" ones, cap to MAX_ATTACK_PATH_NODES)
  // Order: attacker first, then by kind priority, exclude fully hidden nodes
  const attackPathNodes: DebriefNode[] = (() => {
    if (!scenario) return []
    const kindOrder = ["attacker", "identity", "compute", "role", "data", "unknown"]
    const sorted = [...scenario.nodes].sort((a, b) => {
      const ai = kindOrder.indexOf(a.kind)
      const bi = kindOrder.indexOf(b.kind)
      return ai - bi
    })
    return sorted
      .filter((n) => (nodeStates[n.id] ?? n.state) !== "hidden")
      .slice(0, MAX_ATTACK_PATH_NODES)
      .map((n) => ({ id: n.id, label: n.label }))
  })()

  // Derive learning points from scenario objectives (dynamic fallback)
  const learningPoints: LearningPoint[] = scenario?.objectives
    ? scenario.objectives.slice(0, 3).map((obj, i) => ({
        number: i + 1,
        title: obj,
        description: "",
      }))
    : []

  const handleReplay = useCallback(() => {
    if (!scenario) return
    const scenarioSnapshot = scenario
    resetSimulation()
    setScenario(scenarioSnapshot)
    router.push(`/simulation/${scenarioSnapshot.id}/brief`)
  }, [scenario, resetSimulation, setScenario, router])

  const handleNextScenario = useCallback(() => {
    toast.info("Próximo escenario disponible en B2.")
  }, [])

  return (
    <div
      className="min-h-screen w-full bg-[#060608] overflow-y-auto"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 90% 10%, rgba(34,197,94,0.06) 0%, transparent 50%)",
      }}
    >
      <div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-8">

        {/* Header */}
        <header className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <p className="font-mono text-sm text-zinc-500 tracking-widest uppercase">
                Incident Debrief
              </p>
              <h1 className="font-mono text-3xl font-bold text-zinc-100 leading-tight">
                {renderTitle(title)}
              </h1>
            </div>

            <div className="flex flex-col items-end flex-shrink-0">
              <span className="font-mono text-4xl font-bold text-green-400 leading-none">
                {score}
              </span>
              <span className="font-mono text-sm text-zinc-500">/ {MAX_SCORE}</span>
            </div>
          </div>

          {isFailed ? (
            <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-sm bg-red-500/10 border border-red-500/30 font-mono text-xs text-red-400 tracking-widest uppercase">
              FAILED ✗
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-sm bg-green-500/10 border border-green-500/30 font-mono text-xs text-green-400 tracking-widest uppercase">
              CONTENIDO ✓
            </span>
          )}

          {isFailed && gameOverReason && (
            <p className="font-sans text-sm text-red-400/80 mt-1">{gameOverReason}</p>
          )}
        </header>

        {/* Attack Path */}
        <section
          className="bg-[#0d0d0f] border border-white/5 rounded-sm p-6 flex flex-col gap-4"
          aria-labelledby="attack-path-heading"
        >
          <h2
            id="attack-path-heading"
            className="font-mono text-xs text-zinc-500 tracking-widest uppercase"
          >
            Attack Path
          </h2>
          {attackPathNodes.length > 0 ? (
            <>
              <div className="flex items-center justify-center py-2 overflow-x-auto">
                <AttackPathSvg nodes={attackPathNodes} nodeStates={nodeStates} />
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 justify-center">
                {attackPathNodes.map((node) => {
                  const state = nodeStates[node.id] ?? "unknown"
                  const stateLabel = STATE_LABELS[state] ?? state
                  return (
                    <div key={node.id} className="flex items-center gap-1.5">
                      <span className={cn("font-mono text-xs", getNodeTextClass(state))}>
                        {node.label}
                      </span>
                      <span className="font-mono text-xs text-zinc-600">{stateLabel}</span>
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <p className="font-mono text-xs text-zinc-600 italic text-center py-4">
              No se detectaron nodos durante la simulación.
            </p>
          )}
        </section>

        {/* Score Breakdown */}
        <section
          className="bg-[#0d0d0f] border border-white/5 rounded-sm p-6 flex flex-col gap-4"
          aria-labelledby="score-breakdown-heading"
        >
          <h2
            id="score-breakdown-heading"
            className="font-mono text-xs text-zinc-500 tracking-widest uppercase"
          >
            Score Breakdown
          </h2>
          {scoreLog.length === 0 ? (
            <p className="font-mono text-xs text-zinc-600 italic">
              No se registraron acciones durante la simulación.
            </p>
          ) : (
            <ScoreBreakdown scoreLog={scoreLog} />
          )}
        </section>

        {/* Learning Points */}
        {learningPoints.length > 0 && (
          <section className="flex flex-col gap-4" aria-labelledby="learning-points-heading">
            <h2
              id="learning-points-heading"
              className="font-mono text-xs text-zinc-500 tracking-widest uppercase"
            >
              Learning Points
            </h2>
            <div className="flex flex-col gap-3">
              {learningPoints.map((point) => (
                <div
                  key={point.number}
                  className="bg-[#0d0d0f] border border-white/5 border-l-2 border-l-green-500/50 rounded-sm p-5 flex gap-4"
                >
                  <span className="font-mono text-sm text-green-400 flex-shrink-0 w-5 pt-px">
                    {point.number}.
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <p className="font-mono text-sm font-bold text-zinc-200">{point.title}</p>
                    {point.description && (
                      <p className="font-sans text-sm text-zinc-400 leading-relaxed">
                        {point.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CTAs */}
        <footer className="flex items-center gap-4 pt-2 pb-4">
          <button
            type="button"
            onClick={handleReplay}
            className={cn(
              "inline-flex items-center gap-2 px-6 py-2.5",
              "font-mono text-sm text-green-400",
              "border border-green-500/40 rounded-sm",
              "bg-green-500/5",
              "transition-all duration-200",
              "hover:bg-green-500/10 hover:border-green-500/70",
              "hover:shadow-[0_0_16px_rgba(34,197,94,0.15)]",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-green-500/50"
            )}
          >
            ↺ Jugar de nuevo
          </button>

          <button
            type="button"
            onClick={handleNextScenario}
            disabled
            title="Próximamente"
            aria-disabled="true"
            className={cn(
              "inline-flex items-center gap-2 px-6 py-2.5",
              "font-mono text-sm text-zinc-600",
              "border border-white/5 rounded-sm",
              "bg-zinc-900/50",
              "cursor-not-allowed",
              "transition-colors duration-200"
            )}
          >
            Próximo escenario →
          </button>
        </footer>
      </div>
    </div>
  )
}
