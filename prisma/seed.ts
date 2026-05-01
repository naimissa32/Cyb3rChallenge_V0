/**
 * Prisma Seed — Catalog Challenges
 *
 * Inserts the 24 curated catalog challenges into the database.
 * Each entry gets a minimal but valid Scenario JSON so it's immediately playable.
 *
 * Run: npx prisma db seed
 * Or:  npx tsx prisma/seed.ts
 */

import { PrismaClient } from "@prisma/client"
import { Pool } from "pg"
import { PrismaPg } from "@prisma/adapter-pg"
import { CATALOG_SEED, type CatalogSeedEntry } from "../lib/catalog/seed-challenges"
import { ROLE_CATALOG_LIST } from "../lib/onboarding/role-catalog"
import { CONTEXT_CATALOG_LIST } from "../lib/onboarding/context-catalog"
import { STACK_CATALOG_LIST } from "../lib/onboarding/stack-catalog"
import type { Scenario, SimNode, SimEdge, GameAction, ActionId, Effect } from "../types/simulation"

// ─── Prisma client (standalone, no Next.js globals) ──────────────────────────

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

// ─── Minimal Scenario builder ─────────────────────────────────────────────────

/**
 * Build a minimal but valid Scenario from seed metadata.
 * This gives each challenge enough structure to be fully playable.
 * Quality improves when replaced with LLM-generated content via the generation pipeline.
 */
function buildMinimalScenario(entry: CatalogSeedEntry): Scenario {
  const slug = entry.slug
  const category = entry.category

  // Generic nodes based on category
  const nodes: SimNode[] = buildNodes(category, entry.tags)
  const edges: SimEdge[] = buildEdges(nodes)
  const actions: GameAction[] = buildActions(entry)
  const optimalSequence: ActionId[] = [
    "assess-alert",
    "collect-evidence",
    "analyze-indicators",
    "map-attack",
    "assess-impact",
    "contain-primary",
    "eradicate-root",
    "verify-recover",
    "document-findings",
  ]

  const actionEffects: Partial<Record<ActionId, Effect[]>> = {
    "assess-alert": [
      { type: "node-state", nodeId: nodes[0]?.id ?? "attacker", state: "suspicious" },
      { type: "recommend-action", actionId: "collect-evidence" },
    ],
    "collect-evidence": [
      { type: "node-state", nodeId: nodes[1]?.id ?? "target", state: "analyzing" },
      { type: "recommend-action", actionId: "analyze-indicators" },
      { type: "score", delta: 50 },
    ],
    "analyze-indicators": [
      { type: "node-state", nodeId: nodes[0]?.id ?? "attacker", state: "compromised" },
      { type: "recommend-action", actionId: "map-attack" },
      { type: "score", delta: 75 },
    ],
    "map-attack": [
      { type: "edge-state", edgeId: edges[0]?.id ?? "e1", state: "active" },
      { type: "recommend-action", actionId: "assess-impact" },
      { type: "score", delta: 100 },
    ],
    "assess-impact": [
      { type: "recommend-action", actionId: "contain-primary" },
      { type: "score", delta: 75 },
    ],
    "contain-primary": [
      { type: "node-state", nodeId: nodes[0]?.id ?? "attacker", state: "contained" },
      { type: "recommend-action", actionId: "eradicate-root" },
      { type: "score", delta: 150 },
      { type: "threat", delta: -30 },
    ],
    "eradicate-root": [
      { type: "node-state", nodeId: nodes[1]?.id ?? "target", state: "safe" },
      { type: "recommend-action", actionId: "verify-recover" },
      { type: "score", delta: 150 },
      { type: "threat", delta: -40 },
    ],
    "verify-recover": [
      { type: "recommend-action", actionId: "document-findings" },
      { type: "score", delta: 100 },
    ],
    "document-findings": [
      { type: "score", delta: 100 },
      { type: "advance-stage" },
    ],
  }

  return {
    id: slug,
    title: entry.title,
    subtitle: entry.subtitle,
    narrative: entry.narrative,
    difficulty: entry.difficulty,
    category,
    estimatedMinutes: entry.difficulty === "easy" ? "8" : entry.difficulty === "medium" ? "12" : "18",
    objectives: buildObjectives(entry),
    stages: [
      { id: "alert", label: "Alerta Inicial", objective: "Evaluá la alerta y determiná su severidad", durationSeconds: 240 },
      { id: "investigation", label: "Investigación", objective: "Recolectá evidencia y analizá indicadores", durationSeconds: 360 },
      { id: "discovery", label: "Descubrimiento", objective: "Mapeá el vector de ataque completo", durationSeconds: 300 },
      { id: "containment", label: "Contención", objective: "Contené la amenaza y erradicá el acceso", durationSeconds: 300 },
      { id: "debrief", label: "Debrief", objective: "Revisá tu desempeño y aprendizajes", durationSeconds: 0 },
    ],
    nodes,
    edges,
    actions,
    artifacts: buildArtifacts(entry),
    attackerEvents: [
      {
        id: "escalation-1",
        triggerAfterSeconds: 120,
        triggerIfStageIs: "investigation",
        effects: [
          { type: "threat", delta: 20 },
          {
            type: "chat",
            message: {
              role: "security-lead",
              roleLabel: "Security Lead",
              text: `⚠️ El atacante sigue activo. Necesitamos movernos más rápido. ¿Ya tenés suficiente evidencia para avanzar?`,
              timestamp: new Date().toISOString(),
            },
          },
        ],
      },
      {
        id: "escalation-2",
        triggerAfterSeconds: 300,
        triggerIfStageIs: "discovery",
        effects: [
          { type: "threat", delta: 25 },
          {
            type: "chat",
            message: {
              role: "iam-team",
              roleLabel: "IAM Team",
              text: `🚨 Detectamos actividad adicional. El atacante está expandiendo su foothold. Priorizá la contención.`,
              timestamp: new Date().toISOString(),
            },
          },
        ],
      },
    ],
    initialChat: buildInitialChat(entry),
    actionEffects,
    optimalSequence,
    actionFeedback: {
      "assess-alert": {
        correctFeedback: "Correcto — evaluar la alerta primero establece el contexto para todas las decisiones siguientes.",
        prematureFeedback: "Evaluar la alerta es siempre el primer paso. Sin contexto, las acciones siguientes pueden ser imprecisas.",
        skillTested: "Metodología",
      },
      "contain-primary": {
        correctFeedback: "Buena decisión — contener antes de que el atacante escale su acceso.",
        prematureFeedback: "Contener sin mapear el ataque puede dejar vectores de acceso abiertos.",
        skillTested: "Evaluación de Riesgo",
      },
      "document-findings": {
        correctFeedback: "Excelente — documentar los hallazgos es esencial para el aprendizaje organizacional.",
        prematureFeedback: "La documentación es más efectiva después de resolver el incidente completamente.",
        skillTested: "Comunicación",
      },
    },
  }
}

function buildNodes(category: string, tags: string[]): SimNode[] {
  const categoryNodeMap: Record<string, SimNode[]> = {
    cloud: [
      { id: "attacker", kind: "attacker", label: "Threat Actor", sublabel: "External attacker", state: "unknown", icon: "👤" },
      { id: "cloud-resource", kind: "compute", label: "Cloud Resource", sublabel: "Compromised instance", state: "hidden", icon: "☁️" },
      { id: "iam-role", kind: "role", label: "IAM Role", sublabel: "Elevated permissions", state: "hidden", icon: "🔑" },
      { id: "data-store", kind: "data", label: "Data Store", sublabel: "Sensitive data", state: "hidden", icon: "💾" },
    ],
    container: [
      { id: "attacker", kind: "attacker", label: "Threat Actor", sublabel: "External attacker", state: "unknown", icon: "👤" },
      { id: "container", kind: "compute", label: "Container", sublabel: "Compromised pod", state: "hidden", icon: "🐳" },
      { id: "k8s-node", kind: "compute", label: "K8s Node", sublabel: "Host system", state: "hidden", icon: "🖥️" },
      { id: "registry", kind: "data", label: "Registry", sublabel: "Image registry", state: "hidden", icon: "📦" },
    ],
    ransomware: [
      { id: "attacker", kind: "attacker", label: "Ransomware Operator", sublabel: "RaaS group", state: "suspicious", icon: "💀" },
      { id: "workstation", kind: "compute", label: "Workstation", sublabel: "Patient zero", state: "compromised", icon: "💻" },
      { id: "file-server", kind: "compute", label: "File Server", sublabel: "Network share", state: "hidden", icon: "🖥️" },
      { id: "backup", kind: "data", label: "Backup System", sublabel: "Last resort", state: "hidden", icon: "💾" },
    ],
    network: [
      { id: "attacker", kind: "attacker", label: "Threat Actor", sublabel: "Internal/External", state: "unknown", icon: "👤" },
      { id: "perimeter", kind: "compute", label: "Network Perimeter", sublabel: "Entry point", state: "hidden", icon: "🌐" },
      { id: "internal-host", kind: "compute", label: "Internal Host", sublabel: "Lateral movement target", state: "hidden", icon: "🖥️" },
      { id: "critical-data", kind: "data", label: "Critical Assets", sublabel: "Exfiltration target", state: "hidden", icon: "🗄️" },
    ],
    identity: [
      { id: "attacker", kind: "attacker", label: "Threat Actor", sublabel: "Social engineer", state: "unknown", icon: "👤" },
      { id: "identity-provider", kind: "identity", label: "Identity Provider", sublabel: "Auth system", state: "hidden", icon: "🔐" },
      { id: "user-account", kind: "identity", label: "User Account", sublabel: "Compromised identity", state: "hidden", icon: "👤" },
      { id: "protected-resource", kind: "data", label: "Protected Resource", sublabel: "Access target", state: "hidden", icon: "🔒" },
    ],
    "web-api": [
      { id: "attacker", kind: "attacker", label: "Threat Actor", sublabel: "Web attacker", state: "unknown", icon: "👤" },
      { id: "web-app", kind: "compute", label: "Web Application", sublabel: "Vulnerable endpoint", state: "hidden", icon: "🌐" },
      { id: "api-server", kind: "compute", label: "API Server", sublabel: "Backend service", state: "hidden", icon: "⚙️" },
      { id: "database", kind: "data", label: "Database", sublabel: "Sensitive data", state: "hidden", icon: "💾" },
    ],
    "supply-chain": [
      { id: "attacker", kind: "attacker", label: "Supply Chain Actor", sublabel: "Third-party compromise", state: "unknown", icon: "👤" },
      { id: "build-system", kind: "compute", label: "Build System", sublabel: "CI/CD pipeline", state: "hidden", icon: "⚙️" },
      { id: "artifact", kind: "data", label: "Build Artifact", sublabel: "Compromised package", state: "hidden", icon: "📦" },
      { id: "production", kind: "compute", label: "Production", sublabel: "Deployment target", state: "hidden", icon: "🚀" },
    ],
    "apt-zero-day": [
      { id: "attacker", kind: "attacker", label: "APT Actor", sublabel: "Nation-state group", state: "unknown", icon: "🕵️" },
      { id: "initial-access", kind: "compute", label: "Initial Foothold", sublabel: "Exploitation target", state: "hidden", icon: "🎯" },
      { id: "c2-channel", kind: "unknown", label: "C2 Channel", sublabel: "Command & Control", state: "hidden", icon: "📡" },
      { id: "critical-asset", kind: "data", label: "Critical Asset", sublabel: "High-value target", state: "hidden", icon: "🏆" },
    ],
  }

  return categoryNodeMap[category] ?? categoryNodeMap["cloud"]
}

function buildEdges(nodes: SimNode[]): SimEdge[] {
  if (nodes.length < 2) return []
  const edges: SimEdge[] = []
  for (let i = 0; i < nodes.length - 1; i++) {
    edges.push({
      id: `e${i + 1}`,
      source: nodes[i].id,
      target: nodes[i + 1].id,
      kind: i === 0 ? "credential-leak" : i === 1 ? "lateral-movement" : "api-call",
      label: i === 0 ? "Initial access" : i === 1 ? "Lateral movement" : "Data access",
      state: "hidden",
    })
  }
  return edges
}

function buildActions(entry: CatalogSeedEntry): GameAction[] {
  const actions: GameAction[] = [
    {
      id: "assess-alert",
      label: "Evaluar alerta",
      description: "Revisá los detalles de la alerta inicial y determiná su severidad.",
      command: "check-alert --severity",
      terminalOutput: [
        { kind: "system", text: "$ check-alert --severity" },
        { kind: "output", text: `⚠ Alerta detectada: ${entry.title}` },
        { kind: "output", text: `  Categoría: ${entry.category.toUpperCase()}` },
        { kind: "output", text: `  Severidad: ${entry.difficulty === "hard" ? "CRÍTICA" : entry.difficulty === "medium" ? "ALTA" : "MEDIA"}` },
        { kind: "highlight", text: "→ Alerta confirmada. Iniciando respuesta." },
      ],
      state: "recommended",
    },
    {
      id: "collect-evidence",
      label: "Recolectar evidencia",
      description: "Preservá logs y artefactos relevantes antes de que se sobrescriban.",
      command: "collect-logs --preserve --all",
      terminalOutput: [
        { kind: "system", text: "$ collect-logs --preserve --all" },
        { kind: "output", text: "Recolectando logs del sistema..." },
        { kind: "output", text: "✓ Logs de autenticación capturados" },
        { kind: "output", text: "✓ Network flow data guardado" },
        { kind: "highlight", text: "→ Evidencia preservada correctamente." },
      ],
      state: "locked",
    },
    {
      id: "analyze-indicators",
      label: "Analizar indicadores",
      description: "Identificá IOCs (Indicators of Compromise) en los logs recolectados.",
      command: "analyze-ioc --deep",
      terminalOutput: [
        { kind: "system", text: "$ analyze-ioc --deep" },
        { kind: "output", text: "Analizando indicadores de compromiso..." },
        { kind: "output", text: `  Tags relevantes: ${entry.tags.slice(0, 3).join(", ")}` },
        { kind: "warn", text: "⚠ Actividad maliciosa confirmada" },
        { kind: "highlight", text: "→ IOCs identificados. Mapeá el ataque completo." },
      ],
      state: "locked",
    },
    {
      id: "map-attack",
      label: "Mapear ataque",
      description: "Trazá el camino completo del atacante desde el acceso inicial.",
      command: "map-attack-chain --timeline",
      terminalOutput: [
        { kind: "system", text: "$ map-attack-chain --timeline" },
        { kind: "output", text: "Construyendo timeline del ataque..." },
        { kind: "output", text: "  T+00m: Acceso inicial detectado" },
        { kind: "output", text: "  T+15m: Movimiento lateral confirmado" },
        { kind: "output", text: "  T+30m: Acceso a datos sensibles" },
        { kind: "highlight", text: "→ Vector de ataque mapeado completamente." },
      ],
      state: "locked",
    },
    {
      id: "assess-impact",
      label: "Evaluar impacto",
      description: "Determiná qué sistemas y datos fueron afectados.",
      command: "assess-impact --scope full",
      terminalOutput: [
        { kind: "system", text: "$ assess-impact --scope full" },
        { kind: "output", text: "Evaluando alcance del impacto..." },
        { kind: "output", text: "  Sistemas afectados: verificando..." },
        { kind: "output", text: "  Datos en riesgo: analizando..." },
        { kind: "highlight", text: "→ Impacto evaluado. Procedé con la contención." },
      ],
      state: "locked",
    },
    {
      id: "contain-primary",
      label: "Contención primaria",
      description: "Bloqueá el acceso del atacante y aisla los sistemas comprometidos.",
      command: "contain --isolate --block-access",
      terminalOutput: [
        { kind: "system", text: "$ contain --isolate --block-access" },
        { kind: "output", text: "Ejecutando contención..." },
        { kind: "output", text: "✓ Acceso bloqueado" },
        { kind: "output", text: "✓ Sistemas aislados de la red" },
        { kind: "highlight", text: "→ Contención exitosa. Procedé con erradicación." },
      ],
      state: "locked",
    },
    {
      id: "eradicate-root",
      label: "Erradicación",
      description: "Eliminá la causa raíz y cualquier persistencia del atacante.",
      command: "eradicate --root-cause --persistence",
      terminalOutput: [
        { kind: "system", text: "$ eradicate --root-cause --persistence" },
        { kind: "output", text: "Eliminando acceso persistente..." },
        { kind: "output", text: "✓ Backdoors removidos" },
        { kind: "output", text: "✓ Credenciales comprometidas rotadas" },
        { kind: "highlight", text: "→ Causa raíz eliminada. Verificá la recuperación." },
      ],
      state: "locked",
    },
    {
      id: "verify-recover",
      label: "Verificar recuperación",
      description: "Confirmá que los sistemas están limpios y operativos nuevamente.",
      command: "verify-clean --all-systems",
      terminalOutput: [
        { kind: "system", text: "$ verify-clean --all-systems" },
        { kind: "output", text: "Verificando estado de los sistemas..." },
        { kind: "output", text: "✓ Todos los sistemas operativos" },
        { kind: "output", text: "✓ No se detecta actividad maliciosa residual" },
        { kind: "highlight", text: "→ Recuperación verificada. Documentá los hallazgos." },
      ],
      state: "locked",
    },
    {
      id: "document-findings",
      label: "Documentar hallazgos",
      description: "Generá el reporte post-incidente para el equipo.",
      command: "generate-report --post-incident",
      terminalOutput: [
        { kind: "system", text: "$ generate-report --post-incident" },
        { kind: "output", text: "Generando reporte..." },
        { kind: "output", text: "✓ Timeline documentado" },
        { kind: "output", text: "✓ Lecciones aprendidas registradas" },
        { kind: "highlight", text: "→ Reporte completado. Incidente cerrado." },
      ],
      state: "locked",
    },
    {
      id: "status",
      label: "Estado del incidente",
      description: "Revisá el estado actual del incidente y el progreso de la respuesta.",
      command: "status --all",
      terminalOutput: [
        { kind: "system", text: "$ status --all" },
        { kind: "output", text: "Estado actual del incidente:" },
        { kind: "output", text: `  Scenario: ${entry.title}` },
        { kind: "output", text: `  Dificultad: ${entry.difficulty}` },
        { kind: "output", text: "  Estado: En progreso" },
      ],
      state: "available",
    },
  ]
  return actions
}

function buildObjectives(entry: CatalogSeedEntry): string[] {
  const categoryObjectives: Record<string, string[]> = {
    cloud: ["Identificar el vector de acceso inicial en el entorno cloud", "Contener el acceso no autorizado a recursos cloud", "Evaluar el impacto en datos y servicios afectados"],
    container: ["Determinar el origen del compromiso del container", "Prevenir el escape al sistema host", "Asegurar el pipeline de CI/CD"],
    ransomware: ["Identificar el paciente cero y el vector de infección", "Contener la propagación del ransomware", "Evaluar la viabilidad de recuperación de datos"],
    network: ["Trazar el movimiento lateral en la red", "Identificar todos los sistemas comprometidos", "Bloquear los canales de comunicación del atacante"],
    identity: ["Identificar las credenciales comprometidas", "Revocar el acceso no autorizado", "Fortalecer los controles de identidad"],
    "web-api": ["Identificar la vulnerabilidad explotada", "Evaluar el alcance del acceso no autorizado", "Parchear y verificar la corrección"],
    "supply-chain": ["Identificar el componente comprometido en la cadena de suministro", "Evaluar el impacto en sistemas downstream", "Implementar controles de verificación de integridad"],
    "apt-zero-day": ["Detectar indicadores del grupo APT", "Identificar el zero-day explotado", "Contener al adversario sin alertarlo"],
  }
  return categoryObjectives[entry.category] ?? [
    "Evaluar y contener la amenaza identificada",
    "Identificar el impacto completo del incidente",
    "Documentar hallazgos y lecciones aprendidas",
  ]
}

function buildArtifacts(entry: CatalogSeedEntry): Array<{
  id: string
  kind: "cloudtrail" | "trust-policy" | "timeline" | "terminal-output"
  title: string
  content: string
  visibleOnStart: boolean
}> {
  return [
    {
      id: "initial-alert",
      kind: "terminal-output",
      title: "Alerta Inicial — SIEM",
      content: `ALERTA: ${entry.title}
==========================================
Timestamp: ${new Date().toISOString()}
Severidad: ${entry.difficulty === "hard" ? "CRÍTICA" : entry.difficulty === "medium" ? "ALTA" : "MEDIA"}
Categoría: ${entry.category.toUpperCase()}

Descripción: ${entry.subtitle}

Fuente: ${entry.inspiredSource}
${entry.inspiredCve ? `CVE relacionado: ${entry.inspiredCve}` : ""}

Tags: ${entry.tags.join(", ")}
==========================================
ACCIÓN REQUERIDA: Iniciar respuesta al incidente`,
      visibleOnStart: true,
    },
    {
      id: "incident-context",
      kind: "timeline",
      title: "Contexto del Incidente",
      content: `INCIDENTE: ${entry.title}

${entry.narrative}

---
HEADLINE DE REFERENCIA:
"${entry.inspiredHeadline}"

Fuente: ${entry.inspiredSource}
URL: ${entry.inspiredUrl}`,
      visibleOnStart: false,
    },
  ]
}

function buildInitialChat(entry: CatalogSeedEntry): Array<{
  role: "security-lead" | "iam-team" | "cloud-ops" | "threat-intel"
  roleLabel?: string
  text: string
  timestamp: string
  highlight?: string[]
}> {
  const timestamp = new Date().toISOString()
  return [
    {
      role: "security-lead",
      roleLabel: "Security Lead",
      text: `🚨 Atención equipo — tenemos un incidente activo: **${entry.title}**. ${entry.subtitle}. Comenzá evaluando la alerta inicial.`,
      timestamp,
      highlight: ["incidente activo", entry.title],
    },
    {
      role: "threat-intel",
      roleLabel: "Threat Intel",
      text: `Contexto relevante: ${entry.inspiredHeadline}. Fuente: ${entry.inspiredSource}. ${entry.inspiredCve ? `CVE: ${entry.inspiredCve}.` : ""} Tenemos experiencia previa con este vector.`,
      timestamp,
    },
  ]
}

// ─── Main seed function ───────────────────────────────────────────────────────

async function seedCatalogs(): Promise<void> {
  console.log("📋 Seeding onboarding catalogs...\n")

  // Roles
  for (const role of ROLE_CATALOG_LIST) {
    await prisma.role.upsert({
      where: { id: role.id },
      create: {
        id: role.id,
        name: role.name,
        category: role.category,
        description: role.description,
        narrativeStyle: role.narrativeStyle,
        difficultyBase: role.difficultyBase,
        typicalAttacks: role.typicalAttacks,
        metrics: role.metrics,
      },
      update: {
        name: role.name,
        category: role.category,
        description: role.description,
        narrativeStyle: role.narrativeStyle,
        difficultyBase: role.difficultyBase,
        typicalAttacks: role.typicalAttacks,
        metrics: role.metrics,
      },
    })
    console.log(`  ✓ [role]    ${role.id}`)
  }

  // Contexts
  for (const ctx of CONTEXT_CATALOG_LIST) {
    await prisma.context.upsert({
      where: { id: ctx.id },
      create: { id: ctx.id, label: ctx.label, description: ctx.description },
      update: { label: ctx.label, description: ctx.description },
    })
    console.log(`  ✓ [context] ${ctx.id}`)
  }

  // Stacks
  for (const stack of STACK_CATALOG_LIST) {
    await prisma.stack.upsert({
      where: { id: stack.id },
      create: { id: stack.id, label: stack.label, group: stack.group },
      update: { label: stack.label, group: stack.group },
    })
    console.log(`  ✓ [stack]   ${stack.id}`)
  }

  console.log(`\n  Roles: ${ROLE_CATALOG_LIST.length} | Contexts: ${CONTEXT_CATALOG_LIST.length} | Stacks: ${STACK_CATALOG_LIST.length}\n`)
}

async function main(): Promise<void> {
  await seedCatalogs()

  console.log("🌱 Seeding catalog challenges...\n")

  let created = 0
  let skipped = 0
  let errors = 0

  for (const entry of CATALOG_SEED) {
    try {
      const scenario = buildMinimalScenario(entry)
      const dataJson = JSON.stringify(scenario)

      await prisma.simulationScenario.upsert({
        where: { slug: entry.slug },
        create: {
          slug: entry.slug,
          title: entry.title,
          subtitle: entry.subtitle,
          narrative: entry.narrative,
          difficulty: entry.difficulty,
          category: entry.category,
          isCatalog: true,
          status: "catalog",
          data: dataJson,
          inspiredCve: entry.inspiredCve,
          inspiredSource: entry.inspiredSource,
          inspiredUrl: entry.inspiredUrl,
          inspiredHeadline: entry.inspiredHeadline,
          tags: entry.tags,
          relevantStacks: entry.relevantStacks,
          relevantRoles: entry.relevantRoles,
        },
        update: {
          title: entry.title,
          subtitle: entry.subtitle,
          narrative: entry.narrative,
          difficulty: entry.difficulty,
          category: entry.category,
          isCatalog: true,
          status: "catalog",
          inspiredCve: entry.inspiredCve,
          inspiredSource: entry.inspiredSource,
          inspiredUrl: entry.inspiredUrl,
          inspiredHeadline: entry.inspiredHeadline,
          tags: entry.tags,
          relevantStacks: entry.relevantStacks,
          relevantRoles: entry.relevantRoles,
          // Note: data is NOT updated on upsert to preserve LLM-generated content
        },
      })

      console.log(`  ✓ [${entry.category.padEnd(14)}] ${entry.title}`)
      created++
    } catch (error) {
      console.error(`  ✗ [${entry.category.padEnd(14)}] ${entry.title}`)
      console.error(`    Error:`, error instanceof Error ? error.message : String(error))
      errors++
    }
  }

  console.log(`\n🌱 Seed complete:`)
  console.log(`   Created/updated: ${created}`)
  console.log(`   Skipped:         ${skipped}`)
  console.log(`   Errors:          ${errors}`)
  console.log(`   Total:           ${CATALOG_SEED.length}`)
}

main()
  .catch((error) => {
    console.error("Seed failed:", error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    await pool.end()
  })
