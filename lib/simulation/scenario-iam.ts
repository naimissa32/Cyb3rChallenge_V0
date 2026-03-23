import type { Scenario } from "@/types/simulation"
import { ACTION_EFFECTS } from "@/lib/simulation/action-effects"

export const scenarioIAM: Scenario = {
  id: "iam-lateral-movement",
  title: "AWS IAM Compromise",
  subtitle: "Lateral Movement & Privilege Escalation",
  narrative:
    "Se detectó actividad sospechosa en una service account de AWS. Secuencias anómalas de AssumeRole desde una IP externa sugieren compromiso activo. El atacante está moviéndose lateralmente. Contené el acceso antes de que alcance los buckets de producción.",
  difficulty: "medium",
  category: "IAM · Cloud",
  estimatedMinutes: "15–20",
  objectives: [
    "Identificar la identidad comprometida y el vector de acceso",
    "Trazar el camino lateral del atacante en el entorno AWS",
    "Detectar la escalada de privilegios vía trust policy",
    "Contener el acceso antes de que el atacante llegue a S3",
    "Preservar evidencia para análisis forense",
  ],

  stages: [
    {
      id: "alert",
      label: "Alert",
      objective: "Investigar la actividad sospechosa en iam-service-account.",
      durationSeconds: 150,
    },
    {
      id: "investigation",
      label: "Investigation",
      objective: "Trazar el camino del atacante y entender el scope del compromiso.",
      durationSeconds: 150,
    },
    {
      id: "discovery",
      label: "Discovery",
      objective: "Identificar la causa raíz y calcular el blast radius.",
      durationSeconds: 150,
    },
    {
      id: "containment",
      label: "Containment",
      objective: "Contener el acceso en el orden correcto, preservando evidencia.",
      durationSeconds: 150,
    },
    {
      id: "debrief",
      label: "Debrief",
      objective: "Incident closed.",
      durationSeconds: 0,
    },
  ],

  nodes: [
    {
      id: "attacker",
      kind: "attacker",
      label: "Attacker",
      sublabel: "172.16.0.1",
      state: "compromised",
      icon: "☠",
      metadata: {
        ip: "172.16.0.1",
        "first-seen": "2024-01-15 03:44 UTC",
        tools: "aws-cli/2.x",
      },
    },
    {
      id: "iam-service-account",
      kind: "identity",
      label: "iam-service-account",
      sublabel: "AKIA4EXAMPLE3KEY7",
      state: "suspicious",
      icon: "🔑",
      metadata: {
        arn: "arn:aws:iam::123456789:user/svc-app",
        key: "AKIA4EXAMPLE3KEY7",
        status: "ACTIVE",
        "last-used": "03:47 UTC — 172.16.0.1",
      },
    },
    {
      id: "ec2-instance",
      kind: "compute",
      label: "ec2-instance",
      sublabel: "i-0abc123def456",
      state: "hidden",
      icon: "⚙",
      metadata: {
        "instance-id": "i-0abc123def456",
        region: "us-east-1",
        "role-attached": "app-server-role",
        status: "Running",
      },
    },
    {
      id: "app-server-role",
      kind: "role",
      label: "app-server-role",
      sublabel: "IAM Role",
      state: "hidden",
      icon: "🎭",
      metadata: {
        arn: "arn:aws:iam::123456789:role/app-server-role",
        "trust-policy": "MISCONFIGURED — allows :root",
        "last-assumed": "03:47 UTC",
      },
    },
    {
      id: "s3-bucket",
      kind: "data",
      label: "s3-bucket",
      sublabel: "prod-data-bucket",
      state: "hidden",
      icon: "🗄",
      metadata: {
        name: "prod-data-bucket",
        contains: "db-credentials, PII, config",
        "access-via": "app-server-role",
      },
    },
  ],

  edges: [
    {
      id: "attacker-to-iam",
      source: "attacker",
      target: "iam-service-account",
      kind: "credential-leak",
      label: "credential leak",
      state: "active",
    },
    {
      id: "iam-to-ec2",
      source: "iam-service-account",
      target: "ec2-instance",
      kind: "assume-role",
      label: "AssumeRole",
      state: "hidden",
    },
    {
      id: "ec2-to-role",
      source: "ec2-instance",
      target: "app-server-role",
      kind: "trust-exploit",
      label: "trust exploit",
      state: "hidden",
    },
    {
      id: "role-to-s3",
      source: "app-server-role",
      target: "s3-bucket",
      kind: "api-call",
      label: "GetObject",
      state: "hidden",
    },
  ],

  actions: [
    {
      id: "inspect-identity",
      label: "inspect-identity",
      description: "Analizar el IAM user comprometido, sus permisos y actividad reciente.",
      state: "recommended",
    },
    {
      id: "show-cloudtrail",
      label: "show-cloudtrail",
      description: "Ver los logs de CloudTrail de las últimas 2 horas.",
      state: "available",
    },
    {
      id: "trace-attack-path",
      label: "trace-attack-path",
      description: "Trazar el camino de ataque en el grafo.",
      state: "locked",
    },
    {
      id: "inspect-node-ec2",
      label: "inspect-node-ec2",
      description: "Inspeccionar la instancia EC2 comprometida.",
      state: "locked",
    },
    {
      id: "review-trust-policy",
      label: "review-trust-policy",
      description: "Revisar la trust policy de app-server-role.",
      state: "locked",
    },
    {
      id: "show-blast-radius",
      label: "show-blast-radius",
      description: "Calcular qué recursos están en riesgo.",
      state: "locked",
    },
    {
      id: "disable-access-key",
      label: "disable-access-key",
      description: "Deshabilitar el access key comprometido.",
      state: "locked",
    },
    {
      id: "revoke-session",
      label: "revoke-session",
      description: "Revocar las sesiones activas de la service account.",
      state: "locked",
    },
    {
      id: "isolate-node-ec2",
      label: "isolate-node-ec2",
      description: "Aislar la instancia EC2 de la red.",
      state: "locked",
    },
    {
      id: "restrict-trust-policy",
      label: "restrict-trust-policy",
      description: "Corregir la trust policy misconfigured (causa raíz).",
      state: "locked",
    },
    {
      id: "status",
      label: "status",
      description: "Ver el estado actual del incidente.",
      state: "available",
    },
  ],

  artifacts: [
    {
      id: "cloudtrail-initial",
      kind: "cloudtrail",
      title: "CloudTrail — Últimas 2h",
      visibleOnStart: true,
      content: `[03:44:11] GetCallerIdentity   OK        svc-app
[03:47:22] AssumeRole          ⚠ ANOMALY iam-svc-account → app-server-role
           Source IP: 172.16.0.1 (not in baseline)
[03:47:45] ListBuckets         ⚠ FIRST   app-server-role → s3.amazonaws.com
[03:48:03] GetObject ATTEMPT   🔴 CRIT   s3://prod-data-bucket/config/db-credentials.json`,
    },
    {
      id: "trust-policy-doc",
      kind: "trust-policy",
      title: "IAM Trust Policy — app-server-role",
      visibleOnStart: false,
      content: `{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {
      "AWS": "arn:aws:iam::123456789:root"
    },                          ← MISCONFIGURATION
    "Action": "sts:AssumeRole"
  }]
}

⚠ Principal :root allows ANY user in this account
  to assume this role. Fix: specify the exact ARN.`,
    },
    {
      id: "cloudtrail-extended",
      kind: "cloudtrail",
      title: "CloudTrail — Sesión completa del atacante",
      visibleOnStart: false,
      content: `[03:44:11] GetCallerIdentity   OK
[03:46:58] ListRoles           OK        — enumerating roles
[03:47:22] AssumeRole          SUCCESS   → app-server-role
[03:47:30] GetRolePolicy       OK        — reading permissions
[03:47:45] ListBuckets         SUCCESS
[03:48:03] GetObject           ATTEMPT   s3://prod-data-bucket/config/db-credentials.json
[03:48:03] GetObject           DENIED    — insufficient permissions at time of access`,
    },
  ],

  initialChat: [
    {
      role: "security-lead",
      text: "Actividad anómala detectada en AKIA4EXAMPLE3KEY7. Múltiples llamadas AssumeRole desde 172.16.0.1 — IP fuera de baseline. Antes de actuar, necesito que entiendas con qué estamos tratando.",
      timestamp: "03:47 UTC",
      highlight: ["AKIA4EXAMPLE3KEY7", "172.16.0.1"],
    },
  ],

  scope: "AWS us-east-1",
  criticalNodeId: "s3-bucket",
  actionEffects: ACTION_EFFECTS,

  attackerEvents: [
    {
      id: "attacker-pivot-ec2",
      triggerAfterSeconds: 120,
      triggerIfStageIs: "alert",
      effects: [
        {
          type: "chat",
          message: {
            role: "cloud-ops",
            text: "⚠ Detectamos actividad en EC2 correlacionada con esa IP. El atacante pudo haber pivotado a cómputo.",
            timestamp: "03:49 UTC",
          },
        },
        { type: "threat", delta: 1 },
      ],
    },
    {
      id: "attacker-reaches-role",
      triggerAfterSeconds: 240,
      effects: [
        {
          type: "chat",
          message: {
            role: "threat-intel",
            text: "🔴 El atacante explotó la trust policy. app-server-role comprometida. Movete.",
            timestamp: "03:51 UTC",
          },
        },
        { type: "node-state", nodeId: "ec2-instance", state: "compromised" },
        { type: "edge-state", edgeId: "iam-to-ec2", state: "active" },
        { type: "node-state", nodeId: "app-server-role", state: "compromised" },
        { type: "edge-state", edgeId: "ec2-to-role", state: "active" },
        { type: "threat", delta: 1 },
      ],
    },
    {
      id: "attacker-reaches-s3",
      triggerAfterSeconds: 420,
      effects: [
        {
          type: "chat",
          message: {
            role: "security-lead",
            text: "🔴 CRITICAL — El atacante alcanzó s3://prod-data-bucket. Datos potencialmente exfiltrados.",
            timestamp: "03:54 UTC",
          },
        },
        { type: "node-state", nodeId: "s3-bucket", state: "compromised" },
        { type: "edge-state", edgeId: "role-to-s3", state: "active" },
        { type: "threat", delta: 1 },
        { type: "score", delta: -150 },
      ],
    },
  ],
}
