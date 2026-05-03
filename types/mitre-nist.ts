import type { TrapArchetype } from "@/types/simulation"

// ─── MITRE ATT&CK identifiers ──────────────────────────────────────────────

/**
 * Tactic IDs de MITRE ATT&CK Enterprise Matrix.
 * Los 12 que cubren el scope del producto (IR-focused).
 */
export type MitreTacticId =
  | "TA0001" // Initial Access
  | "TA0002" // Execution
  | "TA0003" // Persistence
  | "TA0004" // Privilege Escalation
  | "TA0005" // Defense Evasion
  | "TA0006" // Credential Access
  | "TA0007" // Discovery
  | "TA0008" // Lateral Movement
  | "TA0009" // Collection
  | "TA0010" // Exfiltration
  | "TA0011" // Command and Control
  | "TA0040" // Impact

/**
 * Técnica ID en formato "T1234" o sub-técnica "T1234.001".
 * String (no union exhaustiva) porque hay +600 técnicas — el catálogo
 * solo cubre las 10 más relevantes para el producto.
 */
export type MitreTechniqueId = string

// ─── Artifact constraint ───────────────────────────────────────────────────

/**
 * Un artifact que DEBE estar presente en el scenario cuando se usa esta técnica.
 * Usado por el prompt builder (como MUST) y por el validator (como check post-gen).
 */
export interface RequiredArtifact {
  /** Debe coincidir con los kinds disponibles en el tipo Artifact */
  kind: "cloudtrail" | "trust-policy" | "timeline" | "terminal-output"
  /** Descripción de qué debe contener — inyectada en el prompt como constraint */
  description: string
  /**
   * Términos que deben aparecer en artifact.content (OR logic, case-insensitive).
   * Al menos 1 de estos términos debe estar presente.
   * Ejemplo: ["AssumeRole", "sts:AssumeRole"] para T1078 en AWS.
   */
  keyTerms: string[]
}

// ─── Key indicator ────────────────────────────────────────────────────────

/**
 * Un IoC o indicador de compromiso específico de esta técnica.
 * El validator verifica que al menos 1 indicator aparezca en
 * artifacts o en terminalOutput de las acciones.
 */
export interface KeyIndicator {
  /** Nombre del indicator (para feedback educativo y logs) */
  name: string
  /** Términos que representan este indicator (OR logic, case-insensitive) */
  terms: string[]
  /** En qué fase NIST este indicator es más relevante */
  nistPhase: "detection" | "containment" | "eradication" | "recovery"
}

// ─── Canonical trap ───────────────────────────────────────────────────────

/**
 * Una trap que es semánticamente correcta para UNA FASE específica
 * cuando se responde a ESTA técnica.
 *
 * El archetype es universal (derivado de NIST) — el contenido narrativo
 * es específico de la técnica.
 */
export interface CanonicalTrap {
  archetype: TrapArchetype
  /** En qué fase NIST ocurre esta trap */
  nistPhase: "detection" | "containment" | "eradication" | "recovery" | "post-incident"
  /**
   * Cómo se manifiesta esta trap para ESTA técnica concreta.
   * Inyectada en el prompt para que el LLM genere la trap con el contexto correcto.
   */
  techniqueSpecificDescription: string
}

// ─── NIST phase constraints ───────────────────────────────────────────────

/**
 * Constraints por fase NIST 800-61 para una técnica MITRE específica.
 * La estructura (orden de fases, tipo de trap) es NIST-derivada.
 * El contenido (qué artifacts, qué IoCs) es MITRE-derivado.
 *
 * Todas las fases son opcionales — solo incluir las que tienen
 * constraints específicos para esta técnica.
 */
export interface NistPhaseConstraints {
  /** NIST Detection & Analysis */
  detection?: {
    /** Qué DEBE ocurrir — inyectado en prompt como MUST */
    requiredActions: string[]
    /** Qué NO debe ocurrir — inyectado en prompt como FORBIDDEN */
    forbiddenPatterns: string[]
    /** Traps canónicas para esta fase con esta técnica */
    canonicalTraps: CanonicalTrap[]
  }
  /** NIST Containment */
  containment?: {
    requiredActions: string[]
    forbiddenPatterns: string[]
    canonicalTraps: CanonicalTrap[]
  }
  /** NIST Eradication */
  eradication?: {
    requiredActions: string[]
    forbiddenPatterns: string[]
    canonicalTraps: CanonicalTrap[]
  }
  /** NIST Recovery */
  recovery?: {
    requiredActions: string[]
    forbiddenPatterns: string[]
    canonicalTraps: CanonicalTrap[]
  }
  /** NIST Post-Incident Activity */
  postIncident?: {
    requiredActions: string[]
    forbiddenPatterns: string[]
    canonicalTraps: CanonicalTrap[]
  }
}

// ─── Full catalog entry ───────────────────────────────────────────────────

/**
 * Entry completo del catálogo: técnica MITRE + constraints NIST por fase.
 *
 * Diseñado para:
 * 1. Inyectarse en scenario-prompt-builder.ts como HARD CONSTRAINTS
 * 2. Pasarse a scenario-quality-validator.ts para validación post-generación
 * 3. Tagear SimulationScenario en DB para cobertura y catálogo
 */
export interface NistMappingEntry {
  /** ID de la técnica principal (e.g. "T1566") */
  techniqueId: MitreTechniqueId
  /** Nombre legible (e.g. "Phishing") */
  techniqueName: string
  /** Táctica MITRE a la que pertenece */
  tacticId: MitreTacticId
  /** Nombre legible de la táctica (e.g. "Initial Access") */
  tacticName: string
  /** Sub-técnica si aplica (e.g. "T1566.001") */
  subTechniqueId?: MitreTechniqueId
  /**
   * Artifacts que DEBEN estar en el scenario para esta técnica.
   * El prompt builder los inyecta como REQUIRED.
   * El validator los verifica post-generación.
   */
  requiredArtifacts: RequiredArtifact[]
  /**
   * IoCs/indicators de compromiso específicos de esta técnica.
   * Al menos 1 debe aparecer en artifacts o terminalOutput.
   */
  keyIndicators: KeyIndicator[]
  /**
   * Constraints por fase NIST para esta técnica.
   * Define qué es correcto, qué es trampa, qué está prohibido en cada fase.
   */
  nistPhaseConstraints: NistPhaseConstraints
  /**
   * Categoría del scenario que mejor mapea a esta técnica.
   * Para filtrado en catálogo y matching con UserProgressCache.
   */
  scenarioCategory:
    | "cloud"
    | "identity"
    | "appsec"
    | "network"
    | "supply-chain"
    | "social-eng"
    | "ransomware"
    | "crypto"
    | "ai-security"
    | "ot-ics"
    | "soc-ops"
  /**
   * Tags para matching con UserProgressCache.tagExposure.
   * Permite cobertura tracking por técnica y correlación con challenges existentes.
   */
  tags: string[]
}
