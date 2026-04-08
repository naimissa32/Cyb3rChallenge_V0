import type { ActionId, Effect } from "@/types/simulation"

/**
 * Fallback effects used when a scenario's actionEffects don't cover a given action.
 * AI-generated scenarios always override these via scenario.actionEffects.
 * These are scenario-agnostic — no hardcoded node/edge/artifact IDs.
 */
export const ACTION_EFFECTS: Record<ActionId, Effect[]> = {
  status: [
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "Status consultado. Seguí investigando antes de contener.",
        timestamp: "now",
      },
    },
  ],

  "assess-alert": [
    { type: "score", delta: 80 },
    { type: "unlock-action", actionId: "collect-evidence" },
    { type: "unlock-action", actionId: "analyze-indicators" },
    { type: "recommend-action", actionId: "collect-evidence" },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "Alerta evaluada. Necesitamos recolectar evidencia antes de avanzar con el análisis.",
        timestamp: "now",
      },
    },
  ],

  "collect-evidence": [
    { type: "score", delta: 60 },
    { type: "unlock-action", actionId: "analyze-indicators" },
    { type: "recommend-action", actionId: "analyze-indicators" },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "Evidencia recolectada. Hay indicadores que necesitan análisis — revisá los artefactos disponibles.",
        timestamp: "now",
      },
    },
  ],

  "analyze-indicators": [
    { type: "score", delta: 120 },
    { type: "unlock-action", actionId: "map-attack" },
    { type: "unlock-action", actionId: "assess-impact" },
    { type: "recommend-action", actionId: "map-attack" },
    {
      type: "chat",
      message: {
        role: "threat-intel",
        text: "Indicadores analizados. Se identificaron técnicas consistentes con la amenaza reportada. Mapeá la cadena de ataque.",
        timestamp: "now",
      },
    },
  ],

  "map-attack": [
    { type: "score", delta: 150 },
    { type: "unlock-action", actionId: "assess-impact" },
    { type: "unlock-action", actionId: "contain-primary" },
    { type: "recommend-action", actionId: "assess-impact" },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "Cadena de ataque mapeada. Evaluá el impacto antes de contener — necesitamos saber el alcance completo.",
        timestamp: "now",
      },
    },
  ],

  "assess-impact": [
    { type: "score", delta: 100 },
    { type: "unlock-action", actionId: "contain-primary" },
    { type: "unlock-action", actionId: "contain-secondary" },
    { type: "recommend-action", actionId: "contain-primary" },
    {
      type: "chat",
      message: {
        role: "cloud-ops",
        text: "Impacto evaluado. Se identificaron los sistemas afectados. Procedé con la contención primaria.",
        timestamp: "now",
      },
    },
  ],

  "contain-primary": [
    { type: "score", delta: 100 },
    { type: "threat", delta: -1 },
    { type: "unlock-action", actionId: "contain-secondary" },
    { type: "unlock-action", actionId: "eradicate-root" },
    { type: "recommend-action", actionId: "contain-secondary" },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "✓ Contención primaria ejecutada. Avanzá con la contención secundaria para cerrar vectores residuales.",
        timestamp: "now",
      },
    },
  ],

  "contain-secondary": [
    { type: "score", delta: 80 },
    { type: "threat", delta: -1 },
    { type: "unlock-action", actionId: "eradicate-root" },
    { type: "recommend-action", actionId: "eradicate-root" },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "✓ Contención secundaria completada. Vectores de acceso adicionales bloqueados.",
        timestamp: "now",
      },
    },
  ],

  "eradicate-root": [
    { type: "score", delta: 150 },
    { type: "threat", delta: -1 },
    { type: "unlock-action", actionId: "verify-recover" },
    { type: "recommend-action", actionId: "verify-recover" },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "✓ Causa raíz erradicada. Verificá que la remediación fue efectiva antes de documentar.",
        timestamp: "now",
      },
    },
  ],

  "verify-recover": [
    { type: "score", delta: 100 },
    { type: "threat", delta: -1 },
    { type: "unlock-action", actionId: "document-findings" },
    { type: "recommend-action", actionId: "document-findings" },
    {
      type: "chat",
      message: {
        role: "cloud-ops",
        text: "✓ Verificación completada. Sistemas estables. Documentá los hallazgos para cerrar el incidente.",
        timestamp: "now",
      },
    },
  ],

  "document-findings": [
    { type: "score", delta: 200 },
    { type: "threat", delta: -2 },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "✓ Incidente documentado y cerrado. Excelente trabajo — cada decisión fue registrada para el post-mortem.",
        timestamp: "now",
      },
    },
    { type: "game-over", reason: "success" },
  ],
}

/**
 * Actions that trigger a penalty if executed before a prerequisite.
 * Uses generic IR phases — no platform-specific actions.
 */
export const PREMATURE_ACTION_PENALTIES: Partial<
  Record<ActionId, { requiredFirst: ActionId[]; penalty: number; warningMessage: string }>
> = {
  "collect-evidence": {
    requiredFirst: ["assess-alert"],
    penalty: -20,
    warningMessage:
      "Recolectar evidencia sin evaluar la alerta puede contaminar la cadena de custodia.",
  },
  "analyze-indicators": {
    requiredFirst: ["collect-evidence"],
    penalty: -30,
    warningMessage:
      "Analizar indicadores sin evidencia recolectada lleva a conclusiones incompletas.",
  },
  "map-attack": {
    requiredFirst: ["analyze-indicators"],
    penalty: -30,
    warningMessage:
      "Mapear el ataque sin analizar indicadores resulta en un modelo incompleto del adversario.",
  },
  "assess-impact": {
    requiredFirst: ["analyze-indicators"],
    penalty: -25,
    warningMessage:
      "Evaluar impacto sin análisis de indicadores subestima el alcance real del incidente.",
  },
  "contain-primary": {
    requiredFirst: ["map-attack", "assess-impact"],
    penalty: -50,
    warningMessage:
      "Contener sin mapear el ataque ni evaluar impacto deja vectores de ataque abiertos.",
  },
  "contain-secondary": {
    requiredFirst: ["contain-primary"],
    penalty: -40,
    warningMessage:
      "Contención secundaria sin primaria: el atacante aún tiene acceso por el vector principal.",
  },
  "eradicate-root": {
    requiredFirst: ["contain-primary"],
    penalty: -60,
    warningMessage:
      "Erradicar sin contener permite al atacante reestablecer acceso durante la remediación.",
  },
  "verify-recover": {
    requiredFirst: ["eradicate-root"],
    penalty: -40,
    warningMessage:
      "Verificar sin erradicar: los artefactos maliciosos siguen activos en el entorno.",
  },
  "document-findings": {
    requiredFirst: ["verify-recover"],
    penalty: -30,
    warningMessage:
      "Documentar sin verificar: el reporte puede contener información incorrecta sobre el estado actual.",
  },
}
