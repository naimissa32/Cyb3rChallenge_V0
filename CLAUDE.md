# CLAUDE.md - Cyb3rChallenge

> Este archivo configura el contexto para Claude Code y otros asistentes de IA trabajando en este proyecto.

---

## 🎯 Producto

**Cyb3rChallenge** es una plataforma de entrenamiento en ciberseguridad que genera simulaciones de Incident Response en tiempo real, ancladas a CVEs y vectores de ataque actuales de la industria.

### Qué es

Una plataforma única sin equivalente en el mercado: challenges de ciberseguridad generados por IA que recrean incidentes reales con la complejidad y presión de una respuesta operacional. El usuario no responde preguntas — *investiga, toma decisiones, y lidera la respuesta a un incidente activo*.

### Problema que resolvemos

- **Skills gap operacional**: Los profesionales de seguridad saben teoría pero no saben responder bajo presión real
- **Training inefectivo**: Los cursos y certificaciones no entrenan el juicio — entrenan memorización
- **Tabletop exercises no escalan**: Requieren facilitador, son caros, no se personalizan, no miden nada
- **Sin feedback cuantificado**: Los equipos no saben en qué están fallando exactamente

### Nuestra solución

Simulaciones de IR generadas por IA que:
- Están **ancladas a amenazas reales actuales** (CVEs recientes, técnicas MITRE ATT&CK en uso)
- Son **completamente personalizadas** por rol, sector, stack tecnológico y nivel de seniority
- **Miden el juicio operacional** con 7 dimensiones de skill profile
- **Escalan sin fricción** — sin facilitador, sin infraestructura, sin scheduling
- Generan **telemetría psicométrica** que identifica exactamente dónde falla el equipo

### Mercado objetivo

- **Geografía**: LATAM first (Argentina, Brasil, México) → Global
- **Usuarios**: SOC Analysts, Security Engineers, DevSecOps, CISOs, Red Team
- **Compradores B2B**: Security Managers, CISOs, universidades, bootcamps de ciberseguridad
- **Individual**: Profesionales que preparan certificaciones (CISSP, CEH, OSCP) o entrevistas técnicas

---

## 🛠 Stack Tecnológico

```yaml
frontend:
  framework: Next.js 16+ (App Router)
  language: TypeScript (strict mode, no any)
  styling: Tailwind CSS v4
  ui_components: shadcn/ui
  state: Zustand (simulation store) + React hooks

backend:
  api: Next.js Route Handlers (App Router)
  database: Supabase (PostgreSQL)
  orm: Prisma (schema en prisma/schema.prisma)
  auth: Supabase Auth
  realtime: Supabase Realtime (futuro multiplayer)
  file_storage: Supabase Storage

ai:
  primary: OpenAI GPT-4.1 (scenario generation, research)
  fallback: Anthropic claude-sonnet-4-5 / claude-haiku-4-5 (contingency)
  research: Tavily (búsqueda de CVEs y threat intel)
  sdk: Vercel AI SDK (@ai-sdk/openai, @ai-sdk/anthropic)

infrastructure:
  hosting: Vercel
  database: Supabase (PostgreSQL vía Prisma)
  analytics: PostHog (opcional)
  payments: Mercado Pago (LATAM) + Stripe (global)
```

---

## 📁 Estructura del Proyecto

```
cyb3rchallenge/
├── app/
│   ├── (auth)/                   # Login, registro
│   ├── (dashboard)/              # Rutas protegidas del usuario
│   ├── onboarding/               # Flujo de onboarding (5 pasos)
│   ├── simulation/               # Flujo de simulación
│   │   └── play/[sessionId]/     # Gameplay en tiempo real
│   └── api/
│       ├── onboarding/           # POST/GET perfil de usuario
│       ├── simulation/
│       │   ├── sessions/         # Crear/guardar sesiones
│       │   ├── suggest/          # Recomendación de próximo challenge
│       │   └── generate/         # Generación de scenario
│       └── news/                 # Cache de noticias de seguridad
│
├── components/
│   ├── ui/                       # shadcn/ui (no modificar directamente)
│   ├── simulation/               # Componentes del gameplay
│   │   ├── brief-screen.tsx      # Pantalla de brief inicial
│   │   ├── action-panel.tsx      # Panel de acciones IR
│   │   ├── attack-graph.tsx      # Grafo de ataque (@xyflow/react)
│   │   ├── terminal.tsx          # Terminal interactiva
│   │   ├── artifact-viewer.tsx   # Visor de logs y artefactos
│   │   ├── chat-panel.tsx        # Chat del equipo de respuesta
│   │   └── debrief-screen.tsx    # Pantalla de resultados
│   └── onboarding/               # Pasos del onboarding
│       ├── step-role.tsx         # Selección de rol
│       ├── step-context.tsx      # Tipo de organización
│       ├── step-stack.tsx        # Stack tecnológico
│       ├── step-experience.tsx   # Nivel y formato preferido
│       └── step-objective.tsx    # Objetivo de entrenamiento
│
├── lib/
│   ├── simulation/
│   │   ├── scenario-generator.ts     # Orquesta el pipeline de generación
│   │   ├── scenario-prompt-builder.ts # Construye el prompt para el LLM
│   │   ├── scenario-parser.ts        # Parsea y valida el JSON del LLM
│   │   ├── scenario-quality-validator.ts # Validación de calidad post-parse
│   │   ├── rubric-engine.ts          # Genera la rúbrica de evaluación
│   │   └── framework-selector.ts    # Deriva el framework (NIST/CIS/ISO)
│   ├── llm/
│   │   ├── openai-client.ts          # Wrapper GPT-4.1
│   │   └── anthropic-client.ts       # Wrapper Anthropic (fallback)
│   ├── onboarding/
│   │   ├── role-catalog.ts           # Catálogo de roles (espejo del seed)
│   │   ├── context-catalog.ts        # Catálogo de contextos org.
│   │   └── stack-catalog.ts          # Catálogo de stacks tecnológicos
│   ├── supabase/
│   │   ├── client.ts                 # Cliente browser
│   │   └── server.ts                 # Cliente server
│   └── db/
│       └── client.ts                 # Singleton Prisma
│
├── store/
│   └── simulation-store.ts           # Estado global de la simulación (Zustand)
│
├── types/
│   ├── simulation.ts                 # Tipos del engine de simulación
│   ├── api.ts                        # ApiResponse<T>, ApiErrorCode
│   └── onboarding.ts                 # Tipos del onboarding
│
└── prisma/
    └── schema.prisma                 # Schema completo de la DB
```

---

## 🎮 Motor de Simulación

### Concepto Central

Un **Scenario** es una simulación de Incident Response completa. No es un quiz. El usuario investiga un incidente activo tomando decisiones en secuencia, como lo haría en una situación real.

### Estructura de un Scenario

```typescript
Scenario {
  // Identidad
  title, subtitle, category, difficulty, estimatedMinutes

  // Narrativa
  narrative        // El brief inicial — qué está pasando
  objectives[]     // Qué debe aprender el jugador
  challengeDesign  // Marco narrativo, empresa ficticia, hilo conductor

  // Grafo de ataque (visualizado con @xyflow/react)
  nodes[]  // Entidades: attacker | identity | compute | role | data | unknown
  edges[]  // Conexiones: credential-leak | lateral-movement | assume-role | trust-exploit | api-call

  // Mecánica de juego
  stages[]         // 4-5 etapas: alert → investigation → [discovery] → containment → debrief
  actions[]        // 7-11 acciones IR fijas con contenido específico del escenario
  actionEffects{}  // Qué cambia en el juego cuando se ejecuta cada acción
  artifacts[]      // Logs, policies, timelines que el jugador puede examinar

  // Presión dinámica
  attackerEvents[] // Eventos que se disparan automáticamente con el tiempo

  // Comunicaciones
  initialChat[]    // Mensajes de briefing del equipo

  // Evaluación
  optimalSequence[]  // Orden óptimo de acciones
  actionFeedback{}   // Feedback por acción (correcto / prematuro)
}
```

### Las 11 Acciones IR (fijas, contenido variable por escenario)

```
assess-alert       → Evaluar la alerta inicial
collect-evidence   → Recolectar evidencia forense
analyze-indicators → Analizar indicadores de compromiso
map-attack         → Mapear el vector de ataque (hard/medium only)
assess-impact      → Evaluar el impacto del incidente (hard/medium only)
contain-primary    → Contención primaria
contain-secondary  → Contención secundaria (hard/medium only)
eradicate-root     → Erradicación de la causa raíz
verify-recover     → Verificar y recuperar (hard/medium only)
document-findings  → Documentar hallazgos → game-over: success
status             → Ver estado actual (auxiliar)
```

**Easy**: 7 acciones, 4 etapas (sin discovery, sin map-attack/assess-impact/contain-secondary/verify-recover)
**Medium/Hard**: 11 acciones, 5 etapas

### Sistema de Trampas (Trap System)

Acciones que parecen correctas pero evalúan sesgos cognitivos:

| Arquetipo | Error | Ejemplo |
|-----------|-------|---------|
| **T1** Urgency Override | Contiene antes de investigar | Aislar servidor antes de recolectar evidencia |
| **T2** Scope Blindspot | Contención parcial, ignora lateral movement | Bloquear sólo el punto de entrada |
| **T3** Evidence Destroyer | Erradica antes de preservar evidencia | Formatear el sistema comprometido primero |
| **T4** False Recovery | Recupera sin confirmar que la amenaza está eliminada | Restaurar backup sin eradicar |
| **T5** Analysis Paralysis | Sigue analizando cuando ya hay que actuar | Seguir investigando mientras el atacante exfiltra |
| **T6** Partial Closure | Documenta superficialmente, sin confirmar causa raíz | Cerrar el ticket sin RCA completo |

**Modos de entrega**:
- **A — Silenciosa**: La acción está disponible, el jugador la elige por intuición errónea
- **B — Presión social**: Un personaje del equipo empuja la acción incorrecta via chat
- **C — Presión por evento**: Un evento del atacante se dispara justo antes, creando urgencia artificial

### Marcos de Evaluación

El framework se deriva del perfil del usuario (sector + tamaño de empresa):
- **NIST 800-61** — Por defecto para la mayoría de los casos
- **CIS IG1** — Empresas pequeñas / bajo presupuesto
- **CIS IG2** — Empresas medianas con programa de seguridad
- **ISO 27001** — Entornos regulados / compliance-heavy

---

## 👤 Perfil de Usuario

### Onboarding (5 pasos)

El perfil capturado en el onboarding alimenta la personalización de todos los challenges:

```typescript
UserProfile {
  roleId          // soc-analyst | security-engineer | devsecops | red-team | ciso | learner
  contextId       // enterprise | medium | startup | independent | gobierno | academia
  experienceLevel // junior | ssr | sr | expert
  preferredFormat // terminal | panel
  defaultDifficulty // easy | medium | hard
  stack[]         // ["aws", "kubernetes", "splunk", "github-actions", ...]
  sector          // Derivado del contextId
  companySize     // Derivado del contextId
  regulations[]   // hipaa | pci-dss | sox | gdpr | none
}
```

### Roles disponibles

| Rol | Categoría | Dificultad base |
|-----|-----------|-----------------|
| SOC Analyst | defender | medium |
| Security Engineer | builder | medium |
| DevSecOps / AppSec | builder | medium |
| Red Team / Pentester | attacker | hard |
| CISO / Risk Manager | risk-manager | hard |
| Learner / Estudiante | learner | easy |

---

## 📊 Sistema de Scoring

### SkillProfile (7 dimensiones, 0-100 cada una)

| Dimensión | Qué mide |
|-----------|----------|
| **speed** | Velocidad de decisión relativa al tiempo disponible |
| **methodology** | Adherencia al orden óptimo de IR |
| **riskAssessment** | Evitar acciones prematuras / trampas |
| **technicalDepth** | Uso del terminal + revisión de artefactos |
| **communication** | Status checks + revisión de chat |
| **correctness** | *(rubric-anchored)* Validez de las decisiones para ESTE ataque específico |
| **pressureResilience** | *(rubric-anchored)* Consistencia antes/después de attacker events |

### Evaluación post-sesión

```
SimulationSession
├── score / maxScore     → Puntaje absoluto y normalizado
├── outcome              → success | failed | timeout
├── actionLog[]          → Log completo de decisiones con timing
├── skillProfile         → 7 dimensiones calculadas
├── rubricId             → Rubric específica del escenario
├── certificateId        → UUID verificable (si superó el umbral)
└── SessionDecisionPoint → Una fila por acción (telemetría psicométrica para IRT en V2)
```

---

## 🤖 Pipeline de Generación de IA

```
1. Input del usuario (topic + role + sector + difficulty + seniority + stack)
   ↓
2. Research Agent (Tavily) → CVEs recientes, técnicas MITRE ATT&CK, IoCs
   ↓
3. Framework Selector → NIST-800-61 | CIS-IG1/IG2 | ISO-27001
   ↓
4. Prompt Builder → Prompt personalizado con contexto del usuario + research
   ↓
5. LLM Call → GPT-4.1 primary | Anthropic Sonnet/Haiku fallback
   ↓
6. Parser → Extrae y valida el JSON del scenario
   ↓
7. Quality Validator → Verifica estructura, unlock chain, score effects
   ↓
8. Rubric Engine → Genera rúbrica de evaluación anclada al framework
   ↓
9. Persist → SimulationScenario + ScenarioRubric en DB
```

### Modelos y casos de uso

| Tarea | Modelo | Por qué |
|-------|--------|---------|
| Scenario generation (todas las dificultades) | GPT-4.1 | Mejor adherencia a JSON estructurado complejo |
| Scenario generation (fallback) | claude-sonnet-4-5 (medium/hard) | Alta calidad narrativa |
| Scenario generation (fallback easy) | claude-haiku-4-5 | 5-10x más rápido que OpenAI para JSON |
| Rubric generation | GPT-4.1 | Razonamiento sobre frameworks de seguridad |
| Research / CVE lookup | GPT-4.1 + Tavily | Necesita reasoning complejo + search |
| PromptAssistant / suggest | claude-haiku-4-5 | Respuestas rápidas, bajo costo |

---

## 🗄 Modelo de Datos (Prisma)

### Tablas principales

```
UserProfile          → Perfil de onboarding del usuario
UserSubscription     → Tier (free | pro | team), límites, seats
UserProgressCache    → Stats por categoría, exposición a tags, slugs recientes

SimulationScenario   → El scenario generado (JSON completo + metadata)
ScenarioRubric       → Rúbrica de evaluación anclada al framework

SimulationSession    → Una partida completada (score, outcome, skillProfile)
EvaluationAudit      → Audit trail inmutable de cada evaluación
SessionDecisionPoint → Telemetría psicométrica por acción (para IRT en V2)

Team                 → Equipo (B2B)
TeamProfile          → Sector, framework, tools del equipo
TeamMember           → Miembros del equipo
TeamAssignment       → Challenge asignado al equipo
AssignmentResult     → Resultado de cada miembro en una asignación

Role / Context / Stack → Catálogos del onboarding (seeded en DB)
ResearchCache        → Cache de resultados de Tavily (con TTL)
NewsCache            → Cache de noticias de seguridad por categoría
RefineSession        → Sesiones del PromptAssistant
DisputeRequest       → Disputas de evaluación (CISO puede apelar)
```

---

## 💰 Modelo de Negocio

### Tiers

| Tier | LATAM | Global | Generaciones/mes | Team features |
|------|-------|--------|-----------------|---------------|
| Free | $0 | $0 | 3 | — |
| Pro | $9 | $19 | 30 | — |
| Team | $29 | $49 | 100 | Asignaciones, analytics de equipo |
| Enterprise | Custom | Custom | Unlimited | Custom frameworks, SSO |

### Unit Economics

| Métrica | Valor |
|---------|-------|
| Costo por scenario generation | ~$0.02-0.05 |
| Gross margin objetivo | 85%+ |
| Free user cost/mes | ~$0.06 |
| Payback period objetivo | < 3 meses |

---

## 📝 Convenciones de Código

### TypeScript
```typescript
// ✅ Sin any — usar unknown + narrowing
function process(data: unknown): Result {
  if (!isValidData(data)) throw new Error("Invalid")
  // ...
}

// ✅ Tipos explícitos en funciones exportadas
export function calculateSkillProfile(log: ActionExecutionLog[]): SkillProfile

// ✅ Importar tipos con type keyword
import type { Scenario, ActionId } from "@/types/simulation"

// ✅ Zod para validación en boundaries
const result = scenarioSchema.safeParse(parsed)
```

### Componentes React
```typescript
// ✅ server components por defecto — "use client" solo si necesario
// ✅ Hooks de estado: loading + error siempre manejados
// ✅ cn() para clases condicionales
import { cn } from "@/lib/utils"
className={cn("base", isActive && "active")}
```

### API Routes
```typescript
// ✅ Siempre ApiResponse<T>
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"

return NextResponse.json(createSuccessResponse(data), { status: 200 })
return NextResponse.json(
  createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Invalid input", details),
  { status: 400 }
)

// ✅ Log server-side con contexto
console.error("[POST /api/simulation/sessions]", error)
```

### Imports
```typescript
// ✅ Siempre alias @/ — nunca paths relativos
import { prisma } from "@/lib/db/client"
import { ROLE_CATALOG } from "@/lib/onboarding/role-catalog"
```

### Naming

| Entidad | Convención | Ejemplo |
|---------|------------|---------|
| Archivos | kebab-case | `action-panel.tsx` |
| Componentes | PascalCase | `ActionPanel` |
| Funciones/vars | camelCase | `handleExecuteAction` |
| Constantes | UPPER_SNAKE_CASE | `MAX_TOKENS` |
| Tipos/interfaces | PascalCase | `SimulationState` |
| Booleans | `is/has/can` prefix | `isGameOver`, `hasProfile` |

---

## 🚨 Reglas Críticas

### Siempre hacer
- ✅ Validar inputs en API routes con Zod (`.safeParse()`)
- ✅ RLS habilitado en todas las tablas de Supabase
- ✅ Manejar errores con try/catch y mensajes claros
- ✅ Loggear errores de LLM para debugging
- ✅ `npx tsc --noEmit` antes de commitear cambios en `.ts`/`.tsx`

### Nunca hacer
- ❌ Exponer API keys en el cliente (`NEXT_PUBLIC_` solo para keys públicas)
- ❌ Usar `any` en TypeScript
- ❌ Dejar `console.log` en producción (usar el logger de `@/lib/utils/logger`)
- ❌ Hacer llamadas LLM sin límites de tokens
- ❌ Commitear `.env` / `.env.local`
- ❌ Usar `ANTHROPIC_API_KEY` directamente — siempre via suscripción

---

## 🔗 Recursos

- **Supabase Dashboard**: https://supabase.com/dashboard
- **Vercel Dashboard**: https://vercel.com/dashboard
- **Prisma Studio**: `npx prisma studio`

---

## 📋 Comandos Frecuentes

```bash
# Desarrollo
npm run dev

# Build
npm run build

# TypeScript check
npx tsc --noEmit

# Lint
npm run lint

# Prisma
npx prisma generate          # Regenerar cliente después de cambios en schema
npx prisma db push           # Aplicar schema a DB (dev)
npx prisma migrate dev       # Crear y aplicar migración
npx prisma studio            # UI para explorar la DB

# Tipos de Supabase (si se usa Supabase client directamente)
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > lib/supabase/types.ts
```

---

## 🎯 Estado Actual del Producto

### Construido y funcional
- Motor de simulación completo (grafo, acciones, efectos, staging)
- Pipeline de generación AI (GPT-4.1 + Anthropic fallback)
- Sistema de onboarding personalizado (5 pasos, 6 roles)
- Scoring con 7 dimensiones de SkillProfile
- Sistema de trampas (6 arquetipos, 3 modos de entrega)
- Rubric engine anclado a frameworks (NIST/CIS/ISO)
- Telemetría psicométrica por decisión (SessionDecisionPoint)
- Teams, asignaciones, resultados por miembro
- PromptAssistant (coach de refinamiento de topic)

### Próximas prioridades
- Catálogo de challenges curados (isCatalog = true)
- Dashboard de progreso personal
- Analytics de equipo para Team plan
- Multiplayer sincronizado (Supabase Realtime)
- Payments (Mercado Pago + Stripe)

---

*Última actualización: Mayo 2026*
