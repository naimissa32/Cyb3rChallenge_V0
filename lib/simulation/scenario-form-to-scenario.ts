/**
 * Scenario Form → Scenario Transform
 *
 * Convierte ScenarioFormData (input del formulario admin o de la IA)
 * al tipo Scenario (runtime type usado por el motor de simulación).
 *
 * Aplica las mismas normalizaciones que el parser:
 *   - Nodos: entry point → "unknown", resto → "hidden"
 *   - Edges: todos → "hidden"
 *   - Acciones: primeras 1-2 → "available", resto → "locked"
 *   - Score effects: inyecta valores mínimos si faltan
 *   - Unlock chain: parchea acciones inalcanzables
 *   - Game-over: garantiza que document-findings tenga el efecto
 */

import { nanoid } from "nanoid"
import type {
  Scenario,
  SimNode,
  SimEdge,
  GameAction,
  Stage,
  Artifact,
  AttackerEvent,
  Effect,
  ActionId,
  ChatMessage,
} from "@/types/simulation"
import type { ScenarioFormData } from "@/lib/simulation/scenario-form-schema"

// ─── Constantes de scoring ────────────────────────────────────────────────────

const MIN_CORRECT_DELTA = 100
const DOCUMENT_DELTA = 150
const DEFAULT_TRAP_DELTA = -75

// ─── Stages por dificultad ────────────────────────────────────────────────────

const EASY_STAGES: Stage[] = [
  { id: "alert",        label: "Alerta",         objective: "Evaluar la alerta inicial",         durationSeconds: 90  },
  { id: "investigation",label: "Investigación",   objective: "Recolectar y analizar evidencia",   durationSeconds: 300 },
  { id: "containment",  label: "Contención",      objective: "Contener y erradicar la amenaza",   durationSeconds: 210 },
  { id: "debrief",      label: "Debrief",         objective: "Documentar hallazgos",              durationSeconds: 0   },
]

const FULL_STAGES: Stage[] = [
  { id: "alert",        label: "Alerta",         objective: "Evaluar la alerta inicial",         durationSeconds: 90  },
  { id: "investigation",label: "Investigación",   objective: "Recolectar y analizar evidencia",   durationSeconds: 240 },
  { id: "discovery",    label: "Descubrimiento",  objective: "Mapear el vector y el impacto",     durationSeconds: 180 },
  { id: "containment",  label: "Contención",      objective: "Contener y erradicar la amenaza",   durationSeconds: 240 },
  { id: "debrief",      label: "Debrief",         objective: "Documentar hallazgos y lecciones",  durationSeconds: 0   },
]

// ─── Standard unlock predecessors ────────────────────────────────────────────

const STANDARD_UNLOCKERS: Partial<Record<ActionId, ActionId[]>> = {
  "collect-evidence":   ["assess-alert"],
  "analyze-indicators": ["assess-alert", "collect-evidence"],
  "map-attack":         ["analyze-indicators"],
  "assess-impact":      ["analyze-indicators", "map-attack"],
  "contain-primary":    ["map-attack", "assess-impact"],
  "contain-secondary":  ["assess-impact", "contain-primary"],
  "eradicate-root":     ["contain-primary", "contain-secondary"],
  "verify-recover":     ["eradicate-root"],
  "document-findings":  ["verify-recover"],
}

const ACTION_CHAIN_ORDER: ActionId[] = [
  "assess-alert",
  "collect-evidence",
  "analyze-indicators",
  "map-attack",
  "assess-impact",
  "contain-primary",
  "contain-secondary",
  "eradicate-root",
  "verify-recover",
  "document-findings",
  "status",
]

// ─── Transform principal ──────────────────────────────────────────────────────

/**
 * Convierte los datos del formulario al tipo Scenario usado por el motor.
 *
 * @param form - Datos validados por scenarioFormSchema
 * @param overrideId - ID opcional (para re-generación determinística)
 * @returns Scenario listo para persistir y reproducir
 */
export function scenarioFormToScenario(
  form: ScenarioFormData,
  overrideId?: string
): Scenario {
  const difficulty = form.identity.difficulty

  // 1. ID del escenario
  const id = overrideId ?? slugify(form.identity.title)

  // 2. Nodes — entry point → "unknown", resto → "hidden"
  const entryNodeId = form.attackGraph.nodes.find((n) => n.isEntryPoint)?.id
  const nodes: SimNode[] = form.attackGraph.nodes.map((n) => ({
    id: n.id,
    kind: n.kind,
    label: n.label,
    sublabel: n.sublabel,
    state: n.isEntryPoint ? "unknown" : "hidden",
    icon: n.icon,
  }))

  // 3. Edges — todos hidden
  const edges: SimEdge[] = form.attackGraph.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    kind: e.kind,
    label: e.label,
    state: "hidden",
  }))

  // 4. Actions — primeras 1-2 disponibles, resto locked
  const MAX_AVAILABLE = difficulty === "easy" ? 1 : 2
  let availableCount = 0
  const actions: GameAction[] = form.actions.map((a) => {
    if (a.id === "status") {
      return {
        id: a.id,
        label: a.label,
        description: a.description,
        command: a.command,
        terminalOutput: a.terminalOutput,
        targetNodeId: a.targetNodeId,
        state: "available",
      }
    }

    const chainIndex = ACTION_CHAIN_ORDER.indexOf(a.id)
    const isEarlyChain = chainIndex <= (difficulty === "easy" ? 0 : 1)

    if (isEarlyChain && availableCount < MAX_AVAILABLE) {
      availableCount++
      return { ...buildGameAction(a), state: "available" }
    }

    return { ...buildGameAction(a), state: "locked" }
  })

  // 5. Stages según dificultad
  const stages: Stage[] = difficulty === "easy" ? EASY_STAGES : FULL_STAGES

  // 6. Artifacts — preservar visibleOnStart del form
  const artifacts: Artifact[] = form.artifacts

  // 7. Attacker events
  const attackerEvents: AttackerEvent[] = form.attackerEvents.map((e) => ({
    id: e.id,
    triggerAfterSeconds: e.triggerAfterSeconds,
    triggerIfStageIs: e.triggerIfStageIs,
    effects: e.effects as Effect[],
  }))

  // 8. Initial chat — añadir IDs
  const initialChat: Omit<ChatMessage, "id">[] = form.initialChat.map((m) => ({
    role: m.role,
    roleLabel: m.roleLabel,
    text: m.text,
    timestamp: m.timestamp,
    highlight: m.highlight,
  }))

  // 9. Action effects — inyectar score effects mínimos si faltan
  const trapActionIds = new Set(Object.keys(form.trapMap))
  const actionEffects = injectScoreEffects(
    form.actionEffects as Partial<Record<ActionId, Effect[]>>,
    trapActionIds
  )

  // 10. Optimal sequence
  const optimalSequence = form.optimalSequence as ActionId[]

  // 11. Construir el Scenario base
  const scenario: Scenario = {
    id,
    title: form.identity.title,
    subtitle: form.identity.subtitle,
    narrative: form.narrative.narrative,
    difficulty,
    category: form.identity.category,
    estimatedMinutes: form.identity.estimatedMinutes,
    scope: form.identity.scope,
    objectives: form.identity.objectives,
    criticalNodeId: entryNodeId,
    stages,
    nodes,
    edges,
    actions,
    artifacts,
    attackerEvents,
    initialChat,
    actionEffects,
    optimalSequence,
    actionFeedback: form.actionFeedback,
    challengeDesign: {
      hiloConductor: form.narrative.hiloConductor,
      narrativeFrame: form.narrative.narrativeFrame,
      fictionalContext: {
        companyName: form.fictionalContext.companyName,
        companySector: form.fictionalContext.companySector,
        caseNumber: form.fictionalContext.caseNumber,
        stakes: form.fictionalContext.stakes,
        timeContext: form.fictionalContext.timeContext,
      },
      trapMap: form.trapMap as NonNullable<Scenario["challengeDesign"]>["trapMap"],
      // Admin-created challenges via form don't have attacker profile / debrief narrative yet
      attackerProfile: "smash-and-grab",
      debriefNarrative: {
        outcome: "success",
        headline: "",
        missedEvidence: [],
        propagatedConsequences: [],
        attackerAchievedGoal: false,
        alternativePath: "",
      },
    },
  }

  // 12. Patches de seguridad (mismos que el parser)
  return patchGameOver(patchUnlockChain(scenario))
}

// ─── Helpers privados ─────────────────────────────────────────────────────────

function buildGameAction(a: ScenarioFormData["actions"][number]): GameAction {
  return {
    id: a.id as ActionId,
    label: a.label,
    description: a.description,
    command: a.command,
    terminalOutput: a.terminalOutput,
    targetNodeId: a.targetNodeId,
    state: "locked",
  }
}

/**
 * Garantiza que cada acción tenga un score effect correcto.
 * - Trampa: negativo (-75 por defecto)
 * - document-findings: +150 siempre
 * - Resto: mínimo +100
 */
function injectScoreEffects(
  actionEffects: Partial<Record<ActionId, Effect[]>>,
  trapActionIds: Set<string>
): Partial<Record<ActionId, Effect[]>> {
  const result: Partial<Record<ActionId, Effect[]>> = {}

  for (const [actionId, effects] of Object.entries(actionEffects)) {
    if (actionId === "status") {
      result[actionId as ActionId] = effects ?? []
      continue
    }

    const currentEffects: Effect[] = [...(effects ?? [])]
    const isTrap = trapActionIds.has(actionId)
    const isDocumentFindings = actionId === "document-findings"

    const existingScoreIdx = currentEffects.findIndex((e) => e.type === "score")

    if (existingScoreIdx === -1) {
      const delta = isTrap
        ? DEFAULT_TRAP_DELTA
        : isDocumentFindings
          ? DOCUMENT_DELTA
          : MIN_CORRECT_DELTA
      currentEffects.unshift({ type: "score", delta })
    } else {
      const existing = currentEffects[existingScoreIdx]!
      if (existing.type === "score") {
        let normalized = existing.delta
        if (isTrap && normalized >= 0) normalized = DEFAULT_TRAP_DELTA
        else if (isDocumentFindings && normalized < DOCUMENT_DELTA) normalized = DOCUMENT_DELTA
        else if (!isTrap && normalized < MIN_CORRECT_DELTA) normalized = MIN_CORRECT_DELTA
        if (normalized !== existing.delta) {
          currentEffects[existingScoreIdx] = { type: "score", delta: normalized }
        }
      }
    }

    result[actionId as ActionId] = currentEffects
  }

  return result
}

/**
 * Garantiza que cada acción locked sea alcanzable via al menos un unlock-action effect.
 */
function patchUnlockChain(scenario: Scenario): Scenario {
  const reachable = new Set<ActionId>()
  const scenarioActionIds = new Set(scenario.actions.map((a) => a.id))

  for (const action of scenario.actions) {
    if (action.state === "available" || action.state === "recommended") {
      reachable.add(action.id)
    }
  }

  const patchedEffects: Record<string, Effect[]> = {
    ...(scenario.actionEffects as Record<string, Effect[]>),
  }

  for (const effects of Object.values(patchedEffects)) {
    for (const effect of effects) {
      if (effect.type === "unlock-action") {
        reachable.add(effect.actionId)
      }
    }
  }

  const unreachable = ACTION_CHAIN_ORDER.filter(
    (id) =>
      scenarioActionIds.has(id) &&
      !reachable.has(id) &&
      scenario.actions.find((a) => a.id === id)?.state === "locked"
  )

  if (unreachable.length === 0) return scenario

  for (const actionId of unreachable) {
    const candidates = STANDARD_UNLOCKERS[actionId] ?? []
    const parent =
      candidates.find((c) => reachable.has(c) && scenarioActionIds.has(c)) ??
      candidates.find((c) => scenarioActionIds.has(c)) ??
      (scenarioActionIds.size > 0 ? Array.from(scenarioActionIds)[0] : undefined)

    if (!parent) continue

    const parentEffects: Effect[] = [...(patchedEffects[parent] ?? [])]
    const alreadyUnlocks = parentEffects.some(
      (e) => e.type === "unlock-action" && e.actionId === actionId
    )
    if (!alreadyUnlocks) {
      parentEffects.push({ type: "unlock-action", actionId })
      patchedEffects[parent] = parentEffects
    }
    reachable.add(actionId)
  }

  return {
    ...scenario,
    actionEffects: patchedEffects as Scenario["actionEffects"],
  }
}

/**
 * Garantiza que document-findings tenga game-over: success.
 */
function patchGameOver(scenario: Scenario): Scenario {
  const hasSuccessGameOver = Object.values(scenario.actionEffects).some((effects) =>
    (effects ?? []).some((e) => e.type === "game-over" && e.reason === "success")
  )
  if (hasSuccessGameOver) return scenario

  const target: ActionId = "document-findings"
  const existing: Effect[] = [...(scenario.actionEffects[target] ?? [])]
  return {
    ...scenario,
    actionEffects: {
      ...scenario.actionEffects,
      [target]: [...existing, { type: "game-over" as const, reason: "success" }],
    },
  }
}

/**
 * Genera un slug kebab-case a partir de un título.
 */
function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40)
  return `${base}-${nanoid(6)}`
}
