/**
 * Scenario Form Schema — Fuente de Verdad
 *
 * Este schema Zod es el source of truth para:
 *   1. El formulario admin (validación human-created scenarios)
 *   2. El prompt builder (estructura que la IA debe producir)
 *   3. El parser (referencia canónica de campos y constraints)
 *
 * Estructura en 12 secciones que mapean 1:1 con el formulario.
 * Cualquier cambio en la estructura del challenge se hace aquí primero.
 *
 * @see docs/scenario-form-spec.md para documentación completa con ejemplos
 */

import { z } from "zod"

// ─── Enums compartidos ────────────────────────────────────────────────────────

export const SCENARIO_CATEGORIES = [
  "cloud",
  "identity",
  "appsec",
  "network",
  "supply-chain",
  "social-eng",
  "ransomware",
  "crypto",
  "ai-security",
  "ot-ics",
  "soc-ops",
] as const

export const DIFFICULTY_LEVELS = ["easy", "medium", "hard"] as const

export const ROLE_IDS = [
  "soc-analyst",
  "security-engineer",
  "devsecops",
  "red-team",
  "ciso",
  "learner",
] as const

export const NARRATIVE_FRAMES = ["A", "B", "C", "D", "E", "F"] as const

export const NARRATIVE_FRAME_LABELS: Record<string, string> = {
  A: "First Responder — primero en llegar, sin contexto previo",
  B: "Llamado de emergencia — el incidente ya empezó, contexto incompleto",
  C: "Team Lead — el jugador dirige el equipo, el board observa",
  D: "Drill que se vuelve real — empieza como ejercicio, se vuelve un incidente real",
  E: "Consultor externo — acceso limitado, debe solicitar credenciales mid-challenge",
  F: "Red to Blue — era el red team, ahora debe defender lo que comprometió",
}

export const NODE_KINDS = [
  "attacker",
  "identity",
  "compute",
  "role",
  "data",
  "unknown",
] as const

export const EDGE_KINDS = [
  "credential-leak",
  "assume-role",
  "lateral-movement",
  "trust-exploit",
  "api-call",
] as const

export const STAGE_IDS = [
  "alert",
  "investigation",
  "discovery",
  "containment",
  "debrief",
] as const

export const ARTIFACT_KINDS = [
  "cloudtrail",
  "trust-policy",
  "timeline",
  "terminal-output",
] as const

export const CHAT_ROLES = [
  "security-lead",
  "iam-team",
  "cloud-ops",
  "threat-intel",
] as const

export const CHAT_ROLE_LABELS: Record<string, string> = {
  "security-lead": "Security Lead — dirige la respuesta, interpreta hallazgos",
  "iam-team": "IAM Team — identidad, accesos, credenciales, compliance",
  "cloud-ops": "Cloud Ops — infraestructura, runtime, red, operaciones",
  "threat-intel": "Threat Intel — TTPs, IoCs, progresión del ataque",
}

export const ACTION_IDS = [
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
] as const

export const EASY_ACTION_IDS = [
  "assess-alert",
  "collect-evidence",
  "analyze-indicators",
  "contain-primary",
  "eradicate-root",
  "document-findings",
  "status",
] as const

export const TRAP_ARCHETYPES = ["T1", "T2", "T3", "T4", "T5", "T6"] as const
export const TRAP_ARCHETYPE_LABELS: Record<string, string> = {
  T1: "Urgency Override — contiene antes de investigar (sesgo de velocidad)",
  T2: "Scope Blindspot — contención parcial, ignora movimiento lateral",
  T3: "Evidence Destroyer — erradica antes de preservar evidencia forense",
  T4: "False Recovery — recupera sin confirmar que la amenaza fue eliminada",
  T5: "Analysis Paralysis — sigue analizando cuando hay que actuar",
  T6: "Partial Closure — documenta superficialmente sin confirmar causa raíz",
}

export const TRAP_DELIVERY_MODES = ["A", "B", "C"] as const
export const TRAP_DELIVERY_LABELS: Record<string, string> = {
  A: "Silenciosa — la acción está disponible, el jugador la elige por intuición errónea",
  B: "Presión social — un personaje del equipo empuja la acción incorrecta via chat",
  C: "Presión por evento — un attacker event se dispara justo antes, creando urgencia artificial",
}

export const TERMINAL_ENTRY_KINDS = [
  "command",
  "output",
  "warn",
  "error",
  "system",
  "blank",
  "highlight",
] as const

export const EFFECT_TYPES = [
  "node-state",
  "edge-state",
  "score",
  "threat",
  "chat",
  "unlock-action",
  "lock-action",
  "recommend-action",
  "unlock-artifact",
  "advance-stage",
  "game-over",
] as const

export const NODE_STATES = [
  "hidden",
  "unknown",
  "suspicious",
  "compromised",
  "contained",
  "safe",
] as const

export const EDGE_STATES = ["hidden", "discovered", "active", "blocked"] as const

// ─── Sub-schemas compartidos ──────────────────────────────────────────────────

export const actionIdSchema = z.enum(ACTION_IDS)
export const stageIdSchema = z.enum(STAGE_IDS)
export const chatRoleSchema = z.enum(CHAT_ROLES)
export const nodeStateSchema = z.enum(NODE_STATES)
export const edgeStateSchema = z.enum(EDGE_STATES)

export const terminalEntrySchema = z.object({
  kind: z.enum(TERMINAL_ENTRY_KINDS),
  text: z.string().min(1).max(300),
})

export const chatMessageFormSchema = z.object({
  role: chatRoleSchema,
  roleLabel: z.string().max(60).optional(),
  text: z.string().min(5).max(500),
  timestamp: z.string().min(3).max(20),
  highlight: z.array(z.string().max(50)).max(5).default([]),
})

// ─── Effect schema (discriminated union) ─────────────────────────────────────

export const effectSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("node-state"),
    nodeId: z.string().min(1),
    state: nodeStateSchema,
  }),
  z.object({
    type: z.literal("edge-state"),
    edgeId: z.string().min(1),
    state: edgeStateSchema,
  }),
  z.object({
    type: z.literal("score"),
    delta: z.number().int(),
  }),
  z.object({
    type: z.literal("threat"),
    delta: z.number().int().min(-50).max(50),
  }),
  z.object({
    type: z.literal("chat"),
    message: chatMessageFormSchema,
  }),
  z.object({
    type: z.literal("unlock-action"),
    actionId: actionIdSchema,
  }),
  z.object({
    type: z.literal("lock-action"),
    actionId: actionIdSchema,
  }),
  z.object({
    type: z.literal("recommend-action"),
    actionId: actionIdSchema,
  }),
  z.object({
    type: z.literal("unlock-artifact"),
    artifactId: z.string().min(1),
  }),
  z.object({
    type: z.literal("advance-stage"),
  }),
  z.object({
    type: z.literal("game-over"),
    reason: z.string().min(1),
  }),
])

export type ScenarioEffect = z.infer<typeof effectSchema>

// ─── Sección 1: Identidad ─────────────────────────────────────────────────────

export const sectionIdentitySchema = z.object({
  /** Nombre operacional del incidente. Aparece en la biblioteca. */
  title: z.string().min(5).max(60, "Máximo 60 caracteres"),
  /** Contexto técnico en pocas palabras. Ej: "Cloud Breach · AWS IAM" */
  subtitle: z.string().min(5).max(80, "Máximo 80 caracteres"),
  /** Categoría de amenaza principal */
  category: z.enum(SCENARIO_CATEGORIES),
  /** Dificultad: determina número de acciones (7 ó 11) y etapas (4 ó 5) */
  difficulty: z.enum(DIFFICULTY_LEVELS),
  /** Tiempo estimado de juego. Ej: "8-10 min" */
  estimatedMinutes: z.string().min(1).max(20),
  /** Sistema o tecnología central. Ej: "AWS us-east-1" */
  scope: z.string().max(100).optional(),
  /** Qué debe aprender el jugador al completar el challenge */
  objectives: z.array(z.string().min(5).max(200)).min(1).max(5),
  /** Rol profesional objetivo del challenge */
  targetRole: z.enum(ROLE_IDS).optional(),
  /** Tags para matching de perfil. Ej: ["aws", "iam", "privilege-escalation"] */
  tags: z.array(z.string().min(1).max(30)).max(10).default([]),
  /** Si está en el catálogo público (jugable por usuarios free) */
  isCatalog: z.boolean().default(false),
})

// ─── Sección 2: Contexto Ficticio ─────────────────────────────────────────────

export const sectionFictionalContextSchema = z.object({
  /** Nombre inventado de la empresa donde ocurre el incidente */
  companyName: z.string().min(2).max(60),
  /** Industria + tamaño + ciudad. Ej: "HealthTech SaaS, 800 empleados, Montevideo" */
  companySector: z.string().min(5).max(120),
  /** Código de caso. Formato: INC-YYYY-NNNN */
  caseNumber: z
    .string()
    .regex(/^INC-\d{4}-\d{4}$/, "Formato requerido: INC-YYYY-NNNN"),
  /**
   * Lo que está en riesgo — hace cada decisión consecuente.
   * Ej: "El regulador ANMAT audita mañana a las 09:00"
   */
  stakes: z.string().min(10).max(200),
  /** Día y hora del incidente. Ej: "03:47 UTC, martes" */
  timeContext: z.string().min(3).max(60),
})

// ─── Sección 3: Diseño Narrativo ──────────────────────────────────────────────

export const sectionNarrativeSchema = z.object({
  /**
   * Marco de llegada del jugador al incidente.
   * Rota entre challenges para evitar reconocimiento de patrones.
   */
  narrativeFrame: z.enum(NARRATIVE_FRAMES),
  /**
   * Una frase que describe el arco de ataque completo.
   * Todo el contenido del challenge debe poder trazarse hasta esta frase.
   * Formato: "[Actor] comprometió [entry] via [técnica], [movimiento], apuntando a [objetivo]."
   */
  hiloConductor: z.string().min(20).max(400),
  /**
   * Brief del incidente — lo que lee el jugador al iniciar.
   * Reglas: segunda persona ("tu equipo"), apertura con timestamp, urgente, 3-4 párrafos cortos.
   */
  narrative: z.string().min(100).max(3000),
})

// ─── Sección 4: Chat Inicial ──────────────────────────────────────────────────

export const sectionInitialChatSchema = z
  .array(chatMessageFormSchema)
  .min(1, "Mínimo 1 mensaje de briefing")
  .max(5, "Máximo 5 mensajes iniciales")

// ─── Sección 5: Grafo de Ataque ───────────────────────────────────────────────

export const nodeFormSchema = z.object({
  /** ID único en kebab-case. Ej: "compromised-svc-account" */
  id: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones"),
  kind: z.enum(NODE_KINDS),
  /** Label visible en el grafo */
  label: z.string().min(1).max(60),
  /** Subtítulo debajo del label. Ej: ARN, hostname, IP */
  sublabel: z.string().max(80).optional(),
  /** Emoji o código de ícono */
  icon: z.string().min(1).max(10),
  /**
   * El nodo visible al inicio (estado "unknown").
   * Exactamente uno debe ser entry point.
   */
  isEntryPoint: z.boolean().default(false),
})

export const edgeFormSchema = z.object({
  /** ID único en kebab-case */
  id: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones"),
  /** ID del nodo origen (debe existir en nodes) */
  source: z.string().min(1),
  /** ID del nodo destino (debe existir en nodes) */
  target: z.string().min(1),
  kind: z.enum(EDGE_KINDS),
  /** Etiqueta en la flecha. Ej: "sts:AssumeRole" */
  label: z.string().max(60).optional(),
})

export const sectionAttackGraphSchema = z
  .object({
    nodes: z.array(nodeFormSchema).min(2).max(12),
    edges: z.array(edgeFormSchema).min(1).max(20),
  })
  .superRefine((data, ctx) => {
    // Validar que exactamente un nodo sea entry point
    const entryPoints = data.nodes.filter((n) => n.isEntryPoint)
    if (entryPoints.length !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Exactamente 1 nodo debe ser entry point (actualmente: ${entryPoints.length})`,
        path: ["nodes"],
      })
    }

    // Validar que los IDs de nodo sean únicos
    const nodeIds = data.nodes.map((n) => n.id)
    const uniqueIds = new Set(nodeIds)
    if (uniqueIds.size !== nodeIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Los IDs de nodo deben ser únicos",
        path: ["nodes"],
      })
    }

    // Validar que edges referencien nodos existentes
    const nodeIdSet = new Set(nodeIds)
    for (const edge of data.edges) {
      if (!nodeIdSet.has(edge.source)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Edge "${edge.id}": el source "${edge.source}" no existe en nodes`,
          path: ["edges"],
        })
      }
      if (!nodeIdSet.has(edge.target)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Edge "${edge.id}": el target "${edge.target}" no existe en nodes`,
          path: ["edges"],
        })
      }
    }
  })

// ─── Sección 6: Acciones ──────────────────────────────────────────────────────

export const actionFormSchema = z.object({
  id: actionIdSchema,
  /** Label adaptado al rol y escenario. Ej: "Evaluar actividad en CloudTrail" */
  label: z.string().min(3).max(80),
  /** Qué hace el jugador exactamente en este escenario */
  description: z.string().min(5).max(200),
  /** Comando que el jugador tipea en el terminal. Ej: "inspect-identity svc-account" */
  command: z.string().min(2).max(100),
  /**
   * Output del terminal al ejecutar la acción.
   * Junior: 4 líneas. SSR: 3. SR/Expert: 2-3.
   */
  terminalOutput: z.array(terminalEntrySchema).min(2).max(6),
  /** ID del nodo que muestra animación "analyzing" mientras corre el comando */
  targetNodeId: z.string().optional(),
})

export const sectionActionsSchema = z
  .array(actionFormSchema)
  .min(7, "Mínimo 7 acciones (easy) o 11 acciones (medium/hard)")
  .max(11, "Máximo 11 acciones")

// ─── Sección 7: Efectos por Acción ───────────────────────────────────────────

/**
 * Para cada ActionId incluido en el challenge, define qué sucede cuando el jugador lo ejecuta.
 *
 * Efectos disponibles:
 *   node-state     → cambia el estado visual de un nodo en el grafo
 *   edge-state     → cambia el estado visual de una conexión
 *   score          → suma o resta puntos (correcto: +100/+150, trampa: -50/-75)
 *   threat         → sube o baja el indicador de amenaza
 *   chat           → envía un mensaje del equipo al panel de chat
 *   unlock-action  → desbloquea una acción que estaba locked
 *   lock-action    → bloquea una acción disponible
 *   recommend-action → marca una acción como recomendada (solo easy)
 *   unlock-artifact → revela un artefacto en el panel de documentos
 *   advance-stage  → avanza a la siguiente etapa de la simulación
 *   game-over      → termina la simulación (document-findings DEBE tener reason="success")
 */
export const sectionActionEffectsSchema = z.record(
  actionIdSchema,
  z.array(effectSchema).min(1)
)

// ─── Sección 8: Artefactos ────────────────────────────────────────────────────

export const artifactFormSchema = z.object({
  id: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones"),
  kind: z.enum(ARTIFACT_KINDS),
  title: z.string().min(3).max(100),
  /**
   * Contenido del artefacto — simula logs reales, políticas, timelines.
   * Debe contener información útil pero no dar la respuesta directamente.
   */
  content: z.string().min(10).max(4000),
  /**
   * Si es true, el jugador lo ve desde el inicio.
   * Junior: 2 artefactos visibles. Otros: todos ocultos (se revelan por efectos).
   */
  visibleOnStart: z.boolean().default(false),
})

export const sectionArtifactsSchema = z
  .array(artifactFormSchema)
  .min(1)
  .max(6)

// ─── Sección 9: Eventos del Atacante ─────────────────────────────────────────

export const attackerEventFormSchema = z.object({
  id: z.string().min(1).max(50),
  /**
   * Segundos desde el inicio antes de que se dispare.
   * Crea presión sin revelar información que el jugador no descubrió.
   */
  triggerAfterSeconds: z.number().int().min(30).max(600),
  /** Solo se dispara si el jugador está en esta etapa */
  triggerIfStageIs: stageIdSchema.optional(),
  effects: z.array(effectSchema).min(1).max(4),
})

export const sectionAttackerEventsSchema = z
  .array(attackerEventFormSchema)
  .min(1)
  .max(3)

// ─── Sección 10: Sistema de Trampas ──────────────────────────────────────────

export const trapDefinitionSchema = z
  .object({
    archetype: z.enum(TRAP_ARCHETYPES),
    deliveryMode: z.enum(TRAP_DELIVERY_MODES),
    stageId: stageIdSchema,
    /**
     * REQUERIDO cuando deliveryMode === "B".
     * El mensaje de chat que empuja al jugador a la trampa,
     * enviado ANTES de que la acción trampa se desbloquee.
     */
    socialTrigger: z.string().min(5).max(200).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.deliveryMode === "B" && !data.socialTrigger) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "socialTrigger es requerido cuando deliveryMode es B (presión social)",
        path: ["socialTrigger"],
      })
    }
  })

/**
 * Mapa de trampas: ActionId → definición de trampa.
 * Las keys deben ser ActionIds incluidos en el challenge.
 * Easy: 1 trampa. Medium: 2-3. Hard: 3-4.
 */
export const sectionTrapMapSchema = z.record(actionIdSchema, trapDefinitionSchema)

// ─── Sección 11: Feedback por Acción ─────────────────────────────────────────

export const actionFeedbackEntrySchema = z.object({
  /** Explica por qué fue la decisión correcta y qué logró el jugador */
  correctFeedback: z.string().min(10).max(300),
  /** Explica qué problema creó ejecutar esta acción antes de tiempo */
  prematureFeedback: z.string().min(10).max(300),
  /** Competencia que evalúa esta acción. Ej: "Metodología · IR Process" */
  skillTested: z.string().min(3).max(80),
})

export const sectionActionFeedbackSchema = z.record(
  actionIdSchema,
  actionFeedbackEntrySchema
)

// ─── Sección 12: Secuencia Óptima ────────────────────────────────────────────

export const sectionOptimalSequenceSchema = z
  .array(actionIdSchema)
  .min(5)
  .max(10)
  .superRefine((ids, ctx) => {
    if (ids.includes("status")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '"status" no debe estar en optimalSequence',
      })
    }
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La secuencia no puede tener ActionIds duplicados",
      })
    }
    if (!ids.includes("document-findings")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '"document-findings" debe estar en la secuencia óptima',
      })
    }
  })

// ─── Schema completo del formulario ──────────────────────────────────────────

export const scenarioFormSchema = z
  .object({
    /** Sección 1: Título, categoría, dificultad, objetivos */
    identity: sectionIdentitySchema,
    /** Sección 2: Empresa ficticia, stakes, contexto temporal */
    fictionalContext: sectionFictionalContextSchema,
    /** Sección 3: Marco narrativo, hilo conductor, brief */
    narrative: sectionNarrativeSchema,
    /** Sección 4: Mensajes de briefing del equipo */
    initialChat: sectionInitialChatSchema,
    /** Sección 5: Nodos y conexiones del grafo de ataque */
    attackGraph: sectionAttackGraphSchema,
    /** Sección 6: Las 7 u 11 acciones IR con contenido específico del escenario */
    actions: sectionActionsSchema,
    /** Sección 7: Qué sucede en el juego al ejecutar cada acción */
    actionEffects: sectionActionEffectsSchema,
    /** Sección 8: Logs, políticas, timelines que el jugador puede examinar */
    artifacts: sectionArtifactsSchema,
    /** Sección 9: Eventos automáticos del atacante con el tiempo */
    attackerEvents: sectionAttackerEventsSchema,
    /** Sección 10: Acciones trampa con arquetipo y modo de entrega */
    trapMap: sectionTrapMapSchema,
    /** Sección 11: Feedback educativo por acción (correcto y prematuro) */
    actionFeedback: sectionActionFeedbackSchema,
    /** Sección 12: Orden óptimo de acciones para resolver el challenge */
    optimalSequence: sectionOptimalSequenceSchema,
  })
  .superRefine((data, ctx) => {
    const difficulty = data.identity.difficulty
    const expectedCount = difficulty === "easy" ? 7 : 11
    const expectedIds = difficulty === "easy" ? EASY_ACTION_IDS : ACTION_IDS

    // Validar cantidad de acciones según dificultad
    if (data.actions.length !== expectedCount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Dificultad "${difficulty}" requiere exactamente ${expectedCount} acciones (hay ${data.actions.length})`,
        path: ["actions"],
      })
    }

    // Validar que los ActionIds sean los correctos para la dificultad
    const providedIds = data.actions.map((a) => a.id)
    for (const expectedId of expectedIds) {
      if (!providedIds.includes(expectedId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Falta la acción requerida: "${expectedId}" para dificultad "${difficulty}"`,
          path: ["actions"],
        })
      }
    }

    // Validar que document-findings tenga game-over: success en sus efectos
    const docEffects = data.actionEffects["document-findings"] ?? []
    const hasGameOver = docEffects.some(
      (e) => e.type === "game-over" && e.reason === "success"
    )
    if (!hasGameOver) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '"document-findings" debe tener un efecto { type: "game-over", reason: "success" }',
        path: ["actionEffects", "document-findings"],
      })
    }

    // Validar que actionEffects cubra todas las acciones del challenge
    const actionIds = data.actions.map((a) => a.id)
    for (const actionId of actionIds) {
      if (actionId === "status") continue
      if (!data.actionEffects[actionId] || data.actionEffects[actionId]!.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Falta actionEffects para la acción "${actionId}"`,
          path: ["actionEffects"],
        })
      }
    }

    // Validar que trapMap solo referencie ActionIds del challenge
    const actionIdSet = new Set(actionIds)
    for (const trapActionId of Object.keys(data.trapMap)) {
      if (!actionIdSet.has(trapActionId as typeof ACTION_IDS[number])) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `trapMap referencia "${trapActionId}" que no está en las acciones del challenge`,
          path: ["trapMap"],
        })
      }
    }

    // Validar que optimalSequence solo contenga ActionIds del challenge
    for (const seqId of data.optimalSequence) {
      if (!actionIdSet.has(seqId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `optimalSequence contiene "${seqId}" que no está en las acciones del challenge`,
          path: ["optimalSequence"],
        })
      }
    }

    // Validar que node-state effects referencien nodos existentes
    const nodeIds = new Set(data.attackGraph.nodes.map((n) => n.id))
    const edgeIds = new Set(data.attackGraph.edges.map((e) => e.id))
    const artifactIds = new Set(data.artifacts.map((a) => a.id))

    for (const [actionId, effects] of Object.entries(data.actionEffects)) {
      for (const effect of effects ?? []) {
        if (effect.type === "node-state" && !nodeIds.has(effect.nodeId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `actionEffects["${actionId}"]: node-state referencia "${effect.nodeId}" que no existe en attackGraph.nodes`,
            path: ["actionEffects", actionId],
          })
        }
        if (effect.type === "edge-state" && !edgeIds.has(effect.edgeId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `actionEffects["${actionId}"]: edge-state referencia "${effect.edgeId}" que no existe en attackGraph.edges`,
            path: ["actionEffects", actionId],
          })
        }
        if (effect.type === "unlock-artifact" && !artifactIds.has(effect.artifactId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `actionEffects["${actionId}"]: unlock-artifact referencia "${effect.artifactId}" que no existe en artifacts`,
            path: ["actionEffects", actionId],
          })
        }
      }
    }
  })

// ─── Tipos exportados ─────────────────────────────────────────────────────────

export type ScenarioFormData = z.infer<typeof scenarioFormSchema>
export type SectionIdentity = z.infer<typeof sectionIdentitySchema>
export type SectionFictionalContext = z.infer<typeof sectionFictionalContextSchema>
export type SectionNarrative = z.infer<typeof sectionNarrativeSchema>
export type SectionInitialChat = z.infer<typeof sectionInitialChatSchema>
export type SectionAttackGraph = z.infer<typeof sectionAttackGraphSchema>
export type SectionActions = z.infer<typeof sectionActionsSchema>
export type SectionActionEffects = z.infer<typeof sectionActionEffectsSchema>
export type SectionArtifacts = z.infer<typeof sectionArtifactsSchema>
export type SectionAttackerEvents = z.infer<typeof sectionAttackerEventsSchema>
export type SectionTrapMap = z.infer<typeof sectionTrapMapSchema>
export type SectionActionFeedback = z.infer<typeof sectionActionFeedbackSchema>
export type SectionOptimalSequence = z.infer<typeof sectionOptimalSequenceSchema>

export type NodeForm = z.infer<typeof nodeFormSchema>
export type EdgeForm = z.infer<typeof edgeFormSchema>
export type ActionForm = z.infer<typeof actionFormSchema>
export type ArtifactForm = z.infer<typeof artifactFormSchema>
export type AttackerEventForm = z.infer<typeof attackerEventFormSchema>
export type TrapDefinition = z.infer<typeof trapDefinitionSchema>
export type ActionFeedbackEntry = z.infer<typeof actionFeedbackEntrySchema>
export type ChatMessageForm = z.infer<typeof chatMessageFormSchema>
export type TerminalEntry = z.infer<typeof terminalEntrySchema>

// ─── Helpers de UI ────────────────────────────────────────────────────────────

/** Qué acciones incluye esta dificultad */
export function getActionIdsForDifficulty(
  difficulty: "easy" | "medium" | "hard"
): readonly string[] {
  return difficulty === "easy" ? EASY_ACTION_IDS : ACTION_IDS
}

/** Cuántas etapas tiene esta dificultad */
export function getStageCountForDifficulty(
  difficulty: "easy" | "medium" | "hard"
): 4 | 5 {
  return difficulty === "easy" ? 4 : 5
}

/** Valores por defecto para una acción nueva */
export function defaultActionForm(id: typeof ACTION_IDS[number]): ActionForm {
  return {
    id,
    label: "",
    description: "",
    command: "",
    terminalOutput: [
      { kind: "output", text: "" },
      { kind: "highlight", text: "" },
    ],
    targetNodeId: undefined,
  }
}

/** Valores por defecto para el formulario completo */
export function defaultScenarioFormData(): Partial<ScenarioFormData> {
  return {
    identity: {
      title: "",
      subtitle: "",
      category: "cloud",
      difficulty: "medium",
      estimatedMinutes: "10-15 min",
      objectives: [""],
      tags: [],
      isCatalog: false,
    },
    fictionalContext: {
      companyName: "",
      companySector: "",
      caseNumber: "INC-2026-0001",
      stakes: "",
      timeContext: "",
    },
    narrative: {
      narrativeFrame: "A",
      hiloConductor: "",
      narrative: "",
    },
    initialChat: [
      {
        role: "security-lead",
        roleLabel: "",
        text: "",
        timestamp: "00:00 UTC",
        highlight: [],
      },
    ],
    attackGraph: {
      nodes: [],
      edges: [],
    },
    actions: [],
    actionEffects: {},
    artifacts: [],
    attackerEvents: [],
    trapMap: {},
    actionFeedback: {},
    optimalSequence: [],
  }
}
