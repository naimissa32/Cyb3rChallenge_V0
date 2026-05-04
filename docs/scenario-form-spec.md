# Scenario Form Spec

> Referencia canónica del modelo de datos de un challenge de Cyb3rChallenge.
> Source of truth: `lib/simulation/scenario-form-schema.ts`
> Transform layer: `lib/simulation/scenario-form-to-scenario.ts`
> Admin API: `POST /api/admin/scenarios`

---

## Arquitectura spec-driven

Un challenge es una estructura de datos en 12 secciones validadas por un único Zod schema (`scenarioFormSchema`). El mismo schema gobierna:

1. **Formulario admin** — validación cuando un humano crea el challenge
2. **Prompt builder** — la IA debe producir JSON que satisfaga el mismo schema
3. **Parser** — validación de la respuesta de la IA antes de persistir

La transformación `ScenarioFormData → Scenario` aplica normalizaciones automáticas (ocultar nodos, lockear acciones, patchear unlock chain), de modo que el formulario no requiere que el creador conozca los estados iniciales del runtime.

---

## Las 12 secciones

### Sección 1 — Identidad (`identity`)

Metadatos del challenge visibles en la biblioteca.

| Campo | Tipo | Constraints | Notas |
|-------|------|-------------|-------|
| `title` | string | 5–60 chars | Nombre operacional del incidente |
| `subtitle` | string | 5–80 chars | Contexto técnico breve. Ej: "Cloud Breach · AWS IAM" |
| `category` | enum | ver abajo | Categoría de amenaza principal |
| `difficulty` | `easy\|medium\|hard` | — | Determina acciones (7 u 11) y stages (4 ó 5) |
| `estimatedMinutes` | string | 1–20 chars | Ej: "8-10 min" |
| `scope` | string | max 100 | Sistema central. Ej: "AWS us-east-1" |
| `objectives` | string[] | 1–5 items | Qué aprende el jugador al completar |
| `targetRole` | enum | opcional | Rol profesional objetivo |
| `tags` | string[] | max 10 | Para matching de perfil. Ej: ["aws", "iam"] |
| `isCatalog` | boolean | default false | Si está en el catálogo público (tier free) |

**Categorías disponibles:** `cloud` · `identity` · `appsec` · `network` · `supply-chain` · `social-eng` · `ransomware` · `crypto` · `ai-security` · `ot-ics` · `soc-ops`

**Roles disponibles:** `soc-analyst` · `security-engineer` · `devsecops` · `red-team` · `ciso` · `learner`

---

### Sección 2 — Contexto Ficticio (`fictionalContext`)

La empresa donde ocurre el incidente. Hace el challenge concreto y memorable.

| Campo | Tipo | Constraints | Notas |
|-------|------|-------------|-------|
| `companyName` | string | 2–60 chars | Empresa ficticia latinoamericana |
| `companySector` | string | 5–120 chars | Industria + tamaño + ciudad. Ej: "HealthTech SaaS, 800 empleados, Montevideo" |
| `caseNumber` | string | formato `INC-YYYY-NNNN` | Ej: "INC-2026-0847" |
| `stakes` | string | 10–200 chars | Qué ocurre si el incidente no se contiene. Ej: "ANMAT audita mañana 09:00" |
| `timeContext` | string | 3–60 chars | Día y hora. Ej: "03:47 UTC, martes" |

---

### Sección 3 — Diseño Narrativo (`narrative`)

El frame narrativo y el brief que lee el jugador al iniciar.

| Campo | Tipo | Constraints | Notas |
|-------|------|-------------|-------|
| `narrativeFrame` | `A\|B\|C\|D\|E\|F` | — | Marco de llegada al incidente |
| `hiloConductor` | string | 20–400 chars | Una sola frase que traza el arco de ataque completo |
| `narrative` | string | 100–3000 chars | Brief del incidente en segunda persona, apertura con timestamp |

**Frames narrativos:**

| ID | Descripción |
|----|-------------|
| A | First Responder — primero en llegar, sin contexto previo |
| B | Llamado de emergencia — el incidente ya empezó, contexto incompleto |
| C | Team Lead — el jugador dirige el equipo, el board observa |
| D | Drill que se vuelve real — empieza como ejercicio, se convierte en incidente real |
| E | Consultor externo — acceso limitado, debe solicitar credenciales mid-challenge |
| F | Red to Blue — era el red team, ahora debe defender lo que comprometió |

**`hiloConductor`** — formato canónico:
`"[Actor] comprometió [entry] via [técnica], [movimiento lateral], apuntando a [objetivo]."`

---

### Sección 4 — Chat Inicial (`initialChat`)

Mensajes de briefing que aparecen en el panel de chat al inicio. Crean contexto, no dan respuestas.

- **Tamaño:** 1–5 mensajes
- **Por seniority:** Junior: 4-5 msgs · SSR: 3-4 · SR: 2-3 · Expert: 1-2
- **Reglas:** Segunda persona. No mencionar qué comando ejecutar. No dar conclusiones.

Cada mensaje:

| Campo | Tipo | Constraints |
|-------|------|-------------|
| `role` | `security-lead\|iam-team\|cloud-ops\|threat-intel` | — |
| `roleLabel` | string | opcional, max 60 chars |
| `text` | string | 5–500 chars |
| `timestamp` | string | formato "HH:MM UTC" |
| `highlight` | string[] | max 5 palabras a resaltar en verde |

---

### Sección 5 — Grafo de Ataque (`attackGraph`)

Visualización del incidente. Empieza casi todo oculto y se revela con las acciones del jugador.

**Nodos** (2–12):

| Campo | Tipo | Constraints |
|-------|------|-------------|
| `id` | string | kebab-case, max 50, único |
| `kind` | `attacker\|identity\|compute\|role\|data\|unknown` | — |
| `label` | string | 1–60 chars |
| `sublabel` | string | opcional, max 80 (ARN, hostname, IP) |
| `icon` | string | emoji, 1–10 chars |
| `isEntryPoint` | boolean | exactamente 1 nodo debe ser `true` |

**Edges** (1–20):

| Campo | Tipo | Constraints |
|-------|------|-------------|
| `id` | string | kebab-case, max 50, único |
| `source` | string | debe existir en nodes |
| `target` | string | debe existir en nodes |
| `kind` | `credential-leak\|assume-role\|lateral-movement\|trust-exploit\|api-call` | — |
| `label` | string | opcional, max 60 (ej: "sts:AssumeRole") |

**Normalización automática (no configurar en el form):**
- El nodo `isEntryPoint` arranca en estado `"unknown"` en el runtime
- Todos los demás nodos arrancan `"hidden"`
- Todos los edges arrancan `"hidden"`
- Las acciones de investigación deben incluir efectos `node-state`/`edge-state` para revelar nodos

---

### Sección 6 — Acciones (`actions`)

Las acciones IR que el jugador ejecuta en el terminal. El set es fijo (no se inventan nuevas acciones).

**Cantidad por dificultad:**

| Dificultad | ActionIds requeridos | Total |
|------------|---------------------|-------|
| `easy` | 6 IR + `status` | 7 |
| `medium` | 9 IR + `status` | 10 |
| `hard` | 10 IR + `status` | 11 |

**ActionIds canónicos:**

```
assess-alert        → Evaluar la alerta inicial
collect-evidence    → Recolectar artefactos y logs
analyze-indicators  → Analizar IOCs e indicadores
map-attack          → Mapear el vector y movimiento lateral
assess-impact       → Evaluar el impacto en activos y datos
contain-primary     → Contención primaria de la amenaza
contain-secondary   → Contención de vectores secundarios
eradicate-root      → Eliminar la amenaza de raíz
verify-recover      → Verificar erradicación y recuperar
document-findings   → Documentar hallazgos (cierra el challenge)
status              → Ver estado del incidente (siempre available)
```

**Easy omite:** `map-attack`, `assess-impact`, `contain-secondary`, `verify-recover`

Cada acción:

| Campo | Tipo | Constraints | Notas |
|-------|------|-------------|-------|
| `id` | ActionId | enum fijo | No inventar nuevos IDs |
| `label` | string | 3–80 chars | Adaptado al rol y escenario |
| `description` | string | 5–200 chars | Qué hace exactamente en este escenario |
| `command` | string | 2–100 chars | Lo que el jugador tipea. Ej: "inspect-identity svc-account" |
| `terminalOutput` | TerminalEntry[] | 2–6 líneas | Output simulado |
| `targetNodeId` | string | opcional | Nodo con animación "analyzing" |

**TerminalEntry kinds:** `command` · `output` · `warn` · `error` · `system` · `blank` · `highlight`

**Terminal output por seniority:** Junior: 4 líneas · SSR: 3 · SR/Expert: 2-3

**Normalización automática:** Las primeras 1-2 acciones del chain order arrancan `"available"`. El resto empieza `"locked"` y se desbloquea via efectos.

---

### Sección 7 — Efectos por Acción (`actionEffects`)

Define qué sucede en el juego cuando el jugador ejecuta cada acción. Una entrada por ActionId (excepto `status` que es opcional).

**Regla crítica:** Toda acción locked debe ser alcanzable via al menos un `unlock-action` effect en alguna otra acción.

**Unlock chain estándar:**
```
assess-alert       → unlock: collect-evidence, analyze-indicators
collect-evidence   → unlock: analyze-indicators
analyze-indicators → unlock: map-attack, assess-impact
map-attack         → unlock: assess-impact, contain-primary
assess-impact      → unlock: contain-primary, contain-secondary
contain-primary    → unlock: contain-secondary, eradicate-root
contain-secondary  → unlock: eradicate-root
eradicate-root     → unlock: verify-recover
verify-recover     → unlock: document-findings
document-findings  → DEBE tener { type: "game-over", reason: "success" }
```

**Tipos de efecto (discriminated union):**

```typescript
{ type: "node-state",      nodeId: string, state: NodeState }
{ type: "edge-state",      edgeId: string, state: EdgeState }
{ type: "score",           delta: number }           // correcto: +100/+150, trampa: -50/-75
{ type: "threat",          delta: number }           // rango: -50 a +50
{ type: "chat",            message: ChatMessage }    // max 1 por acción, ≤15 palabras
{ type: "unlock-action",   actionId: ActionId }
{ type: "lock-action",     actionId: ActionId }
{ type: "recommend-action", actionId: ActionId }     // solo easy
{ type: "unlock-artifact", artifactId: string }
{ type: "advance-stage" }
{ type: "game-over",       reason: string }
```

**NodeState** (para nodos): `hidden` · `unknown` · `suspicious` · `compromised` · `contained` · `safe`
**EdgeState** (para edges): `hidden` · `discovered` · `active` · `blocked`

> Estos conjuntos NO son intercambiables. `"discovered"` es solo para edges; `"suspicious"` es solo para nodos.

**Score effects minimos (aplicados por el transform si faltan):**
- Acción correcta: `+100`
- `document-findings`: `+150`
- Acción trampa: `-75`

---

### Sección 8 — Artefactos (`artifacts`)

Documentos que el jugador puede examinar: logs, políticas, timelines. 1–6 artefactos, exactamente 2 recomendados.

| Campo | Tipo | Constraints | Notas |
|-------|------|-------------|-------|
| `id` | string | kebab-case, max 50 | — |
| `kind` | `cloudtrail\|trust-policy\|timeline\|terminal-output` | — | — |
| `title` | string | 3–100 chars | — |
| `content` | string | 10–4000 chars | Logs realistas, max 2 líneas de texto visible |
| `visibleOnStart` | boolean | default false | Junior: 2 artefactos `true`. Otros: todos `false` |

---

### Sección 9 — Eventos del Atacante (`attackerEvents`)

Efectos automáticos que se disparan con el tiempo para crear presión. 1–3 eventos, exactamente 2 recomendados.

| Campo | Tipo | Constraints | Notas |
|-------|------|-------------|-------|
| `id` | string | max 50 | — |
| `triggerAfterSeconds` | number | 30–600 | Segundos desde el inicio |
| `triggerIfStageIs` | StageId | opcional | Solo se dispara en esta etapa |
| `effects` | Effect[] | 1–4 efectos | — |

**Regla critica (Knowledge Fence):** Los mensajes de chat dentro de attackerEvents NO pueden mencionar nodos, IPs, usuarios o sistemas que no hayan aparecido en el `terminalOutput` de alguna acción ya ejecutada. Los eventos crean presión, no revelan inteligencia prematura.

---

### Sección 10 — Sistema de Trampas (`trapMap`)

Mapa `ActionId → TrapDefinition` para las acciones que son trampas cognitivas. Las keys deben ser ActionIds que existen en el challenge.

**Cantidad de trampas:** Easy: 1 · Medium: 2-3 · Hard: 3-4

Cada trampa:

| Campo | Tipo | Constraints | Notas |
|-------|------|-------------|-------|
| `archetype` | `T1..T6` | — | Tipo de sesgo cognitivo |
| `deliveryMode` | `A\|B\|C` | — | Cómo se entrega la trampa |
| `stageId` | StageId | — | En qué etapa aparece |
| `socialTrigger` | string | requerido si `deliveryMode === "B"` | Mensaje de chat enviado antes de que la trampa se desbloquee |

**Arquetipos de trampa:**

| ID | Nombre | Sesgo |
|----|--------|-------|
| T1 | Urgency Override | Contiene antes de investigar (sesgo de velocidad) |
| T2 | Scope Blindspot | Contención parcial, ignora movimiento lateral |
| T3 | Evidence Destroyer | Erradica antes de preservar evidencia forense |
| T4 | False Recovery | Recupera sin confirmar que la amenaza fue eliminada |
| T5 | Analysis Paralysis | Sigue analizando cuando hay que actuar |
| T6 | Partial Closure | Documenta superficialmente sin confirmar causa raíz |

**Modos de entrega:**

| Modo | Descripción |
|------|-------------|
| A | Silenciosa — la acción está disponible; el jugador la elige por intuición errónea |
| B | Presión social — un personaje del equipo empuja la acción incorrecta via chat |
| C | Presión por evento — un attackerEvent se dispara justo antes creando urgencia artificial |

---

### Sección 11 — Feedback por Acción (`actionFeedback`)

Feedback educativo mostrado en el debrief. Un entry por ActionId.

| Campo | Tipo | Constraints |
|-------|------|-------------|
| `correctFeedback` | string | 10–300 chars — por qué fue la decisión correcta |
| `prematureFeedback` | string | 10–300 chars — qué problema crea ejecutar esto antes de tiempo |
| `skillTested` | string | 3–80 chars — competencia evaluada. Ej: "Metodología · IR Process" |

---

### Sección 12 — Secuencia Óptima (`optimalSequence`)

Array de ActionIds en el orden ideal para resolver el challenge.

- **Tamaño:** 5–10 ActionIds
- **Sin duplicados**
- **Sin `"status"`** (es una acción auxiliar, no parte del flujo óptimo)
- **Debe incluir `"document-findings"`** como acción terminal

---

## Validaciones cross-sección

El `scenarioFormSchema.superRefine()` aplica las siguientes validaciones que cruzan secciones:

1. **Acciones vs dificultad** — Easy necesita exactamente 7 acciones; Medium/Hard exactamente 11
2. **ActionIds correctos** — Los ActionIds deben coincidir con los requeridos para la dificultad
3. **game-over obligatorio** — `document-findings` debe tener `{ type: "game-over", reason: "success" }` en sus efectos
4. **actionEffects completos** — Toda acción (excepto `status`) debe tener al menos 1 efecto
5. **trapMap coherente** — Los keys del trapMap deben ser ActionIds que existen en `actions`
6. **optimalSequence coherente** — Todos los ActionIds de la secuencia deben estar en `actions`
7. **node-state effects** — Referencias a nodeIds que existen en `attackGraph.nodes`
8. **edge-state effects** — Referencias a edgeIds que existen en `attackGraph.edges`
9. **unlock-artifact effects** — Referencias a artifactIds que existen en `artifacts`

---

## Normalización automática (transform layer)

El transform `scenarioFormToScenario()` aplica estas conversiones **después** de la validación del form:

| Transformación | Descripción |
|----------------|-------------|
| Entry point node | Estado `"unknown"` en el runtime |
| Resto de nodos | Estado `"hidden"` en el runtime |
| Todos los edges | Estado `"hidden"` en el runtime |
| Primeras 1-2 acciones del chain | Estado `"available"` |
| Resto de acciones | Estado `"locked"` |
| Score effects faltantes | Inyecta +100 (correctas), +150 (document-findings), -75 (trampas) |
| Unlock chain roto | Parcha acciones unreachable usando `STANDARD_UNLOCKERS` |
| game-over ausente | Agrega `{ type: "game-over", reason: "success" }` a `document-findings` |
| Stages | Easy: 4 stages · Medium/Hard: 5 stages (agrega `discovery`) |

---

## Checklist de calidad

Antes de persistir un challenge, verificar:

- [ ] `hiloConductor` es una sola frase que traza el arco completo
- [ ] El `narrative` abre con timestamp, está en segunda persona, es urgente
- [ ] Exactamente 1 nodo tiene `isEntryPoint: true`
- [ ] `caseNumber` sigue el formato `INC-YYYY-NNNN`
- [ ] El chat inicial no da conclusiones ni indica qué comando ejecutar
- [ ] Todos los nodos y edges tienen IDs únicos en kebab-case
- [ ] Toda acción locked es alcanzable via `unlock-action` effects
- [ ] `document-findings` tiene `game-over: success` en sus efectos
- [ ] Los node-state effects no usan valores de EdgeState (y viceversa)
- [ ] Los attackerEvents no revelan información que el jugador no descubrió
- [ ] El `trapMap` solo referencia ActionIds que están en el challenge
- [ ] La `optimalSequence` incluye `document-findings` y no tiene duplicados
- [ ] Easy: 1 trampa · Medium: 2-3 · Hard: 3-4

---

## Ejemplo mínimo (easy)

```json
{
  "identity": {
    "title": "Credential Leak en Pipeline CI",
    "subtitle": "Supply Chain · GitHub Actions",
    "category": "supply-chain",
    "difficulty": "easy",
    "estimatedMinutes": "8-10 min",
    "objectives": ["Identificar exfiltración de secretos via CI/CD"],
    "tags": ["github", "ci-cd", "secrets"],
    "isCatalog": false
  },
  "fictionalContext": {
    "companyName": "TechnoNorte SA",
    "companySector": "FinTech B2B, 200 empleados, Buenos Aires",
    "caseNumber": "INC-2026-0012",
    "stakes": "Tokens de producción expuestos, clientes afectados en 2 horas",
    "timeContext": "02:15 UTC, viernes"
  },
  "narrative": {
    "narrativeFrame": "B",
    "hiloConductor": "Un atacante exfiltró secrets de GitHub Actions via un dependency confussion attack, apuntando a tokens de AWS producción.",
    "narrative": "02:15 UTC. Tu pager suena. El sistema de alertas detectó requests inusuales..."
  },
  "initialChat": [
    {
      "role": "security-lead",
      "text": "Tenemos actividad rara en el pipeline. Mirá el job que corrió hace 20 minutos.",
      "timestamp": "02:16 UTC",
      "highlight": ["pipeline", "20 minutos"]
    }
  ],
  "attackGraph": {
    "nodes": [
      { "id": "malicious-dep", "kind": "attacker", "label": "Paquete malicioso", "icon": "📦", "isEntryPoint": true },
      { "id": "ci-runner", "kind": "compute", "label": "CI Runner", "sublabel": "ubuntu-latest", "icon": "🖥", "isEntryPoint": false },
      { "id": "aws-token", "kind": "data", "label": "AWS_SECRET_ACCESS_KEY", "icon": "🔑", "isEntryPoint": false }
    ],
    "edges": [
      { "id": "e-dep-ci", "source": "malicious-dep", "target": "ci-runner", "kind": "lateral-movement", "label": "executes in" },
      { "id": "e-ci-token", "source": "ci-runner", "target": "aws-token", "kind": "credential-leak", "label": "exfiltrates" }
    ]
  }
}
```
