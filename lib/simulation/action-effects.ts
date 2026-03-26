import type { ActionId, Effect } from "@/types/simulation"

// Fallback effects used when a scenario's actionEffects don't cover a given action.
// AI-generated scenarios always override these via scenario.actionEffects.
// These must NOT reference any hardcoded node/edge/artifact IDs — they must be
// scenario-agnostic so they don't silently apply wrong state to dynamic graphs.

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

  "inspect-identity": [
    { type: "score", delta: 80 },
    { type: "unlock-action", actionId: "trace-attack-path" },
    { type: "unlock-action", actionId: "inspect-node-ec2" },
    { type: "recommend-action", actionId: "trace-attack-path" },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "Identidad analizada. Se detectaron credenciales comprometidas con actividad anómala. Trazá el attack path para ver el alcance completo.",
        timestamp: "now",
      },
    },
  ],

  "show-cloudtrail": [
    { type: "score", delta: 40 },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "CloudTrail cargado. Revisá los eventos de AssumeRole — prestá atención a IPs fuera del baseline y horarios inusuales.",
        timestamp: "now",
      },
    },
  ],

  "trace-attack-path": [
    { type: "score", delta: 120 },
    { type: "unlock-action", actionId: "review-trust-policy" },
    { type: "recommend-action", actionId: "inspect-node-ec2" },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "Path trazado. Hay al menos un salto lateral que no está completamente visible aún. Inspeccioná el siguiente nodo en la cadena.",
        timestamp: "now",
      },
    },
  ],

  "inspect-node-ec2": [
    { type: "score", delta: 100 },
    { type: "unlock-action", actionId: "review-trust-policy" },
    { type: "unlock-action", actionId: "show-blast-radius" },
    { type: "recommend-action", actionId: "review-trust-policy" },
    {
      type: "chat",
      message: {
        role: "cloud-ops",
        text: "Nodo inspeccionado. Se detectó un rol con trust policy potencialmente misconfigured. Revisá la política de confianza para confirmar el vector de escalada.",
        timestamp: "now",
        highlight: ["trust policy"],
      },
    },
  ],

  "review-trust-policy": [
    { type: "score", delta: 150 },
    { type: "unlock-action", actionId: "show-blast-radius" },
    { type: "unlock-action", actionId: "restrict-trust-policy" },
    { type: "recommend-action", actionId: "show-blast-radius" },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "🔴 Trust policy con principal demasiado permisivo. Esta es la causa raíz del movimiento lateral. El blast radius puede ser amplio.",
        timestamp: "now",
      },
    },
  ],

  "show-blast-radius": [
    { type: "score", delta: 80 },
    { type: "unlock-action", actionId: "disable-access-key" },
    { type: "unlock-action", actionId: "revoke-session" },
    { type: "unlock-action", actionId: "isolate-node-ec2" },
    { type: "recommend-action", actionId: "revoke-session" },
    {
      type: "chat",
      message: {
        role: "threat-intel",
        text: "Blast radius calculado. Recursos de datos sensibles están en riesgo. El atacante tuvo acceso temporal — verificá si hubo exfiltración.",
        timestamp: "now",
      },
    },
  ],

  "revoke-session": [
    { type: "score", delta: 100 },
    { type: "threat", delta: -1 },
    { type: "recommend-action", actionId: "disable-access-key" },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "✓ Sesiones activas revocadas. La ventana de acceso está cerrada temporalmente. Procedé a deshabilitar las credenciales.",
        timestamp: "now",
      },
    },
  ],

  "disable-access-key": [
    { type: "score", delta: 80 },
    { type: "threat", delta: -1 },
    { type: "recommend-action", actionId: "isolate-node-ec2" },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "✓ Credencial deshabilitada. Nuevo acceso bloqueado. Recordá que sesiones existentes pueden persistir — confirmá que ya fueron revocadas.",
        timestamp: "now",
      },
    },
  ],

  "isolate-node-ec2": [
    { type: "score", delta: 100 },
    { type: "threat", delta: -1 },
    { type: "recommend-action", actionId: "restrict-trust-policy" },
    {
      type: "chat",
      message: {
        role: "cloud-ops",
        text: "⚠ Nodo aislado. Acceso de red bloqueado. Verificá el impacto en producción antes de continuar.",
        timestamp: "now",
      },
    },
  ],

  "restrict-trust-policy": [
    { type: "score", delta: 200 },
    { type: "threat", delta: -2 },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "✓ Trust policy corregida. Principal restringido al ARN específico. Esta era la causa raíz — sin esta acción, el mismo ataque podría repetirse.",
        timestamp: "now",
      },
    },
    { type: "game-over", reason: "success" },
  ],
}

// Actions that trigger a penalty if executed before a prerequisite
export const PREMATURE_ACTION_PENALTIES: Partial<
  Record<ActionId, { requiredFirst: ActionId[]; penalty: number; warningMessage: string }>
> = {
  "disable-access-key": {
    requiredFirst: ["trace-attack-path", "show-blast-radius"],
    penalty: -40,
    warningMessage:
      "Deshabilitaste las credenciales sin trazar el attack-path primero. Perdiste evidencia de sesión activa.",
  },
  "isolate-node-ec2": {
    requiredFirst: ["show-blast-radius"],
    penalty: -60,
    warningMessage:
      "Aislaste el nodo sin calcular el blast radius primero. Posible impacto en producción no calculado.",
  },
}
