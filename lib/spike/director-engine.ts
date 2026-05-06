// Pure functions that derive the "Director" state from the runtime game state.
// Three responsibilities:
//   1. PhaseEngine  → which phase of the IR are we in, and what's the objective?
//   2. HintEngine   → which card and target should pulse as "next suggested step"?
//   3. MentorEngine → given the last action, what should the Security Lead say next?
//
// All deterministic. Same state in → same Director output. No randomness.

import type {
  SpikeCardId,
  SpikeDecisionLog,
  SpikeGameState,
  SpikeNode,
  SpikeEdge,
} from "@/types/spike"

// ─── Phases ──────────────────────────────────────────────────────────────────

export type IncidentPhase = "detection" | "investigation" | "containment" | "closure"

export interface PhaseSpec {
  id: IncidentPhase
  index: number              // 1..4
  label: string
  objective: string
  tip: string
  /** card the player is most likely meant to use next in this phase */
  suggestedCardId: SpikeCardId
  /** node/edge id, computed dynamically by HintEngine */
}

const PHASE_DETECTION: PhaseSpec = {
  id: "detection",
  index: 1,
  label: "DETECCIÓN",
  objective: "Entender qué está pasando antes de mover ficha alguna.",
  tip: "Apoyá Analyze Alert sobre el nodo de la app maliciosa.",
  suggestedCardId: "analyze-alert",
}

const PHASE_INVESTIGATION: PhaseSpec = {
  id: "investigation",
  index: 2,
  label: "INVESTIGACIÓN",
  objective: "Mapear el alcance del ataque y preservar evidencia. NO actúes ciego.",
  tip: "Recolectá evidencia con Collect Evidence sobre la app o la víctima.",
  suggestedCardId: "collect-evidence",
}

const PHASE_CONTAINMENT: PhaseSpec = {
  id: "containment",
  index: 3,
  label: "CONTENCIÓN",
  objective: "Cortar los paths del atacante hacia los datos críticos.",
  tip: "Bloqueá el edge de mayor riesgo con Block Edge — empezá por el path principal.",
  suggestedCardId: "block-edge",
}

const PHASE_CLOSURE: PhaseSpec = {
  id: "closure",
  index: 4,
  label: "CIERRE",
  objective: "Erradicá la causa raíz y documentá el incidente para el RCA.",
  tip: "Eradicate Root sobre la app maliciosa, después Document Findings.",
  suggestedCardId: "eradicate-root",
}

const ALL_PHASES: PhaseSpec[] = [PHASE_DETECTION, PHASE_INVESTIGATION, PHASE_CONTAINMENT, PHASE_CLOSURE]

/** Derives the current phase from runtime state. Deterministic. */
export function derivePhase(state: SpikeGameState): PhaseSpec {
  const log = state.log
  const playedCard = (id: SpikeCardId): boolean => log.some((l) => l.cardId === id)
  const playedAny = (...ids: SpikeCardId[]): boolean => ids.some(playedCard)
  const blockedAnyEdge = state.edges.some((e) => e.blocked)
  const oauthEradicated = state.nodes.find((n) => n.id === "n-oauth-app")?.contained ?? false

  // 4. Closure: eradication or document phase
  if (oauthEradicated || playedCard("eradicate-root")) return PHASE_CLOSURE

  // 3. Containment: at least one edge blocked OR ready to block (analysis done)
  if (blockedAnyEdge || playedCard("query-threat-intel") || playedCard("analyze-indicators")) {
    return PHASE_CONTAINMENT
  }

  // 2. Investigation: any investigation card has been played, OR unlocks are pending.
  // This includes analyze-alert (which is the natural first step into investigation).
  if (
    playedAny("analyze-alert", "collect-evidence", "analyze-indicators", "query-threat-intel") ||
    state.cardUnlocks.length > 0
  ) {
    return PHASE_INVESTIGATION
  }

  // 1. Detection: just started
  return PHASE_DETECTION
}

export function nextPhase(current: PhaseSpec): PhaseSpec | null {
  const idx = ALL_PHASES.findIndex((p) => p.id === current.id)
  if (idx === -1 || idx === ALL_PHASES.length - 1) return null
  return ALL_PHASES[idx + 1] ?? null
}

export const ALL_PHASE_SPECS: PhaseSpec[] = ALL_PHASES

// ─── Hint engine ─────────────────────────────────────────────────────────────

export interface SuggestedNextStep {
  cardId: SpikeCardId | null
  targetNodeId: string | null
  targetEdgeId: string | null
  reason: string             // shown in the Director Bar tip area
}

/**
 * Given the current state, computes the *single* next suggested action.
 * This is what we pulse green on the UI. Not a spoiler of the optimal sequence —
 * just the most logical next move given what the player has unlocked so far.
 */
export function deriveNextSuggested(state: SpikeGameState): SuggestedNextStep {
  const log = state.log
  const played = (id: SpikeCardId): boolean => log.some((l) => l.cardId === id)
  const playedOn = (id: SpikeCardId, target: string): boolean =>
    log.some((l) => l.cardId === id && l.targetId === target)

  // Step 1: analyze-alert on the foothold
  if (!played("analyze-alert")) {
    return {
      cardId: "analyze-alert",
      targetNodeId: "n-oauth-app",
      targetEdgeId: null,
      reason: "Empezá leyendo la alerta sobre la app maliciosa.",
    }
  }

  // Step 2: collect-evidence on the oauth app
  if (!playedOn("collect-evidence", "n-oauth-app")) {
    return {
      cardId: "collect-evidence",
      targetNodeId: "n-oauth-app",
      targetEdgeId: null,
      reason: "Recolectá evidencia sobre la app — esto destraba IoCs y revela edges.",
    }
  }

  // Step 3: query-threat-intel using one of the unlocks
  const unconsumedUnlocks = state.cardUnlocks.filter((u) => !u.consumed)
  if (unconsumedUnlocks.length > 0 && !played("query-threat-intel")) {
    return {
      cardId: "query-threat-intel",
      targetNodeId: null,
      targetEdgeId: null,
      reason: "Cruzá el IoC contra threat intel — confirma intención del actor.",
    }
  }

  // Step 4: collect-evidence on the user (reveals second path)
  if (!playedOn("collect-evidence", "n-user-x")) {
    return {
      cardId: "collect-evidence",
      targetNodeId: "n-user-x",
      targetEdgeId: null,
      reason: "Mirá los logs sobre el usuario — el atacante puede tener un segundo path.",
    }
  }

  // Step 5: block primary edge
  const primaryEdge = state.edges.find((e) => e.id === "e-oauth-user")
  if (primaryEdge && !primaryEdge.blocked) {
    return {
      cardId: "block-edge",
      targetNodeId: null,
      targetEdgeId: "e-oauth-user",
      reason: "Bloqueá el edge principal entre la app y la víctima.",
    }
  }

  // Step 6: block secondary edge (drive)
  const driveEdge = state.edges.find((e) => e.id === "e-user-drive")
  if (driveEdge && driveEdge.visibility !== "unknown" && !driveEdge.blocked) {
    return {
      cardId: "block-edge",
      targetNodeId: null,
      targetEdgeId: "e-user-drive",
      reason: "El atacante puede pivotar a Drive — bloqueá ese edge también.",
    }
  }

  // Step 7: eradicate root
  const oauthNode = state.nodes.find((n) => n.id === "n-oauth-app")
  if (oauthNode && !oauthNode.contained) {
    return {
      cardId: "eradicate-root",
      targetNodeId: "n-oauth-app",
      targetEdgeId: null,
      reason: "Revocá el OAuth grant — acción definitiva.",
    }
  }

  // Step 8: document
  if (!played("document-findings")) {
    return {
      cardId: "document-findings",
      targetNodeId: null,
      targetEdgeId: null,
      reason: "Cerrá el incidente con el RCA.",
    }
  }

  return {
    cardId: null,
    targetNodeId: null,
    targetEdgeId: null,
    reason: "Incidente cerrado.",
  }
}

// ─── Mentor engine ───────────────────────────────────────────────────────────

export interface MentorMessage {
  text: string
  cta: string                // short action label, e.g. "▶ Analyze Alert sobre la app"
  trigger: MentorTrigger     // which event spawned this message
}

export type MentorTrigger =
  | "scenario-started"
  | "after-analyze-alert"
  | "after-evidence-on-app"
  | "after-evidence-on-user"
  | "after-threat-intel"
  | "after-block-primary"
  | "after-block-drive"
  | "after-eradicate"
  | "trap-triggered"
  | "attacker-completed-traversal"
  | "stalled-no-action"      // 25s without any action

/**
 * Returns the mentor message that corresponds to the trigger, or null if none.
 * Deterministic — no randomness.
 */
export function deriveMentorMessage(
  trigger: MentorTrigger,
  state: SpikeGameState
): MentorMessage | null {
  switch (trigger) {
    case "scenario-started":
      return {
        text: "Buenas. Detectamos un consent OAuth sospechoso hace minutos. Te paso el lead.",
        cta: "▶ Apoyá Analyze Alert sobre la app maliciosa.",
        trigger,
      }

    case "after-analyze-alert":
      return {
        text: "Bien. Confirmamos el foothold y la víctima es dev-platform. Antes de actuar, necesitamos los logs completos.",
        cta: "▶ Collect Evidence sobre la misma app — ahí están los audit events.",
        trigger,
      }

    case "after-evidence-on-app":
      return {
        text: "Tenemos el client_id y la IP del actor. Cruzalos contra threat intel — necesito saber si esto es campaña dirigida.",
        cta: "▶ Query Threat Intel con cualquiera de los IoCs destrabados.",
        trigger,
      }

    case "after-threat-intel":
      return {
        text: "Confirmado. Es una campaña activa con 14 tenants afectados. El atacante va por el mailbox principal.",
        cta: "▶ Bloqueá el edge entre la app y dev-platform (Block Edge).",
        trigger,
      }

    case "after-block-primary":
      return {
        text: "Edge cortado. Pero ojo — vi en los logs que el atacante también tocó Drive. Puede pivotar.",
        cta: "▶ Mirá los logs sobre el usuario para confirmar el segundo path.",
        trigger,
      }

    case "after-evidence-on-user":
      return {
        text: "Confirmado, hay un segundo path por Drive. Cerralo también antes de erradicar.",
        cta: "▶ Block Edge sobre el edge a Drive.",
        trigger,
      }

    case "after-block-drive":
      return {
        text: "Ambos paths bloqueados. Ahora podés erradicar sin riesgo de pivot.",
        cta: "▶ Eradicate Root sobre la app maliciosa.",
        trigger,
      }

    case "after-eradicate":
      return {
        text: "OAuth grant revocado, sesión activa cerrada. Cerrá el incidente con el RCA.",
        cta: "▶ Document Findings.",
        trigger,
      }

    case "trap-triggered":
      return {
        text: "Frená — erradicaste antes de tener evidencia. Ahora vamos a tener que reconstruir el RCA con menos datos. La presión social del chat era una trampa.",
        cta: "Lección registrada — seguimos.",
        trigger,
      }

    case "attacker-completed-traversal":
      return {
        text: "El atacante avanzó. Si no contenés ya, llegamos tarde a los datos.",
        cta: "▶ Block Edge urgente.",
        trigger,
      }

    case "stalled-no-action":
      return {
        text: "Estás congelado. La duda cuesta — el atacante no espera. Tirá una carta.",
        cta: "",
        trigger,
      }
  }
}

/** Decides which trigger to fire based on the latest decision log entry. */
export function triggerFromDecision(decision: SpikeDecisionLog, state: SpikeGameState): MentorTrigger | null {
  if (decision.trapTriggered) return "trap-triggered"
  if (decision.cardId === "analyze-alert") return "after-analyze-alert"
  if (decision.cardId === "collect-evidence" && decision.targetId === "n-oauth-app") return "after-evidence-on-app"
  if (decision.cardId === "collect-evidence" && decision.targetId === "n-user-x") return "after-evidence-on-user"
  if (decision.cardId === "query-threat-intel") return "after-threat-intel"
  if (decision.cardId === "block-edge" && decision.targetId === "e-oauth-user") return "after-block-primary"
  if (decision.cardId === "block-edge" && decision.targetId === "e-user-drive") return "after-block-drive"
  if (decision.cardId === "eradicate-root") return "after-eradicate"
  return null
}

// ─── Toasts ──────────────────────────────────────────────────────────────────

export type ToastTone = "success" | "info" | "warning" | "danger"

export interface ToastSpec {
  id: string
  tone: ToastTone
  title: string
  detail?: string
  expiresAt: number          // game-time seconds
}

export function buildActionToast(
  decision: SpikeDecisionLog,
  artifactCount: number,
  newSignalCount: number
): ToastSpec | null {
  const baseId = `toast-${decision.id}`

  if (decision.trapTriggered) {
    return {
      id: baseId,
      tone: "danger",
      title: `⚠ Trampa ${decision.trapTriggered} activada`,
      detail: `Penalidad ${decision.scoreDelta} pts`,
      expiresAt: 0, // store fills in
    }
  }

  if (decision.quality === "optimal") {
    return {
      id: baseId,
      tone: "success",
      title: `✓ Decisión óptima · +${decision.scoreDelta} pts`,
      detail: artifactCount > 0
        ? `${artifactCount} artefactos · ${newSignalCount} signal nuevo`
        : undefined,
      expiresAt: 0,
    }
  }

  if (artifactCount > 0) {
    return {
      id: baseId,
      tone: "info",
      title: `${artifactCount} artefactos encontrados`,
      detail: `${newSignalCount} signal · ${artifactCount - newSignalCount} noise`,
      expiresAt: 0,
    }
  }

  if (decision.scoreDelta !== 0) {
    return {
      id: baseId,
      tone: decision.scoreDelta > 0 ? "info" : "warning",
      title: `${decision.scoreDelta > 0 ? "+" : ""}${decision.scoreDelta} pts`,
      expiresAt: 0,
    }
  }

  return null
}

export function buildPhaseTransitionToast(
  fromPhase: PhaseSpec,
  toPhase: PhaseSpec,
  elapsedSeconds: number
): ToastSpec {
  return {
    id: `toast-phase-${toPhase.id}-${elapsedSeconds}`,
    tone: "success",
    title: `▸ ${toPhase.label}`,
    detail: toPhase.objective,
    expiresAt: 0,
  }
}

// ─── Helpers used elsewhere ──────────────────────────────────────────────────

export function isCardSuggested(cardId: SpikeCardId, suggested: SuggestedNextStep): boolean {
  return suggested.cardId === cardId
}

export function isNodeTargetSuggested(nodeId: string, suggested: SuggestedNextStep): boolean {
  return suggested.targetNodeId === nodeId
}

export function isEdgeTargetSuggested(edgeId: string, suggested: SuggestedNextStep): boolean {
  return suggested.targetEdgeId === edgeId
}

// Keep helper imports tidy
export type { SpikeNode, SpikeEdge }
