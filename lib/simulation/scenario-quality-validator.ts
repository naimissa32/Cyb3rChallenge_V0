/**
 * Scenario Quality Validator
 *
 * Post-generation validation that checks structural quality of scenarios.
 * Runs synchronously after parsing — no LLM call needed.
 *
 * Returns a list of warnings (non-fatal) and errors (scenario may be broken).
 */

import type { Scenario, ActionId, Effect } from "@/types/simulation"

export interface QualityIssue {
  level: "warning" | "error"
  code: string
  message: string
}

/**
 * Validate scenario quality. Returns issues found.
 * Empty array means the scenario passes all checks.
 */
export function validateScenarioQuality(
  scenario: Scenario,
  seniority?: "junior" | "ssr" | "sr" | "expert"
): QualityIssue[] {
  const issues: QualityIssue[] = []

  // 1. Check that all action IDs are unique
  const actionIds = scenario.actions.map((a) => a.id)
  const uniqueIds = new Set(actionIds)
  if (uniqueIds.size !== actionIds.length) {
    issues.push({ level: "error", code: "DUPLICATE_ACTION_IDS", message: "Duplicate action IDs found" })
  }

  // 2. Check that optimalSequence contains valid action IDs
  if (scenario.optimalSequence) {
    for (const id of scenario.optimalSequence) {
      if (!uniqueIds.has(id)) {
        issues.push({ level: "error", code: "INVALID_OPTIMAL_SEQ", message: `optimalSequence contains unknown action: ${id}` })
      }
    }
  }

  // 3. Check action effects reference valid node/edge IDs
  const nodeIds = new Set(scenario.nodes.map((n) => n.id))
  const edgeIds = new Set(scenario.edges.map((e) => e.id))

  for (const [actionId, effects] of Object.entries(scenario.actionEffects)) {
    for (const effect of effects) {
      if (effect.type === "node-state" && !nodeIds.has(effect.nodeId)) {
        issues.push({
          level: "error",
          code: "INVALID_NODE_REF",
          message: `Action ${actionId} references unknown node: ${effect.nodeId}`,
        })
      }
      if (effect.type === "edge-state" && !edgeIds.has(effect.edgeId)) {
        issues.push({
          level: "error",
          code: "INVALID_EDGE_REF",
          message: `Action ${actionId} references unknown edge: ${effect.edgeId}`,
        })
      }
    }
  }

  // 4. Check decision point diversity — at each unlock moment, are multiple actions available?
  const decisionPoints = countDecisionPoints(scenario)
  if (scenario.difficulty !== "easy" && decisionPoints < 2) {
    issues.push({
      level: "warning",
      code: "FEW_DECISION_POINTS",
      message: `Only ${decisionPoints} decision points with 2+ options (expected 2+ for ${scenario.difficulty})`,
    })
  }

  // 5. Check that every action present in scenario.actions has at least 1 score effect
  // Skip actionEffects entries for actions not in this difficulty's action list (e.g. Easy excludes map-attack)
  const scenarioActionIds = new Set(scenario.actions.map((a) => a.id))
  for (const [actionId, effects] of Object.entries(scenario.actionEffects)) {
    if (actionId === "status") continue
    if (!scenarioActionIds.has(actionId as ActionId)) continue  // not in this challenge's action set
    const hasScore = effects.some((e) => e.type === "score")
    if (!hasScore) {
      issues.push({
        level: "warning",
        code: "NO_SCORE_EFFECT",
        message: `Action ${actionId} has no score effect`,
      })
    }
  }

  // 6. Check game-over exists
  const hasGameOver = Object.values(scenario.actionEffects).some((effects) =>
    effects.some((e) => e.type === "game-over" && e.reason === "success")
  )
  if (!hasGameOver) {
    issues.push({ level: "error", code: "NO_GAME_OVER", message: "No game-over success condition found" })
  }

  // 7. Check all locked actions are reachable via unlock-action effects
  const reachable = new Set<ActionId>()
  for (const action of scenario.actions) {
    if (action.state === "available" || action.state === "recommended") {
      reachable.add(action.id)
    }
  }
  for (const effects of Object.values(scenario.actionEffects)) {
    for (const e of effects) {
      if (e.type === "unlock-action") reachable.add(e.actionId)
    }
  }
  for (const action of scenario.actions) {
    if (action.state === "locked" && !reachable.has(action.id) && action.id !== "status") {
      issues.push({
        level: "error",
        code: "UNREACHABLE_ACTION",
        message: `Action ${action.id} is locked and no unlock-action effect reaches it`,
      })
    }
  }

  // 8. Check terminal output exists for all non-status actions
  for (const action of scenario.actions) {
    if (action.id === "status") continue
    if (!action.terminalOutput || action.terminalOutput.length === 0) {
      issues.push({
        level: "warning",
        code: "NO_TERMINAL_OUTPUT",
        message: `Action ${action.id} has no terminal output`,
      })
    }
  }

  // 9. Check challengeDesign is present
  if (!scenario.challengeDesign) {
    issues.push({
      level: "error",
      code: "MISSING_CHALLENGE_DESIGN",
      message: "challengeDesign is missing — likely JSON was truncated. Increase max_tokens or retry.",
    })
  } else {
    // 9a. Check trapMap has the correct count for the difficulty
    const trapCount = Object.keys(scenario.challengeDesign.trapMap).length
    const minTraps = scenario.difficulty === "easy" ? 1 : 2
    if (trapCount < minTraps) {
      issues.push({
        level: "error",
        code: "INSUFFICIENT_TRAPS",
        message: `trapMap has ${trapCount} traps, expected at least ${minTraps} for ${scenario.difficulty}`,
      })
    }
  }

  // 10. Seniority-specific checks (only when seniority is available)
  if (seniority) {
    // 10a. initialChat count by seniority
    const chatCount = scenario.initialChat?.length ?? 0
    const minChat = seniority === "junior" ? 4 : seniority === "expert" ? 1 : 2
    if (chatCount < minChat) {
      issues.push({
        level: "warning",
        code: "INSUFFICIENT_INITIAL_CHAT",
        message: `initialChat has ${chatCount} messages, expected at least ${minChat} for seniority=${seniority}`,
      })
    }

    // 10b. terminal output line count for junior (must be 4)
    if (seniority === "junior") {
      for (const action of scenario.actions) {
        if (action.id === "status") continue
        const lines = action.terminalOutput?.length ?? 0
        if (lines < 4) {
          issues.push({
            level: "warning",
            code: "TERMINAL_LINES_JUNIOR",
            message: `Action ${action.id} has ${lines} terminal lines, Junior requires 4`,
          })
        }
      }

      // 10c. artifacts visibleOnStart count for junior (must be 2+)
      const visibleArtifacts = scenario.artifacts?.filter((a) => a.visibleOnStart).length ?? 0
      if (visibleArtifacts < 2) {
        issues.push({
          level: "warning",
          code: "ARTIFACTS_VISIBILITY_JUNIOR",
          message: `Junior requires 2+ artifacts with visibleOnStart:true, found ${visibleArtifacts}`,
        })
      }
    }
  }

  return issues
}

/**
 * Count how many decision points have 2+ actions available simultaneously.
 * Simulates the unlock chain to find branching moments.
 */
function countDecisionPoints(scenario: Scenario): number {
  // Simulate the unlock chain
  const actionStates = new Map<ActionId, string>()
  for (const a of scenario.actions) {
    actionStates.set(a.id, a.state)
  }

  let decisionPoints = 0

  // Count initial available
  const initialAvailable = scenario.actions.filter(
    (a) => a.state === "available" || a.state === "recommended"
  )
  if (initialAvailable.length >= 2) decisionPoints++

  // Simulate executing actions in optimal sequence
  const sequence = scenario.optimalSequence ?? []
  for (const actionId of sequence) {
    // Execute this action
    actionStates.set(actionId, "executed")

    // Apply unlock effects
    const effects: Effect[] = scenario.actionEffects[actionId] ?? []
    for (const e of effects) {
      if (e.type === "unlock-action") {
        const current = actionStates.get(e.actionId)
        if (current === "locked") {
          actionStates.set(e.actionId, "available")
        }
      }
    }

    // Count available actions after this execution
    const available = Array.from(actionStates.entries()).filter(
      ([, state]) => state === "available" || state === "recommended"
    )
    if (available.length >= 2) decisionPoints++
  }

  return decisionPoints
}
