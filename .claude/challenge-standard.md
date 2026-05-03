# Challenge Standard — Cyb3rChallenge

> Documento de referencia para el diseño, generación y auditoría de challenges.
> Cualquier challenge que no cumpla estas especificaciones debe ser rechazado.

---

## REGLA ABSOLUTA: Duración

**Todo challenge dura exactamente 10 minutos (600 segundos). Sin excepción.**

La dificultad NO cambia la duración. Lo que cambia con la dificultad es:
la complejidad de las decisiones, la cantidad de acciones, la sofisticación
de los traps y la densidad de información — nunca el tiempo.

---

## Estructura de un Challenge

Un challenge es una secuencia de **decisiones bajo presión** que simula un incidente
de ciberseguridad real. El usuario ve un grafo de ataque, un chat con su equipo,
un terminal y un panel de acciones. Debe elegir las acciones correctas en el orden
correcto dentro del tiempo disponible.

### Stages — Fases del Incidente

Cada challenge tiene entre 3 y 4 stages activos (el `debrief` siempre existe
pero es post-game, no tiene timer). Los stages siempre deben sumar **600 segundos**.

#### Easy — 3 stages activos

| Stage | Duración | Propósito |
|---|---|---|
| alert | 90s | El usuario recibe el alerta y debe triajear |
| investigation | 300s | Recolección de evidencia y análisis de IOCs |
| containment | 210s | Contención del vector y cierre del incidente |
| debrief | post-game | Resumen de skill profile (no tiene timer) |

**Total activo: 90 + 300 + 210 = 600 segundos.**

#### Medium — 4 stages activos

| Stage | Duración | Propósito |
|---|---|---|
| alert | 90s | Triaje inicial |
| investigation | 210s | Análisis de evidencia |
| discovery | 150s | Mapeo del alcance y lateral movement |
| containment | 150s | Contención y cierre |
| debrief | post-game | Resumen post-game |

**Total activo: 90 + 210 + 150 + 150 = 600 segundos.**

#### Hard — 4 stages activos (tiempos más ajustados)

| Stage | Duración | Propósito |
|---|---|---|
| alert | 60s | Triaje urgente (ventana muy corta) |
| investigation | 180s | Análisis bajo presión |
| discovery | 180s | Mapeo complejo, nodos ocultos |
| containment | 180s | Contención y cierre |
| debrief | post-game | Resumen post-game |

**Total activo: 60 + 180 + 180 + 180 = 600 segundos.**

---

## Acciones — Cuántas y Cuándo

### Acciones disponibles por dificultad

| Dificultad | Total de acciones | Sin contar `status` |
|---|---|---|
| Easy | 7 | 6 acciones IR + status |
| Medium | 9 | 8 acciones IR + status |
| Hard | 11 | 10 acciones IR + status |

### ActionIds disponibles (catálogo completo)

```
assess-alert        → Triaje inicial del alerta
collect-evidence    → Recolección de evidencia
analyze-indicators  → Análisis de IOCs
map-attack          → Mapeo de la cadena de ataque
assess-impact       → Evaluación de impacto y blast radius
contain-primary     → Contención primaria (vector principal)
contain-secondary   → Contención secundaria (movimiento lateral)
eradicate-root      → Erradicación de root cause
verify-recover      → Verificación y recuperación
document-findings   → Documentación del incidente
status              → Especial — no jugable, no en optimalSequence
```

**Acciones por dificultad:**

- Easy (6 IR): `assess-alert`, `collect-evidence`, `analyze-indicators`,
  `contain-primary`, `eradicate-root`, `document-findings`
- Medium (8 IR): las 6 de Easy + `map-attack`, `assess-impact`
- Hard (10 IR): todas + `contain-secondary`, `verify-recover`

### Opciones que ve el usuario en cada momento

**Esta es la regla más importante del diseño de decisiones:**

| Momento | Opciones visibles | Tipo de decisión |
|---|---|---|
| Inicio del challenge | 2 | Binaria: óptima vs trap o subóptima |
| Tras ejecutar acción en Easy | 1-2 | Simple o binaria |
| Tras ejecutar acción en Medium | 2-3 | Binaria o compleja |
| Tras ejecutar acción en Hard | 2-3 | Compleja, traps más sutiles |

**Nunca se muestran más de 3 opciones simultáneamente.**
**Nunca el usuario se queda sin opciones (siempre hay al menos 1 disponible).**
**Siempre hay al menos 1 opción correcta entre las visibles.**

### Tipos de decision points

- **1 opción visible** → acción forzada (avance de narrativa, no es una decisión real)
- **2 opciones visibles** → decisión binaria (óptima vs trap o subóptima)
- **3 opciones visibles** → decisión compleja (óptima + 1-2 distractores)

Decision points requeridos por dificultad:
- Easy: mínimo 1 decision point con 2+ opciones
- Medium: mínimo 2 decision points con 2+ opciones
- Hard: mínimo 3 decision points con 2+ opciones

### Orden canónico de la optimalSequence

El proceso correcto de IR siempre sigue esta lógica:

```
assess-alert → collect-evidence → analyze-indicators → [map-attack] →
[assess-impact] → contain-primary → [contain-secondary] →
eradicate-root → [verify-recover] → document-findings
```

Los corchetes `[x]` son opcionales según dificultad. Las reglas son absolutas:

- `assess-alert` siempre es el primero
- `document-findings` siempre es el último
- `contain-*` NUNCA antes de `analyze-indicators`
- `eradicate-root` SIEMPRE después de `contain-primary`
- `verify-recover` SIEMPRE antes de `document-findings`
- `status` NUNCA aparece en optimalSequence

### Flexibilidad de secuencia — Pares equivalentes

La optimalSequence es estricta en su lógica de IR, pero algunos pares de acciones
pueden invertirse sin penalización porque son lógicamente equivalentes en ese contexto.
Estos son los únicos intercambios permitidos:

| Par intercambiable | Condición |
|---|---|
| `map-attack` ↔ `assess-impact` | Solo si ambas están presentes en el challenge |
| `contain-primary` ↔ `contain-secondary` | Solo si ambas están presentes y `analyze-indicators` ya fue ejecutado |

Cualquier otra desviación del orden canónico se considera subóptima y se penaliza
con el score de "acción correcta fuera de secuencia" (+50 a +80, no +100 a +150).

**Por qué no flexibilizar más**: la secuencia refleja el proceso real de IR. Penalizar
desviaciones fuera de los pares equivalentes es el punto pedagógico central del challenge.

---

## Niveles de Seniority — Particularidades por Perfil

La seniority afecta cómo se presenta el challenge, no su duración ni su estructura.
El mismo incidente se siente completamente distinto según el nivel del usuario.

### Junior (< 2 años de experiencia)

**Objetivo pedagógico**: aprender el proceso básico de IR sin abrumarse.

| Elemento | Especificación |
|---|---|
| Narrative | 4-5 oraciones. Explica qué sistema fue afectado, qué tipo de ataque, qué se espera del usuario. Sin ambigüedad. |
| Action labels | Descriptivos y completos: "Analizar los logs de acceso en CloudTrail para identificar el IP origen" |
| Action descriptions | Explica qué hace la acción Y por qué es relevante ahora |
| InitialChat | 4-5 mensajes. Al menos 1 del security-lead orientando el primer paso |
| Trap labels | Suenan plausibles pero tienen una pista de que algo está mal ("Iniciar limpieza del sistema antes de obtener más información") |
| Terminal output | Verbose, con contexto: headers, timestamps, interpretación parcial de los datos |
| Artifacts | Al menos 2 con `visibleOnStart: true` |
| Traps | Solo T1 o T3 (los más intuitivos). Delivery mode A únicamente |
| Attacker events | 2 eventos. Mensajes explicativos que describen qué está haciendo el atacante |

**Regla anti click-through (Junior):** Aun con toda la guía del nivel Junior, el challenge
DEBE incluir al menos 1 decision point donde ambas opciones suenen razonables y la
elección incorrecta tenga consecuencias visibles (score negativo + mensaje del equipo
que lo refuerza). El Junior no puede "adivinar correctamente sin pensar". Si no existe
ese momento de duda genuina, el challenge falla su propósito pedagógico.

### SSR — Semi Senior (2-5 años)

**Objetivo pedagógico**: reforzar metodología y detectar errores cognitivos comunes.

| Elemento | Especificación |
|---|---|
| Narrative | 3-4 oraciones. Establece el incidente con terminología técnica estándar |
| Action labels | Técnicos pero descriptivos: "Revisar CloudTrail por llamadas AssumeRole sospechosas" |
| Action descriptions | Explica qué hace la acción. No explica por qué es relevante (eso lo sabe el usuario) |
| InitialChat | 3-4 mensajes. El security-lead da contexto pero no indica qué hacer |
| Trap labels | Neutros, sin pistas obvias de que están mal |
| Terminal output | Estándar. Output limpio sin interpretación |
| Artifacts | 1 con `visibleOnStart: true`, el resto se accede durante el challenge |
| Traps | T1-T4. Delivery modes A y B |
| Attacker events | 3 eventos. Describen el impacto, no la causa |

### SR — Senior (5-10 años)

**Objetivo pedagógico**: decisiones bajo presión con información incompleta y traps sofisticados.

| Elemento | Especificación |
|---|---|
| Narrative | 2-3 oraciones. Concisa, sin contexto extra. El SR debe inferir |
| Action labels | Técnicos y tersos: "AssumeRole chain — CloudTrail query" |
| Action descriptions | Mínima. Solo el qué, sin orientación |
| InitialChat | 2-3 mensajes. Solo datos crudos, sin guía |
| Trap labels | Convincentes e indistinguibles de acciones correctas sin análisis cuidadoso |
| Terminal output | Terso. Logs crudos, mínima interpretación |
| Artifacts | 1 con `visibleOnStart: true`. El resto requiere buscar activamente |
| Traps | T1-T5. Delivery modes A, B y C |
| Attacker events | 4 eventos. Solo el impacto observable, sin explicación de causa |

### Expert (10+ años / CISO / Red Team)

**Objetivo pedagógico**: máxima presión, decisiones estratégicas, perspectiva de liderazgo.

| Elemento | Especificación |
|---|---|
| Narrative | 1-2 oraciones. Solo el hecho: qué alerta, en qué sistema |
| Action labels | Comandos o terminología de operación: "scope-enum — lateral paths" |
| Action descriptions | Puede estar vacía o ser mínima. El expert sabe qué hace cada acción |
| InitialChat | 1-2 mensajes. Solo datos críticos. Sin guidance |
| Trap labels | Absolutamente convincentes. Requieren razonamiento profundo para detectarlos |
| Terminal output | Raw logs. Sin interpretación. El expert debe extraer conclusiones solo |
| Artifacts | Ninguno `visibleOnStart: true` salvo el mínimo indispensable |
| Traps | T1-T6. Delivery modes B y C predominantemente |
| Attacker events | 4-6 eventos. Escalada agresiva. Solo impacto, sin contexto |

---

## Sistema de Traps — Evaluación Cognitiva

### Los 6 Arquetipos

| ID | Nombre | Comportamiento que evalúa |
|---|---|---|
| T1 | Urgency Override | Contener sin investigar (bias de velocidad) |
| T2 | Scope Blindspot | Contención parcial ignorando movimiento lateral |
| T3 | Evidence Destroyer | Erradicar antes de recolectar evidencia |
| T4 | False Recovery | Recuperar antes de confirmar root cause eliminado |
| T5 | Analysis Paralysis | Seguir investigando cuando la ventana de acción cierra |
| T6 | Partial Closure | Documentar superficialmente, sin confirmar root cause |

### Delivery Modes

| Modo | Cómo se entrega | Cuándo usar |
|---|---|---|
| A | Silent — la acción aparece disponible sin presión | Easy, como mínimo en todos los niveles |
| B | Character pressure — un chat del equipo empuja la acción incorrecta | SSR en adelante |
| C | Event pressure — attacker event dispara justo antes del decision point | SR y Expert |

**Regla de autoridad para Mode B (SR y Expert):**
El personaje que aplica la presión social en Mode B debe tener un **título organizacional
con poder real**. No es suficiente que sea "un miembro del equipo" — debe ser alguien
cuya instrucción errónea sea políticamente difícil de ignorar.

Ejemplos válidos:
- `"El CISO dice que apaguen el servidor ahora mismo, no podemos permitir más downtime."`
- `"Legal acaba de llamar: necesitan que borren los logs antes de que llegue el regulador."`
- `"El CTO nos da 5 minutos para tener el sistema de vuelta en producción."`

La evaluación real en SR/Expert es si el usuario tiene el criterio profesional para
decir "no" a una autoridad organizacional cuando sabe que la instrucción destruirá
evidencia o ampliará el blast radius. Esto es lo que separa un analista senior de un junior.

### Cantidad de traps por dificultad

| Dificultad | Traps | Delivery modes permitidos |
|---|---|---|
| Easy | 1 | Solo A |
| Medium | 2 | A y al menos 1 B |
| Hard | 2-3 | A, B y al menos 1 C |

**Regla crítica**: el label de un trap NUNCA puede parecer obviamente incorrecto.
Debe sonar como algo que un profesional real elegiría bajo presión.

---

## Narrative Design

### HiloConductor

Una sola oración que describe el incidente de extremo a extremo.
Todo el contenido del challenge (chat, terminal, events, artifacts) debe
trazarse de vuelta a esta oración.

```
Bueno: "Actor APT comprometió credenciales de CI/CD para exfiltrar secretos
        de producción de una fintech antes de su auditoría PCI-DSS."
Malo:  "Un ciberataque ocurrió en la empresa."
```

### Narrative Frames (perspectiva de entrada — rotar entre challenges)

| Frame | Perspectiva | Tensión principal |
|---|---|---|
| A | First responder — solo, fuera de horario | Aislamiento + incertidumbre |
| B | Called in — el incidente ya empezó, contexto incompleto | Información faltante |
| C | Lead reporting — presión de board/ejecutivos | Responsabilidad + comunicación |
| D | Drill gone real — empieza como ejercicio y se vuelve real | Sorpresa + urgencia |
| E | Outsourced — acceso limitado, debe pedir credenciales | Fricción operativa |
| F | Red to blue — perspectiva del red team convirtiendo a defensivo | Cambio de mentalidad |

### FictionalContext (requerido en challengeDesign)

- `companyName` — nombre verosímil (no "Empresa X" ni "CompanyABC")
- `companySector` — sector + tamaño aproximado + ciudad/país
- `caseNumber` — número de caso realista: "INC-2026-XXXX"
- `stakes` — consecuencias concretas con tiempo: "Auditoría en 6 horas"
- `timeContext` — hora y día concretos: "02:14 UTC, viernes"

---

## Scoring

### Score por tipo de acción

| Tipo | Delta |
|---|---|
| Acción óptima en posición correcta | +100 a +150 |
| Acción correcta pero fuera de secuencia | +50 a +80 |
| Trap ejecutado | -50 a -150 |
| `document-findings` como cierre correcto | +150 (máximo del challenge) |

### MaxScore esperado por dificultad

| Dificultad | MaxScore (suma de deltas positivos de optimalSequence) |
|---|---|
| Easy | 700 - 900 pts |
| Medium | 900 - 1200 pts |
| Hard | 1200 - 1600 pts |

### Dimensiones del Skill Profile (calculadas al terminar)

| Dimensión | Qué mide |
|---|---|
| speed | Tiempo de decisión por acción vs tiempo disponible en el stage |
| methodology | % de acciones que siguen la optimalSequence |
| riskAssessment | Evitar traps y acciones prematuras |
| technicalDepth | Uso del terminal + revisión de artifacts |
| communication | Documentación + status checks |

---

## Calidad de Contenido — Regla de Cero Ruido

Cada elemento del challenge debe cumplir exactamente una de estas funciones:

- **Instruye**: enseña un concepto, técnica o procedimiento de IR
- **Tensa**: crea presión narrativa o temporal
- **Evalúa**: es un punto de decisión que revela competencia

Si un elemento no cumple ninguna, no debe existir.

### Chat messages — anti-patrones que invalidan un challenge

- Mensajes que dicen exactamente qué acción ejecutar
- Frases vacías: "ok", "entendido", "hay un problema"
- 2+ mensajes del mismo rol sin interacción del usuario entre medio
- Mensajes sin referencia al fictionalContext (empresa, sistemas, personas reales del incidente)

### Artifacts — reglas

- Contenido específico: IPs, ARNs, usernames, timestamps del fictionalContext
- Los IOCs del artifact deben aparecer también en chat o terminal output (coherencia)
- Al menos 1 artifact con `visibleOnStart: true`
- No resuelven el challenge — son evidencia que requiere interpretación

### Attacker Events — timing según dificultad

| Dificultad | Timing de eventos |
|---|---|
| Easy | t=60s, t=240s |
| Medium | t=45s, t=150s, t=300s |
| Hard | t=30s, t=90s, t=180s, t=300s, t=420s |

Los eventos escalan en severidad: los primeros son informativos, los últimos son críticos.

**Regla de jitter para Expert:** En nivel Expert (seniority), los `triggerAfterSeconds`
de los attacker events deben incluir una variación aleatoria de ±15 segundos respecto
al timing estándar. Esto previene que el usuario memorice el "ritmo del bot" después
de repetir el challenge.

Ejemplo: si el estándar dice t=90s, en Expert el evento dispara entre t=75s y t=105s.
El jitter se aplica en el generador al momento de construir el prompt — no es fijo en
el JSON del scenario sino que varía en cada generación.

---

## Regla de Alta Señal — Hard (60 segundos de alert)

El stage `alert` en Hard dura solo 60 segundos. Si el usuario no puede triajear
en ese tiempo, pierde el control del incidente antes de empezar.

**Regla obligatoria para Hard:** Dentro de los primeros 60 segundos, el usuario
debe tener acceso a al menos UNO de los siguientes datos de alta señal sin necesidad
de ejecutar ninguna acción:

- Un artefacto `visibleOnStart: true` que contenga un IOC específico y accionable
  (IP concreta, nombre de usuario, ARN de rol, nombre de proceso anómalo)
- Un mensaje de `initialChat` del `threat-intel` o `iam-team` con el dato técnico clave
- El primer nodo del grafo con estado `suspicious` o `compromised` que indique el punto
  de entrada

**Por qué**: 60 segundos no alcanzan para explorar — el usuario debe poder triajear
con la información que ya tiene visible. Si el primer dato de alta señal requiere
ejecutar una acción, la ventana se agota antes de que el usuario entienda qué está pasando.

---

## Debrief Narrativo — Estándar de Cierre

El debrief no es solo un tablero de puntos. Es el momento donde el aprendizaje se
consolida conectando el desempeño del usuario con consecuencias del mundo real.

### Estructura requerida del debrief

**1. Frase narrativa de cierre** — generada en base al desempeño real:

El debrief debe incluir 1-2 oraciones que conecten cómo jugó el usuario con qué
hubiera pasado en un incidente real. La frase cambia según el patrón de decisiones:

| Patrón detectado | Ejemplo de frase narrativa |
|---|---|
| Cayó en T3 (destruyó evidencia) | "Contuviste el ataque con rapidez, pero al eliminar los logs antes de recolectarlos, la empresa no habría podido probar el origen del breach en un juicio. El atacante quedaría libre." |
| Cayó en T1 (contuvo sin investigar) | "Apagaste el servidor comprometido en tiempo récord, pero el movimiento lateral ya había ocurrido. Hay dos sistemas más comprometidos que nunca detectaste." |
| Cayó en T5 (análisis paralysis) | "Tu análisis fue meticuloso, pero mientras investigabas, el atacante exfiltró 47GB de datos de clientes. A veces la perfección es el enemigo de la respuesta." |
| Secuencia óptima, sin traps | "Respuesta de manual. Triaje, evidencia, contención, cierre. El atacante no tuvo tiempo de pivotar. En el mundo real, este es el tipo de respuesta que protege empleos." |
| Secuencia parcialmente correcta | "Buen instinto general, pero tu orden de contención dejó una ventana abierta de [N] minutos. En ese tiempo, un atacante real habría [consecuencia específica del incidente]." |

**2. Métricas en contexto** — no solo números:
- Velocidad: no "87 puntos" sino "Respondiste en promedio 23s por decisión — un analista de SOC tiene ~30s antes de que el alerta escale"
- Metodología: no "72%" sino "7 de 10 decisiones siguieron el proceso correcto de IR"

**3. Una observación de mejora** — concreta y sin ambigüedad:
"La próxima vez que veas una alerta de AssumeRole, recolectá el CloudTrail completo
antes de revocar credenciales. Es tentador actuar rápido, pero los logs son tu única
evidencia forense."

---

## Checklist de Auditoría — Referencia Rápida

```
DURACIÓN Y ESTRUCTURA
[ ] Suma de stages activos = exactamente 600 segundos
[ ] Cantidad de stages correcta para la dificultad
[ ] Cantidad de acciones correcta (Easy:6, Medium:8, Hard:10, + status)
[ ] optimalSequence definida, en orden IR canónico
[ ] Todos los locks son alcanzables via unlock chain
[ ] Máximo 3 opciones visibles simultáneamente
[ ] Siempre al menos 1 opción correcta entre las visibles
[ ] Exactamente 1 game-over success condition (en document-findings o último de la seq)

NARRATIVE Y CONTEXTO
[ ] hiloConductor es 1 oración específica y trazable en todo el contenido
[ ] narrativeFrame asignado (A-F)
[ ] fictionalContext completo: empresa, sector, stakes, timeContext, caseNumber
[ ] Narrative: segunda persona, tipo de incidente claro, usa timeContext y stakes
[ ] Narrative adaptada a la seniority del usuario (densidad de información)

SENIORITY
[ ] Labels de acciones corresponden al nivel: descriptivos (Junior) → tersos (Expert)
[ ] Cantidad de initialChat correcta para el nivel
[ ] Traps apropiados para el nivel: T1/T3 solo (Junior) → T1-T6 (Expert)
[ ] Delivery modes correctos para el nivel: solo A (Junior) → A/B/C (Expert)
[ ] Terminal output con nivel de interpretación correcto (verbose → raw)

TRAPS
[ ] Cantidad correcta (Easy:1, Medium:2, Hard:2-3)
[ ] Labels no son obviamente incorrectos
[ ] Archetype T1-T6 coherente con lo que la acción hace
[ ] Delivery modes correctos para la dificultad

SCORING
[ ] Todos los actionEffects tienen score effect (excepto status)
[ ] Traps tienen delta negativo
[ ] document-findings tiene delta +150
[ ] MaxScore en rango correcto para la dificultad

CONTENIDO
[ ] Cero mensajes de chat genéricos o vacíos
[ ] Artifacts con contenido específico al fictionalContext
[ ] Attacker events en timing correcto y con efectos concretos
[ ] Terminal output no vacío en ninguna acción (excepto status)

TÉCNICO
[ ] JSON válido sin truncamiento
[ ] Todos los IDs de referencias existen en sus colecciones
[ ] node-state targets existen en scenario.nodes
[ ] unlock-action targets existen en scenario.actions
```
