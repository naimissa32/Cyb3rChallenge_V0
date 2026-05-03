/**
 * Scenario Quality Validator
 *
 * Post-generation validation that checks structural quality of scenarios.
 * Runs synchronously after parsing — no LLM call needed.
 *
 * Returns a list of warnings (non-fatal) and errors (scenario may be broken).
 */

import type { Scenario, ActionId, Effect, TrapArchetype } from "@/types/simulation"
import type { NistMappingEntry } from "@/types/mitre-nist"

export interface QualityIssue {
  level: "warning" | "error"
  code: string
  message: string
}

/**
 * NIST phase → ActionId mapping.
 * Formalizes the implicit mapping already present in the 11 ActionIds.
 * Used by validateNistPhaseConstraints to detect phase ordering violations.
 */
const ACTION_NIST_PHASE: Record<ActionId, "detection" | "containment" | "eradication" | "recovery" | "post-incident" | "auxiliary"> = {
  "assess-alert":       "detection",
  "collect-evidence":   "detection",
  "analyze-indicators": "detection",
  "map-attack":         "detection",
  "assess-impact":      "detection",
  "contain-primary":    "containment",
  "contain-secondary":  "containment",
  "eradicate-root":     "eradication",
  "verify-recover":     "recovery",
  "document-findings":  "post-incident",
  "status":             "auxiliary",
}

const NIST_PHASE_ORDER = ["detection", "containment", "eradication", "recovery", "post-incident"] as const

/**
 * Validate scenario quality. Returns issues found.
 * Empty array means the scenario passes all checks.
 *
 * @param scenario  - The generated scenario to validate
 * @param seniority - Optional: enables seniority-specific checks
 * @param nistMapping - Optional: when present, validates MITRE+NIST constraints (4 additional checks)
 */
export function validateScenarioQuality(
  scenario: Scenario,
  seniority?: "junior" | "ssr" | "sr" | "expert",
  nistMapping?: NistMappingEntry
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

  // 4. Check minimum options at every step — player must NEVER drop below minimum
  //    Easy allows 1 (linear, guided); Medium/Hard require ≥2 at all times
  const minOptions = checkMinOptionsThroughout(scenario)
  const requiredMin = scenario.difficulty === "easy" ? 1 : 2
  if (minOptions < requiredMin) {
    issues.push({
      level: "error",
      code: "MIN_OPTIONS_THROUGHOUT",
      message: `Player dropped to ${minOptions} option(s) at some step — minimum is ${requiredMin} for ${scenario.difficulty}. Check unlock chain in actionEffects.`,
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
    const cd = scenario.challengeDesign

    // 9a. Check trapMap has the correct count for the difficulty
    // Warning (not error): a scenario without traps is still playable — the trap system simply
    // doesn't fire. Blocking generation is a worse UX than a trap-free scenario.
    const trapCount = Object.keys(cd.trapMap ?? {}).length
    const minTraps = scenario.difficulty === "easy" ? 1 : 2
    if (trapCount < minTraps) {
      issues.push({
        level: "warning",
        code: "INSUFFICIENT_TRAPS",
        message: `trapMap has ${trapCount} traps, expected at least ${minTraps} for ${scenario.difficulty}`,
      })
    }

    // 9b. Check attackerProfile is present and valid
    const validProfiles = ["smash-and-grab", "apt-persistent", "insider", "ransomware-staged", "supply-chain"]
    if (!cd.attackerProfile) {
      issues.push({
        level: "error",
        code: "MISSING_ATTACKER_PROFILE",
        message: "challengeDesign.attackerProfile is missing — required for all challenges",
      })
    } else if (!validProfiles.includes(cd.attackerProfile)) {
      issues.push({
        level: "error",
        code: "INVALID_ATTACKER_PROFILE",
        message: `attackerProfile "${cd.attackerProfile}" is not one of: ${validProfiles.join(", ")}`,
      })
    }

    // 9c. Check debriefNarrative is present with required fields
    if (!cd.debriefNarrative) {
      issues.push({
        level: "error",
        code: "MISSING_DEBRIEF_NARRATIVE",
        message: "challengeDesign.debriefNarrative is missing — required for all challenges",
      })
    } else {
      const dn = cd.debriefNarrative
      const missingFields = (["outcome", "headline", "alternativePath"] as const).filter(
        (k) => !dn[k]
      )
      if (missingFields.length > 0) {
        issues.push({
          level: "error",
          code: "INCOMPLETE_DEBRIEF_NARRATIVE",
          message: `debriefNarrative missing required fields: ${missingFields.join(", ")}`,
        })
      }
      if (!dn.missedEvidence || dn.missedEvidence.length === 0) {
        issues.push({
          level: "warning",
          code: "EMPTY_MISSED_EVIDENCE",
          message: "debriefNarrative.missedEvidence is empty — add 1–3 items for educational value",
        })
      }
    }

    // 9d. Check pivotMoment for medium/hard (strongly expected, warning if absent)
    if (scenario.difficulty !== "easy" && !cd.pivotMoment) {
      issues.push({
        level: "warning",
        code: "MISSING_PIVOT_MOMENT",
        message: `challengeDesign.pivotMoment not found for ${scenario.difficulty} — reduces engagement and replayability`,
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

  // 11. Check tradeoff field on all non-status actions
  for (const action of scenario.actions) {
    if (action.id === "status") continue
    if (!action.tradeoff) {
      issues.push({
        level: "warning",
        code: "MISSING_TRADEOFF",
        message: `Action ${action.id} is missing tradeoff — benefit/cost/optimalWhen are needed for decision quality feedback`,
      })
    }
  }

  // MITRE+NIST checks (only when nistMapping is provided — graceful degradation)
  if (nistMapping) {
    issues.push(...validateNistPhaseConstraints(scenario, nistMapping))
  }

  return issues
}

/**
 * Simulate the unlock chain and return the minimum number of available options
 * the player ever has at any step (excluding 'status' which is always a utility).
 *
 * This replaces countDecisionPoints — instead of counting "good" moments,
 * we detect the worst moment. If minimum ever drops below requiredMin → error.
 */
function checkMinOptionsThroughout(scenario: Scenario): number {
  const actionStates = new Map<ActionId, string>()
  for (const a of scenario.actions) {
    actionStates.set(a.id, a.state)
  }

  const countAvailable = (): number =>
    Array.from(actionStates.entries()).filter(
      ([id, state]) =>
        id !== "status" &&
        (state === "available" || state === "recommended")
    ).length

  let minimum = countAvailable()

  const sequence = scenario.optimalSequence ?? []
  for (const actionId of sequence) {
    if (actionId === "status") continue
    // Stop counting after document-findings (game-over fires, no next step)
    if (actionId === "document-findings") break

    actionStates.set(actionId, "executed")

    const effects: Effect[] = scenario.actionEffects[actionId] ?? []
    for (const e of effects) {
      if (e.type === "unlock-action") {
        if (actionStates.get(e.actionId) === "locked") {
          actionStates.set(e.actionId, "available")
        }
      }
    }

    minimum = Math.min(minimum, countAvailable())
  }

  return minimum
}

// ─── MITRE + NIST Phase Validation ───────────────────────────────────────────

/**
 * Validates that the scenario satisfies the MITRE+NIST constraints defined
 * in the NistMappingEntry. Only called when nistMapping is provided.
 *
 * Four checks:
 * M1. MISSING_REQUIRED_ARTIFACT (error) — required artifact by kind+keyTerms not found
 * M2. NIST_PHASE_SEQUENCE_VIOLATION (error) — optimalSequence violates NIST phase order
 * M3. CANONICAL_TRAP_MISSING (warning) — none of canonical trap archetypes appear in trapMap
 * M4. INDICATOR_NOT_IN_ARTIFACTS (warning) — no key indicator found in artifacts or terminal output
 */
function validateNistPhaseConstraints(
  scenario: Scenario,
  nistMapping: NistMappingEntry
): QualityIssue[] {
  const issues: QualityIssue[] = []
  const techniqueLabel = `${nistMapping.techniqueId} (${nistMapping.techniqueName})`

  // M1 — Required artifacts must be present
  for (const required of nistMapping.requiredArtifacts) {
    const found = scenario.artifacts.some((artifact) => {
      const kindMatch = artifact.kind === required.kind
      const contentMatch = required.keyTerms.some((term) =>
        artifact.content.toLowerCase().includes(term.toLowerCase())
      )
      return kindMatch && contentMatch
    })

    if (!found) {
      issues.push({
        level: "error",
        code: "MISSING_REQUIRED_ARTIFACT",
        message: `${techniqueLabel}: required artifact [kind: ${required.kind}] with key terms [${required.keyTerms.slice(0, 4).join(", ")}] not found. Expected: ${required.description}`,
      })
    }
  }

  // M2 — optimalSequence must follow NIST phase order (no phase regression)
  const seq = (scenario.optimalSequence ?? []).filter((id) => id !== "status")
  let maxPhaseIdx = -1

  for (const actionId of seq) {
    const phase = ACTION_NIST_PHASE[actionId]
    if (!phase || phase === "auxiliary") continue

    const phaseIdx = NIST_PHASE_ORDER.indexOf(phase as typeof NIST_PHASE_ORDER[number])
    if (phaseIdx < maxPhaseIdx) {
      issues.push({
        level: "error",
        code: "NIST_PHASE_SEQUENCE_VIOLATION",
        message: `${techniqueLabel}: optimalSequence has "${actionId}" (phase: ${phase}) after a later phase (${NIST_PHASE_ORDER[maxPhaseIdx]}) — violates NIST IR phase ordering`,
      })
      break
    }
    maxPhaseIdx = Math.max(maxPhaseIdx, phaseIdx)
  }

  // M3 — At least 1 canonical trap archetype must appear in trapMap (warning)
  const trapMap = scenario.challengeDesign?.trapMap ?? {}
  const usedArchetypes = new Set<TrapArchetype>(
    Object.values(trapMap)
      .map((t) => t?.archetype)
      .filter((a): a is TrapArchetype => Boolean(a))
  )

  const phaseKeys = ["detection", "containment", "eradication", "recovery", "postIncident"] as const
  const canonicalArchetypes = new Set<TrapArchetype>()
  for (const phase of phaseKeys) {
    const constraints = nistMapping.nistPhaseConstraints[phase]
    if (!constraints) continue
    for (const trap of constraints.canonicalTraps) {
      canonicalArchetypes.add(trap.archetype)
    }
  }

  if (canonicalArchetypes.size > 0) {
    const hasAnyCanonical = [...canonicalArchetypes].some((a) => usedArchetypes.has(a))
    if (!hasAnyCanonical) {
      issues.push({
        level: "warning",
        code: "CANONICAL_TRAP_MISSING",
        message: `${techniqueLabel}: none of the canonical trap archetypes [${[...canonicalArchetypes].join(", ")}] appear in trapMap — generated traps may not align with expected cognitive biases for this technique`,
      })
    }
  }

  // M4 — At least 1 key indicator must appear in artifacts or terminal output (warning)
  if (nistMapping.keyIndicators.length > 0) {
    const artifactContent = scenario.artifacts
      .map((a) => a.content.toLowerCase())
      .join(" ")

    const terminalContent = scenario.actions
      .flatMap((a) => (a.terminalOutput ?? []).map((t) => t.text.toLowerCase()))
      .join(" ")

    const allContent = artifactContent + " " + terminalContent

    const anyIndicatorFound = nistMapping.keyIndicators.some((indicator) =>
      indicator.terms.some((term) => allContent.includes(term.toLowerCase()))
    )

    if (!anyIndicatorFound) {
      const indicatorNames = nistMapping.keyIndicators.map((i) => i.name).join(", ")
      issues.push({
        level: "warning",
        code: "INDICATOR_NOT_IN_ARTIFACTS",
        message: `${techniqueLabel}: none of the key indicators [${indicatorNames}] found in artifacts or terminal output — scenario may lack technique-specific evidence`,
      })
    }
  }

  return issues
}
