// Deterministic attacker FSM for the Phase B spike.
// Implements the 6 operational + 2 terminal states from the GDD §9.
// Pure functions — no side effects, no randomness. Same state in → same state out.

import type {
  AttackerSeedConfig,
  AttackerState,
  AttackerResources,
  SpikeEdge,
  SpikeNode,
  AttackerActionId,
} from "@/types/spike"

// Resource costs per attacker action (GDD §10).
const STEALTH_COST: Record<AttackerActionId, number> = {
  "consent-grant": 0,
  "lateral-move": 5,
  collection: 5,
  exfiltration: 30,
  discovery: 20,
  evasion: 25,
}

export interface FSMContext {
  state: AttackerState
  resources: AttackerResources
  currentNodeId: string
  preferredPath: string[]
  alternativePaths: string[][]
  escalateActions: AttackerActionId[]
  nodes: SpikeNode[]
  edges: SpikeEdge[]
  /** how many ticks the player invested in investigation cards w/o any containment */
  defenderInvestigationStreak: number
  /** how many consecutive ticks the FSM tried to act and found nothing usable */
  failedDecideTicks: number
  /** edge currently being traversed (set during execute) */
  executionEdgeId: string | null
  /** seconds left until current execution completes */
  executionEtaSeconds: number
}

export interface FSMTickResult {
  next: FSMContext
  effects: FSMEffect[]
}

export type FSMEffect =
  | { kind: "transition"; to: AttackerState; reason: string }
  | { kind: "edge-traverse-start"; edgeId: string; etaSeconds: number; ttp: string }
  | { kind: "edge-traverse-complete"; edgeId: string; toNodeId: string }
  | { kind: "edge-traverse-blocked"; edgeId: string }
  | { kind: "stealth-spent"; amount: number; reason: string }
  | { kind: "threat-raised"; amount: number; reason: string }
  | { kind: "outcome-breach"; via: AttackerActionId }
  | { kind: "outcome-aborted"; reason: string }

export function buildInitialFSM(seed: AttackerSeedConfig, nodes: SpikeNode[], edges: SpikeEdge[]): FSMContext {
  return {
    state: "recon",
    resources: { ...seed.initialResources },
    currentNodeId: seed.initialNodeId,
    preferredPath: [...seed.preferredPath],
    alternativePaths: seed.alternativePaths.map((p) => [...p]),
    escalateActions: [...seed.escalateActions],
    nodes,
    edges,
    defenderInvestigationStreak: 0,
    failedDecideTicks: 0,
    executionEdgeId: null,
    executionEtaSeconds: 0,
  }
}

/**
 * Single tick of the FSM. Called every game-second.
 * The defender's actions feed in via `defenderInvestigationStreak`
 * and via mutations to the edge.blocked / node.contained state.
 */
export function tickFSM(ctx: FSMContext): FSMTickResult {
  const effects: FSMEffect[] = []
  const next: FSMContext = { ...ctx, resources: { ...ctx.resources } }

  // Initiative ticks down regardless of state.
  next.resources.initiative = Math.max(0, next.resources.initiative - 1)

  switch (ctx.state) {
    case "recon": {
      // Recon ends when initiative reaches 0 or naturally after a few seconds.
      if (next.resources.initiative === 0) {
        next.state = "decide"
        effects.push({ kind: "transition", to: "decide", reason: "initiative depleted" })
      }
      return { next, effects }
    }

    case "decide": {
      const decision = decideNextMove(next)
      if (decision.kind === "execute") {
        next.state = "execute"
        next.executionEdgeId = decision.edgeId
        next.executionEtaSeconds = decision.etaSeconds
        next.failedDecideTicks = 0
        effects.push({ kind: "transition", to: "execute", reason: decision.reason })
        effects.push({
          kind: "edge-traverse-start",
          edgeId: decision.edgeId,
          etaSeconds: decision.etaSeconds,
          ttp: decision.ttp,
        })
      } else if (decision.kind === "escalate") {
        next.state = "escalate"
        effects.push({ kind: "transition", to: "escalate", reason: decision.reason })
      } else if (decision.kind === "abort") {
        next.state = "abort"
        effects.push({ kind: "transition", to: "abort", reason: decision.reason })
      } else {
        // no usable option this tick
        next.failedDecideTicks += 1
        if (next.failedDecideTicks >= 3) {
          next.state = "abort"
          effects.push({ kind: "transition", to: "abort", reason: "3 failed decide ticks" })
        }
      }
      return { next, effects }
    }

    case "execute": {
      next.executionEtaSeconds = Math.max(0, next.executionEtaSeconds - 1)

      // Defender may have blocked the edge mid-traversal.
      const edge = next.edges.find((e) => e.id === next.executionEdgeId)
      if (!edge || edge.blocked) {
        effects.push({ kind: "edge-traverse-blocked", edgeId: next.executionEdgeId ?? "" })
        next.state = "pivot"
        next.executionEdgeId = null
        next.executionEtaSeconds = 0
        effects.push({ kind: "transition", to: "pivot", reason: "execution edge blocked" })
        return { next, effects }
      }

      if (next.executionEtaSeconds === 0) {
        // Successful traversal.
        const targetNode = next.nodes.find((n) => n.id === edge.to)
        if (targetNode) {
          next.currentNodeId = edge.to
        }
        const stealthCost = STEALTH_COST["lateral-move"]
        next.resources.stealth = Math.max(0, next.resources.stealth - stealthCost)
        next.resources.threatLevel = Math.min(100, next.resources.threatLevel + 15)
        next.resources.initiative = 10 // refresh initiative for next move
        effects.push({ kind: "edge-traverse-complete", edgeId: edge.id, toNodeId: edge.to })
        effects.push({ kind: "stealth-spent", amount: stealthCost, reason: "lateral movement" })
        effects.push({ kind: "threat-raised", amount: 15, reason: "node compromised" })

        // If the node we just reached is a high-value data node, the next decide
        // will likely choose exfiltration — unless blocked.
        next.executionEdgeId = null
        next.state = "decide"
        effects.push({ kind: "transition", to: "decide", reason: "traversal complete" })
      }
      return { next, effects }
    }

    case "pivot": {
      // Try alternative path.
      const alt = findFirstViableAlternative(next)
      if (alt) {
        next.preferredPath = alt
        next.state = "decide"
        next.resources.stealth = Math.max(0, next.resources.stealth - 8)
        effects.push({ kind: "stealth-spent", amount: 8, reason: "pivot maneuver" })
        effects.push({ kind: "transition", to: "decide", reason: "alternative path selected" })
      } else {
        // No alternatives → escalate or abort depending on threat level
        if (next.resources.threatLevel >= 70) {
          next.state = "escalate"
          effects.push({ kind: "transition", to: "escalate", reason: "no alternatives, threat high" })
        } else {
          next.state = "abort"
          effects.push({ kind: "transition", to: "abort", reason: "no alternatives, low threat" })
        }
      }
      return { next, effects }
    }

    case "escalate": {
      // Try to fire the first escalate action that has a viable target
      const action = next.escalateActions[0]
      if (!action) {
        next.state = "aborted"
        effects.push({ kind: "outcome-aborted", reason: "no escalate action available" })
        return { next, effects }
      }

      // Check if there's any data node reachable & not contained
      const reachableData = next.nodes.find(
        (n) => n.type === "data" && !n.contained && (n.compromised || n.id === next.currentNodeId)
      )
      if (reachableData) {
        next.state = "gameOver"
        effects.push({ kind: "outcome-breach", via: action })
      } else {
        next.state = "aborted"
        effects.push({ kind: "outcome-aborted", reason: "all data nodes contained" })
      }
      return { next, effects }
    }

    case "abort": {
      next.state = "aborted"
      effects.push({ kind: "outcome-aborted", reason: "attacker withdrew" })
      return { next, effects }
    }

    case "aborted":
    case "gameOver":
      return { next, effects }
  }
}

// ─── Priority rules (GDD §9) ─────────────────────────────────────────────────

interface ExecuteDecision {
  kind: "execute"
  edgeId: string
  etaSeconds: number
  reason: string
  ttp: string
}
interface EscalateDecision {
  kind: "escalate"
  reason: string
}
interface AbortDecision {
  kind: "abort"
  reason: string
}
interface IdleDecision {
  kind: "idle"
}
type Decision = ExecuteDecision | EscalateDecision | AbortDecision | IdleDecision

function decideNextMove(ctx: FSMContext): Decision {
  // Rule 4: threat_level >= 70 → escalate.
  if (ctx.resources.threatLevel >= 70) {
    // Only escalate if there's something worth escalating to (data node reachable).
    const anyDataLeft = ctx.nodes.some((n) => n.type === "data" && !n.contained)
    if (anyDataLeft) return { kind: "escalate", reason: "threat_level >= 70" }
  }

  // Rule 1+2: pick highest target_value path that is not blocked, tie-break by least defended.
  const candidatePath = pickBestPath(ctx)
  if (candidatePath) {
    const nextEdge = findNextEdgeAlongPath(ctx, candidatePath)
    if (nextEdge) {
      // Rule 3: defender > 3 turns Investigation w/o containment → accelerate (halve traversal cost).
      const accel = ctx.defenderInvestigationStreak > 3
      return {
        kind: "execute",
        edgeId: nextEdge.id,
        etaSeconds: accel ? Math.max(1, Math.floor(nextEdge.traversalCost / 2)) : nextEdge.traversalCost,
        ttp: nextEdge.ttp,
        reason: accel ? "highest-value path (accelerated)" : "highest-value path",
      }
    }
  }

  // Rule 5: 3 failed ticks handled by caller (fsm tick).
  return { kind: "idle" }
}

function pickBestPath(ctx: FSMContext): string[] | null {
  const paths = [ctx.preferredPath, ...ctx.alternativePaths]
  // viable = there's still at least one unblocked, untraversed edge along the path
  const viable = paths.filter((p) => pathHasUsableNextEdge(ctx, p))
  if (viable.length === 0) return null
  // Sort by terminal node target_value (descending).
  viable.sort((a, b) => terminalValue(ctx, b) - terminalValue(ctx, a))
  return viable[0] ?? null
}

function pathHasUsableNextEdge(ctx: FSMContext, path: string[]): boolean {
  return findNextEdgeAlongPath(ctx, path) !== null
}

function findNextEdgeAlongPath(ctx: FSMContext, path: string[]): SpikeEdge | null {
  // Find the current node's index in this path, then look for the next edge
  const idx = path.indexOf(ctx.currentNodeId)
  if (idx === -1 || idx === path.length - 1) return null
  const fromId = path[idx]
  const toId = path[idx + 1]
  if (!fromId || !toId) return null
  const edge = ctx.edges.find((e) => e.from === fromId && e.to === toId)
  if (!edge) return null
  if (edge.blocked) return null
  return edge
}

function terminalValue(ctx: FSMContext, path: string[]): number {
  const last = path[path.length - 1]
  if (!last) return 0
  const node = ctx.nodes.find((n) => n.id === last)
  return node?.targetValue ?? 0
}

function findFirstViableAlternative(ctx: FSMContext): string[] | null {
  for (const alt of ctx.alternativePaths) {
    if (pathHasUsableNextEdge(ctx, alt)) return alt
  }
  return null
}

// ─── Visibility helper ───────────────────────────────────────────────────────

/** When stealth hits 0, all discovered nodes/edges escalate to monitored/confirmed. */
export function applyStealthCollapse(nodes: SpikeNode[], edges: SpikeEdge[]): { nodes: SpikeNode[]; edges: SpikeEdge[] } {
  return {
    nodes: nodes.map((n) =>
      n.visibility === "discovered" || n.visibility === "analyzed"
        ? { ...n, visibility: "monitored" }
        : n
    ),
    edges: edges.map((e) =>
      e.visibility === "inferred" ? { ...e, visibility: "confirmed" } : e
    ),
  }
}
