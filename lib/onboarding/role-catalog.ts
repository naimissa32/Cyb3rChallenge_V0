/**
 * Role Catalog — Fuente de verdad para los roles de la plataforma.
 *
 * Este archivo es el espejo en código del seed de la tabla `roles` en DB.
 * Se usa en los LLM pipelines para evitar un query extra por request.
 *
 * Para agregar un rol nuevo:
 *   1. Agregar el objeto aquí
 *   2. Agregar el INSERT en prisma/seed.ts
 *   3. Ejecutar: npx prisma db seed
 */

export interface RoleDefinition {
  id: string
  name: string
  category: "defender" | "builder" | "attacker" | "risk-manager" | "learner"
  description: string
  narrativeStyle: string
  typicalAttacks: string[]
  metrics: string[]
  difficultyBase: "easy" | "medium" | "hard"
}

export const ROLE_CATALOG: Record<string, RoleDefinition> = {
  "soc-analyst": {
    id: "soc-analyst",
    name: "SOC Analyst",
    category: "defender",
    description: "Monitorea SIEM y responde incidentes.",
    narrativeStyle: "logs, correlación, contención",
    typicalAttacks: [
      "phishing",
      "malware",
      "insider-threat",
      "ransomware",
      "c2-traffic",
      "credential-stuffing",
      "lateral-movement",
    ],
    metrics: [
      "detection_time",
      "correlation_accuracy",
      "escalation_decision",
      "false_positive_rate",
      "containment_time",
    ],
    difficultyBase: "medium",
  },

  "security-engineer": {
    id: "security-engineer",
    name: "Security Engineer",
    category: "builder",
    description: "Asegura infraestructura y cloud.",
    narrativeStyle: "configuración técnica, IAM, hardening",
    typicalAttacks: [
      "ssrf",
      "k8s-rbac-misconfig",
      "secrets-exposure",
      "iam-misconfig",
      "db-vulnerability",
      "container-escape",
      "cloud-storage-exposure",
    ],
    metrics: [
      "containment_time",
      "hardening_quality",
      "root_cause_identification",
      "config_errors",
      "patch_accuracy",
    ],
    difficultyBase: "medium",
  },

  devsecops: {
    id: "devsecops",
    name: "DevSecOps / AppSec",
    category: "builder",
    description: "Integra seguridad en pipelines y aplicaciones.",
    narrativeStyle: "ci/cd, supply chain, IaC",
    typicalAttacks: [
      "supply-chain",
      "ci-cd-vulnerability",
      "malicious-dependency",
      "sql-injection",
      "insecure-iac",
      "secrets-in-code",
      "api-vulnerability",
    ],
    metrics: [
      "pipeline_detection_time",
      "patching_accuracy",
      "dependency_identification",
      "merge_security",
      "iac_compliance",
    ],
    difficultyBase: "medium",
  },

  "red-team": {
    id: "red-team",
    name: "Red Team / Pentester",
    category: "attacker",
    description: "Simula ataques para encontrar brechas.",
    narrativeStyle: "explotación, pivoting, escalación",
    typicalAttacks: [
      "ssrf-exploit",
      "pivoting",
      "privilege-escalation",
      "credential-stuffing",
      "data-exfiltration",
      "persistence",
      "living-off-the-land",
    ],
    metrics: [
      "exploit_success_time",
      "noise_level",
      "attack_creativity",
      "coverage",
      "detection_evasion",
    ],
    difficultyBase: "hard",
  },

  ciso: {
    id: "ciso",
    name: "CISO / Risk Manager",
    category: "risk-manager",
    description: "Gestiona riesgos y comunicación estratégica.",
    narrativeStyle: "estratégico, board, regulatorio",
    typicalAttacks: [
      "data-breach",
      "ransomware",
      "insider-leak",
      "supply-chain",
      "regulatory-incident",
      "apt",
      "business-email-compromise",
    ],
    metrics: [
      "decision_time",
      "communication_clarity",
      "risk_prioritization",
      "business_security_balance",
      "regulatory_compliance",
    ],
    difficultyBase: "hard",
  },

  learner: {
    id: "learner",
    name: "Learner / Estudiante",
    category: "learner",
    description: "Aprende fundamentos de seguridad.",
    narrativeStyle: "guiado, hints, pedagógico",
    typicalAttacks: [
      "basic-phishing",
      "simple-sqli",
      "basic-malware",
      "ransomware-simulation",
      "owasp-top10",
    ],
    metrics: [
      "concept_comprehension",
      "reaction_time",
      "hint_usage",
      "progressive_learning",
    ],
    difficultyBase: "easy",
  },
}

/** Array ordenado para la UI de onboarding */
export const ROLE_CATALOG_LIST: RoleDefinition[] = [
  ROLE_CATALOG["soc-analyst"]!,
  ROLE_CATALOG["security-engineer"]!,
  ROLE_CATALOG["devsecops"]!,
  ROLE_CATALOG["red-team"]!,
  ROLE_CATALOG["ciso"]!,
  ROLE_CATALOG["learner"]!,
]

export type UserRoleId = keyof typeof ROLE_CATALOG
