import type { ActionId, Effect } from "@/types/simulation"

// Declarative map: each action produces a deterministic list of effects.
// The store applies these effects to the simulation state.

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
    { type: "node-state", nodeId: "iam-service-account", state: "compromised" },
    { type: "node-state", nodeId: "ec2-instance", state: "suspicious" },
    { type: "edge-state", edgeId: "iam-to-ec2", state: "discovered" },
    { type: "score", delta: 80 },
    { type: "unlock-action", actionId: "trace-attack-path" },
    { type: "unlock-action", actionId: "inspect-node-ec2" },
    { type: "recommend-action", actionId: "trace-attack-path" },
    { type: "unlock-artifact", artifactId: "cloudtrail-extended" },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "Confirmado. AKIA4EXAMPLE3KEY7 fue usada para asumir app-server-role desde 172.16.0.1. La key tiene 14 meses sin rotación. Detectamos una instancia EC2 correlacionada.",
        timestamp: "now",
        highlight: ["AKIA4EXAMPLE3KEY7", "app-server-role", "172.16.0.1"],
      },
    },
  ],

  "show-cloudtrail": [
    { type: "score", delta: 40 },
    { type: "unlock-artifact", artifactId: "cloudtrail-initial" },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "CloudTrail cargado. Prestá atención al AssumeRole de 03:47 — la IP no está en baseline y es la primera vez que esta key asume ese rol.",
        timestamp: "now",
      },
    },
  ],

  "trace-attack-path": [
    { type: "edge-state", edgeId: "attacker-to-iam", state: "active" },
    { type: "edge-state", edgeId: "iam-to-ec2", state: "active" },
    { type: "score", delta: 120 },
    { type: "unlock-action", actionId: "review-trust-policy" },
    { type: "recommend-action", actionId: "inspect-node-ec2" },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "Path trazado: Attacker → iam-service-account → ec2-instance. Hay un tercer salto que no vemos aún. Inspeccioná el EC2.",
        timestamp: "now",
      },
    },
  ],

  "inspect-node-ec2": [
    { type: "node-state", nodeId: "ec2-instance", state: "compromised" },
    { type: "node-state", nodeId: "app-server-role", state: "suspicious" },
    { type: "edge-state", edgeId: "ec2-to-role", state: "discovered" },
    { type: "score", delta: 100 },
    { type: "unlock-action", actionId: "review-trust-policy" },
    { type: "unlock-action", actionId: "show-blast-radius" },
    { type: "recommend-action", actionId: "review-trust-policy" },
    {
      type: "chat",
      message: {
        role: "cloud-ops",
        text: "i-0abc123def456 tiene app-server-role attached. El atacante usó la trust policy para escalar privilegios desde el EC2. Revisá esa policy — parece misconfigured.",
        timestamp: "now",
        highlight: ["app-server-role", "trust policy"],
      },
    },
  ],

  "review-trust-policy": [
    { type: "node-state", nodeId: "app-server-role", state: "compromised" },
    { type: "edge-state", edgeId: "ec2-to-role", state: "active" },
    { type: "score", delta: 150 },
    { type: "unlock-artifact", artifactId: "trust-policy-doc" },
    { type: "unlock-action", actionId: "show-blast-radius" },
    { type: "unlock-action", actionId: "restrict-trust-policy" },
    { type: "recommend-action", actionId: "show-blast-radius" },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "🔴 Encontramos el problema. La trust policy usa Principal ':root' — eso permite que CUALQUIER usuario de la cuenta asuma este rol. Es la causa raíz de la escalada.",
        timestamp: "now",
      },
    },
  ],

  "show-blast-radius": [
    { type: "node-state", nodeId: "s3-bucket", state: "suspicious" },
    { type: "edge-state", edgeId: "role-to-s3", state: "discovered" },
    { type: "score", delta: 80 },
    { type: "unlock-action", actionId: "disable-access-key" },
    { type: "unlock-action", actionId: "revoke-session" },
    { type: "unlock-action", actionId: "isolate-node-ec2" },
    { type: "recommend-action", actionId: "revoke-session" },
    {
      type: "chat",
      message: {
        role: "threat-intel",
        text: "Blast radius confirmado: s3://prod-data-bucket está en riesgo. Contiene credenciales de DB y PII. El atacante intentó GetObject a las 03:48 — fue denegado por permisos, pero la ventana sigue abierta.",
        timestamp: "now",
      },
    },
  ],

  "revoke-session": [
    { type: "node-state", nodeId: "iam-service-account", state: "contained" },
    { type: "score", delta: 100 },
    { type: "threat", delta: -1 },
    { type: "recommend-action", actionId: "disable-access-key" },
    {
      type: "chat",
      message: {
        role: "iam-team",
        text: "✓ Sesiones activas revocadas. La sesión de 03:47 ya no es válida. El atacante necesitará re-autenticarse — ventana cerrada temporalmente.",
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
        text: "✓ Access key deshabilitada. Nuevo acceso bloqueado. Recordá que sesiones existentes pueden persistir hasta 1h — asegurate de haber revocado primero.",
        timestamp: "now",
      },
    },
  ],

  "isolate-node-ec2": [
    { type: "node-state", nodeId: "ec2-instance", state: "contained" },
    { type: "edge-state", edgeId: "iam-to-ec2", state: "blocked" },
    { type: "edge-state", edgeId: "ec2-to-role", state: "blocked" },
    { type: "score", delta: 100 },
    { type: "threat", delta: -1 },
    { type: "recommend-action", actionId: "restrict-trust-policy" },
    {
      type: "chat",
      message: {
        role: "cloud-ops",
        text: "⚠ EC2 aislado. Network ACL actualizado. Ojo: esa instancia servía tráfico de producción — puede haber impacto de negocio. Coordiná con el equipo de infra.",
        timestamp: "now",
      },
    },
  ],

  "restrict-trust-policy": [
    { type: "node-state", nodeId: "app-server-role", state: "contained" },
    { type: "node-state", nodeId: "s3-bucket", state: "safe" },
    { type: "edge-state", edgeId: "ec2-to-role", state: "blocked" },
    { type: "edge-state", edgeId: "role-to-s3", state: "blocked" },
    { type: "score", delta: 200 },
    { type: "threat", delta: -2 },
    {
      type: "chat",
      message: {
        role: "security-lead",
        text: "✓ Trust policy corregida. Principal restringido al ARN específico. Esta era la causa raíz — sin esta acción, el mismo ataque podría repetirse. Bien ejecutado.",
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
      "Deshabilitaste el access key sin trazar el attack-path primero. Perdiste evidencia de sesión activa.",
  },
  "isolate-node-ec2": {
    requiredFirst: ["show-blast-radius"],
    penalty: -60,
    warningMessage:
      "Aislaste el EC2 sin calcular el blast radius. El EC2 servía tráfico de producción — impacto no calculado.",
  },
}
