/**
 * Tests: Integración MITRE ATT&CK + NIST 800-61
 *
 * Cubre:
 * - Catálogo (lookup, tactic filter, topic inference)
 * - validateNistPhaseConstraints (checks M1–M4)
 */

import { describe, it, expect } from "vitest"
import {
  findNistMapping,
  findByTactic,
  findBestMatchForTopic,
  listCatalogTechniques,
} from "@/lib/mitre/nist-mapping-catalog"
import { validateScenarioQuality } from "@/lib/simulation/scenario-quality-validator"
import type { Scenario, GameAction, Artifact, ChallengeDesign, TrapDefinition } from "@/types/simulation"

// ─────────────────────────────────────────────────────────────────────────────
// Helpers / fixtures
// ─────────────────────────────────────────────────────────────────────────────

const BASE_ACTIONS: GameAction[] = [
  { id: "assess-alert",       label: "Evaluar alerta",       description: "Evaluar", command: "assess-alert",       terminalOutput: [], state: "available" },
  { id: "collect-evidence",   label: "Recolectar evidencia", description: "Collect", command: "collect-evidence",   terminalOutput: [], state: "available" },
  { id: "analyze-indicators", label: "Analizar IoCs",        description: "Analyze", command: "analyze-indicators", terminalOutput: [], state: "available" },
  { id: "contain-primary",    label: "Contención primaria",  description: "Contain", command: "contain-primary",    terminalOutput: [], state: "available" },
  { id: "eradicate-root",     label: "Erradicar causa raíz", description: "Eradicate", command: "eradicate-root",   terminalOutput: [], state: "available" },
  { id: "document-findings",  label: "Documentar",           description: "Document", command: "document-findings", terminalOutput: [], state: "available" },
  { id: "status",             label: "Estado actual",        description: "Status",  command: "status",             terminalOutput: [], state: "available" },
]

const BASE_OPTIMAL_SEQUENCE = [
  "assess-alert",
  "collect-evidence",
  "analyze-indicators",
  "contain-primary",
  "eradicate-root",
  "document-findings",
] as const

/** Artifacts que satisfacen los requiredArtifacts de T1566 (Phishing) */
const PHISHING_ARTIFACTS: Artifact[] = [
  {
    id: "art-email",
    kind: "timeline",
    title: "Email headers",
    content: "From: attacker@evil.com\nReply-To: harvest@evil.com\nSPF: fail\nDKIM: fail\nReceived: ...",
    visibleOnStart: true,
  },
  {
    id: "art-auth",
    kind: "cloudtrail",
    title: "Auth log",
    content: "user@corp.com authentication from geo: Brazil (unusual location) IP: 203.0.113.42 sign-in",
    visibleOnStart: false,
  },
]

const MINIMAL_CHALLENGE_DESIGN: ChallengeDesign = {
  hiloConductor: "Atacante comprometió credenciales via phishing y accedió a sistemas internos.",
  narrativeFrame: "A",
  fictionalContext: {
    companyName: "FinTech SA",
    companySector: "Fintech, 300 empleados",
    caseNumber: "INC-2026-0001",
    stakes: "El regulador audita mañana",
    timeContext: "02:15 UTC, lunes",
  },
  attackerProfile: "apt-persistent",
  trapMap: {},
  debriefNarrative: {
    outcome: "success",
    headline: "El equipo contuvo el incidente antes de exfiltración.",
    missedEvidence: [],
    propagatedConsequences: [],
    attackerAchievedGoal: false,
    alternativePath: "Contener antes de analizar habría alertado al atacante.",
  },
}

/** Escenario mínimo válido — pasa los 11 checks originales del validator */
function buildMinimalScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    id: "test-scenario-01",
    title: "Test Scenario",
    subtitle: "Test subtitle",
    category: "cloud",
    difficulty: "medium",
    estimatedMinutes: "20",
    narrative: "Detectamos actividad sospechosa en el sistema. El equipo de seguridad debe investigar.",
    objectives: ["Objetivo de prueba número 1", "Objetivo de prueba número 2"],
    stages: [
      { id: "alert",        label: "Alerta",         objective: "Evaluar la alerta",    durationSeconds: 120 },
      { id: "investigation",label: "Investigación",   objective: "Investigar el incidente", durationSeconds: 300 },
      { id: "containment",  label: "Contención",      objective: "Contener la amenaza",  durationSeconds: 180 },
      { id: "debrief",      label: "Cierre",          objective: "Documentar y cerrar",  durationSeconds: 120 },
    ],
    nodes: [
      { id: "n1", kind: "attacker",  label: "Attacker", state: "compromised", icon: "skull" },
      { id: "n2", kind: "identity",  label: "User",     state: "suspicious",  icon: "user" },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2", kind: "credential-leak", state: "discovered" },
    ],
    actions: BASE_ACTIONS,
    actionEffects: {},
    artifacts: [],
    attackerEvents: [],
    initialChat: [
      { role: "security-lead", text: "Incidente detectado en el sistema.", timestamp: "00:00" },
    ],
    optimalSequence: [...BASE_OPTIMAL_SEQUENCE],
    actionFeedback: {
      "assess-alert":       { correctFeedback: "Bien evaluado",         prematureFeedback: "Muy rápido", skillTested: "Metodología" },
      "collect-evidence":   { correctFeedback: "Evidencia recolectada", prematureFeedback: "Sin contexto", skillTested: "Metodología" },
      "analyze-indicators": { correctFeedback: "IoCs analizados",       prematureFeedback: "Sin evidencia", skillTested: "Profundidad técnica" },
      "contain-primary":    { correctFeedback: "Contenido",             prematureFeedback: "Sin análisis", skillTested: "Evaluación de riesgo" },
      "eradicate-root":     { correctFeedback: "Causa raíz eliminada",  prematureFeedback: "Sin scope", skillTested: "Metodología" },
      "document-findings":  { correctFeedback: "Documentado",           prematureFeedback: "Incompleto", skillTested: "Comunicación" },
    },
    ...overrides,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Sección 1 — Catálogo: lookup functions
// ─────────────────────────────────────────────────────────────────────────────

describe("nist-mapping-catalog", () => {
  describe("findNistMapping", () => {
    it("retorna el entry correcto para T1566", () => {
      const entry = findNistMapping("T1566")
      expect(entry).not.toBeNull()
      expect(entry?.techniqueId).toBe("T1566")
      expect(entry?.techniqueName).toBe("Phishing")
      expect(entry?.tacticId).toBe("TA0001")
    })

    it("retorna null para técnica inexistente", () => {
      expect(findNistMapping("T9999")).toBeNull()
    })

    it("retorna entry para todas las técnicas del catálogo", () => {
      const ids = ["T1566", "T1078", "T1190", "T1548", "T1552", "T1021", "T1053", "T1486", "T1059", "T1005"]
      for (const id of ids) {
        const entry = findNistMapping(id)
        expect(entry, `técnica ${id} debe estar en el catálogo`).not.toBeNull()
      }
    })
  })

  describe("findByTactic", () => {
    it("retorna técnicas de TA0001 (Initial Access)", () => {
      const results = findByTactic("TA0001")
      expect(results.length).toBeGreaterThanOrEqual(1)
      const ids = results.map((r) => r.techniqueId)
      expect(ids).toContain("T1566")
    })

    it("retorna array vacío para táctica inexistente", () => {
      expect(findByTactic("TA9999")).toHaveLength(0)
    })
  })

  describe("findBestMatchForTopic", () => {
    it("infiere T1566 para topic de phishing", () => {
      const entry = findBestMatchForTopic("phishing campaign targeting executive accounts")
      expect(entry?.techniqueId).toBe("T1566")
    })

    it("infiere T1486 para topic de ransomware", () => {
      const entry = findBestMatchForTopic("ransomware attack encrypting company files")
      expect(entry?.techniqueId).toBe("T1486")
    })

    it("infiere T1078 para topic de valid accounts", () => {
      const entry = findBestMatchForTopic("compromised valid accounts with stolen credentials")
      expect(entry?.techniqueId).toBe("T1078")
    })

    it("retorna null para topic sin match", () => {
      const entry = findBestMatchForTopic("quantum computing theoretical attack model")
      expect(entry).toBeNull()
    })

    it("no retorna false positives para topic completamente irrelevante", () => {
      const entry = findBestMatchForTopic("pizza delivery optimization algorithm")
      expect(entry).toBeNull()
    })
  })

  describe("listCatalogTechniques", () => {
    it("retorna exactamente 10 técnicas", () => {
      const list = listCatalogTechniques()
      expect(list).toHaveLength(10)
    })

    it("cada entry tiene los campos requeridos", () => {
      const list = listCatalogTechniques()
      for (const item of list) {
        expect(item.techniqueId).toBeTruthy()
        expect(item.techniqueName).toBeTruthy()
        expect(item.tacticId).toBeTruthy()
        expect(item.tacticName).toBeTruthy()
        expect(item.scenarioCategory).toBeTruthy()
      }
    })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Sección 2 — validateScenarioQuality: sin nistMapping (backwards compat)
// ─────────────────────────────────────────────────────────────────────────────

describe("validateScenarioQuality — sin nistMapping", () => {
  it("no introduce nuevos errores en scenario válido sin nistMapping", () => {
    const scenario = buildMinimalScenario({ artifacts: PHISHING_ARTIFACTS })
    const issues = validateScenarioQuality(scenario, "ssr")
    const newCodes = ["MISSING_REQUIRED_ARTIFACT", "NIST_PHASE_SEQUENCE_VIOLATION", "CANONICAL_TRAP_MISSING", "INDICATOR_NOT_IN_ARTIFACTS"]
    const mitreIssues = issues.filter((i) => newCodes.includes(i.code))
    expect(mitreIssues).toHaveLength(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Sección 3 — M1: MISSING_REQUIRED_ARTIFACT
// ─────────────────────────────────────────────────────────────────────────────

describe("M1 — MISSING_REQUIRED_ARTIFACT", () => {
  const t1566 = findNistMapping("T1566")!

  it("no reporta error cuando artifacts satisfacen los requisitos", () => {
    const scenario = buildMinimalScenario({ artifacts: PHISHING_ARTIFACTS })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m1 = issues.filter((i) => i.code === "MISSING_REQUIRED_ARTIFACT")
    expect(m1).toHaveLength(0)
  })

  it("reporta error cuando artifacts están vacíos", () => {
    const scenario = buildMinimalScenario({ artifacts: [] })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m1 = issues.filter((i) => i.code === "MISSING_REQUIRED_ARTIFACT")
    // T1566 requiere 2 artifacts (timeline + cloudtrail)
    expect(m1.length).toBeGreaterThanOrEqual(2)
    expect(m1[0].level).toBe("error")
  })

  it("reporta error cuando kind correcto pero sin keyTerms en el content", () => {
    const scenario = buildMinimalScenario({
      artifacts: [
        { id: "art1", kind: "timeline",    title: "Email log",  content: "generic content", visibleOnStart: true },
        { id: "art2", kind: "cloudtrail",  title: "Cloud log",  content: "generic activity", visibleOnStart: true },
      ],
    })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m1 = issues.filter((i) => i.code === "MISSING_REQUIRED_ARTIFACT")
    expect(m1.length).toBeGreaterThanOrEqual(1)
  })

  it("el mensaje de error incluye techniqueId sin 'T' duplicado", () => {
    const scenario = buildMinimalScenario({ artifacts: [] })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m1 = issues.filter((i) => i.code === "MISSING_REQUIRED_ARTIFACT")
    expect(m1.length).toBeGreaterThan(0)
    // Bug corregido: no debe aparecer "TT1566"
    expect(m1[0].message).not.toContain("TT1566")
    // Debe aparecer "T1566" correctamente
    expect(m1[0].message).toContain("T1566")
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Sección 4 — M2: NIST_PHASE_SEQUENCE_VIOLATION
// ─────────────────────────────────────────────────────────────────────────────

describe("M2 — NIST_PHASE_SEQUENCE_VIOLATION", () => {
  const t1566 = findNistMapping("T1566")!

  it("no reporta error con secuencia NIST correcta", () => {
    const scenario = buildMinimalScenario({
      artifacts: PHISHING_ARTIFACTS,
      optimalSequence: ["assess-alert", "collect-evidence", "analyze-indicators", "contain-primary", "eradicate-root", "document-findings"],
    })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m2 = issues.filter((i) => i.code === "NIST_PHASE_SEQUENCE_VIOLATION")
    expect(m2).toHaveLength(0)
  })

  it("reporta error cuando containment aparece antes de detection", () => {
    const scenario = buildMinimalScenario({
      artifacts: PHISHING_ARTIFACTS,
      optimalSequence: [
        "contain-primary",    // containment primero — viola orden NIST
        "assess-alert",       // detection después
        "collect-evidence",
        "eradicate-root",
        "document-findings",
      ],
    })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m2 = issues.filter((i) => i.code === "NIST_PHASE_SEQUENCE_VIOLATION")
    expect(m2.length).toBeGreaterThan(0)
    expect(m2[0].level).toBe("error")
  })

  it("ignora 'status' en la validación de secuencia", () => {
    const scenario = buildMinimalScenario({
      artifacts: PHISHING_ARTIFACTS,
      optimalSequence: [
        "assess-alert",
        "status",              // auxiliar — debe ignorarse
        "collect-evidence",
        "status",
        "contain-primary",
        "eradicate-root",
        "document-findings",
      ],
    })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m2 = issues.filter((i) => i.code === "NIST_PHASE_SEQUENCE_VIOLATION")
    expect(m2).toHaveLength(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Sección 5 — M3: CANONICAL_TRAP_MISSING
// ─────────────────────────────────────────────────────────────────────────────

describe("M3 — CANONICAL_TRAP_MISSING", () => {
  const t1566 = findNistMapping("T1566")!

  it("no reporta warning cuando hay canonical trap en trapMap", () => {
    const trap: TrapDefinition = {
      archetype: "T2",   // T2 es canonical para T1566 containment
      deliveryMode: "A",
      stageId: "containment",
    }
    const scenario = buildMinimalScenario({
      artifacts: PHISHING_ARTIFACTS,
      challengeDesign: {
        ...MINIMAL_CHALLENGE_DESIGN,
        trapMap: { "contain-primary": trap },
      },
    })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m3 = issues.filter((i) => i.code === "CANONICAL_TRAP_MISSING")
    expect(m3).toHaveLength(0)
  })

  it("reporta warning cuando trapMap está vacío", () => {
    const scenario = buildMinimalScenario({
      artifacts: PHISHING_ARTIFACTS,
      challengeDesign: { ...MINIMAL_CHALLENGE_DESIGN, trapMap: {} },
    })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m3 = issues.filter((i) => i.code === "CANONICAL_TRAP_MISSING")
    expect(m3.length).toBeGreaterThan(0)
    expect(m3[0].level).toBe("warning")
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Sección 6 — M4: INDICATOR_NOT_IN_ARTIFACTS
// ─────────────────────────────────────────────────────────────────────────────

describe("M4 — INDICATOR_NOT_IN_ARTIFACTS", () => {
  const t1566 = findNistMapping("T1566")!

  it("no reporta warning cuando indicators están presentes en artifacts", () => {
    const scenario = buildMinimalScenario({ artifacts: PHISHING_ARTIFACTS })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m4 = issues.filter((i) => i.code === "INDICATOR_NOT_IN_ARTIFACTS")
    expect(m4).toHaveLength(0)
  })

  it("reporta warning cuando artifacts no contienen ningún indicator term", () => {
    const scenario = buildMinimalScenario({
      artifacts: [
        { id: "art1", kind: "timeline", title: "Generic log", content: "generic log content without specific terms", visibleOnStart: true },
      ],
    })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m4 = issues.filter((i) => i.code === "INDICATOR_NOT_IN_ARTIFACTS")
    expect(m4.length).toBeGreaterThan(0)
    expect(m4[0].level).toBe("warning")
  })

  it("encuentra indicators en terminalOutput de actions", () => {
    const actionsWithTerminal: GameAction[] = [
      {
        ...BASE_ACTIONS[0], // assess-alert
        terminalOutput: [
          { kind: "output", text: "SPF fail detected for inbound email from external domain" },
        ],
      },
      ...BASE_ACTIONS.slice(1),
    ]
    const scenario = buildMinimalScenario({
      artifacts: [],
      actions: actionsWithTerminal,
    })
    const issues = validateScenarioQuality(scenario, "ssr", t1566)
    const m4 = issues.filter((i) => i.code === "INDICATOR_NOT_IN_ARTIFACTS")
    expect(m4).toHaveLength(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Sección 7 — Scenario completo bien formado (zero MITRE errors)
// ─────────────────────────────────────────────────────────────────────────────

describe("Scenario completo — cero errores MITRE (level: error)", () => {
  it("un scenario bien formado para T1566 no tiene errores MITRE", () => {
    const t1566 = findNistMapping("T1566")!
    const trap: TrapDefinition = {
      archetype: "T2",
      deliveryMode: "B",
      stageId: "containment",
      socialTrigger: "Debería bloquear solo el remitente, ¿no?",
    }
    const scenario = buildMinimalScenario({
      artifacts: PHISHING_ARTIFACTS,
      challengeDesign: {
        ...MINIMAL_CHALLENGE_DESIGN,
        trapMap: { "contain-primary": trap },
      },
      optimalSequence: ["assess-alert", "collect-evidence", "analyze-indicators", "contain-primary", "eradicate-root", "document-findings"],
    })

    const issues = validateScenarioQuality(scenario, "sr", t1566)
    const mitreErrors = issues.filter(
      (i) => i.code === "MISSING_REQUIRED_ARTIFACT" || i.code === "NIST_PHASE_SEQUENCE_VIOLATION"
    )
    expect(mitreErrors).toHaveLength(0)
  })
})
