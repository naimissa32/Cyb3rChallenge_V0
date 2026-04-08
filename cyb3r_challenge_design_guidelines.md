# CYB3R Challenge — Design & Gameplay Guidelines
**Documento para agente: web-design**
**Versión:** 2.0

---

## PRINCIPIO RECTOR

Cada elemento visual tiene exactamente un trabajo:
- El **grafo** muestra el estado del mundo (qué está comprometido, qué está contenido)
- El **terminal** muestra las acciones del jugador y sus consecuencias
- El **chat del Security Lead** entrega la narrativa y el contexto
- El **fondo** comunica actividad de red de forma ambiental

La regla de oro: el jugador nunca debe preguntarse "¿está cargando?" ni "¿qué hago ahora?". El sistema siempre le está hablando visualmente.

---

## LAYOUT GENERAL

Tres zonas fijas:

**Panel izquierdo (280px):** Chat del Security Lead con action cards embebidas debajo de cada mensaje. Scroll interno.

**Panel central — zona superior (todo el espacio restante):** El grafo de ataque SVG. Los nodos viven acá. El fondo tiene actividad ambiental.

**Panel central — zona inferior (170px fijo):** Terminal con output arriba e input siempre visible y enfocado abajo. Separado del grafo por una barra de tabs (Terminal / Logs / Timeline).

No hay panel derecho. Las operaciones no existen como panel separado — están en el chat como action cards.

---

# TAREA 1 — FONDO DEL GRAFO

## Qué debe hacer

El fondo del grafo comunica actividad de red de forma ambiental. No es decoración — es un indicador de estado del sistema.

## Comportamiento por estado

**IDLE (inicio, sin nodos visibles):**
Partículas muy tenues fluyendo de izquierda a derecha, velocidad muy lenta, casi imperceptibles. En el centro exacto del grafo hay un punto de origen que pulsa suavemente como un radar, indicando que algo va a aparecer ahí. Este punto desaparece con fade cuando el primer nodo emerge.

**ACTIVE (al menos un nodo COMPROMISED visible):**
Las partículas se aceleran y se vuelven levemente más brillantes. Las que pasan cerca de un nodo COMPROMISED se aceleran localmente. La transición desde IDLE es gradual, nunca abrupta.

**CRITICAL (timer bajo del 30% del tiempo total):**
Partículas al máximo de velocidad y opacidad. Los bordes del grafo tienen un vignette rojo muy sutil que pulsa — advertencia ambiental. El jugador lo siente aunque no esté mirando el timer.

## Reglas
- Las partículas nunca distraen del contenido principal — siempre en segundo plano
- Las transiciones entre estados son siempre suaves
- El punto de radar solo existe antes del primer nodo

---

# TAREA 2 — NODOS DEL GRAFO

## Los cinco estados de cada nodo

### UNKNOWN — "sé que hay algo ahí pero no sé qué"
El nodo existe en el grafo desde el inicio del stage como una silueta. No es una caja con "?" — es la misma forma y tamaño del nodo real pero sin contenido, con borde discontinuo muy tenue y fill casi transparente. Pulsa muy lentamente. El jugador sabe que hay algo pendiente sin que nadie se lo diga.

### SUSPICIOUS — "detectado, bajo análisis"
El nodo tiene contenido visible (label, sublabel, badge). Borde ámbar. Pulso lento (3 segundos por ciclo). Tiene un ícono pequeño de "analizando" en rotación dentro del nodo — comunica que la situación no está resuelta.

### COMPROMISED — "confirmado como atacado, urgente"
Borde rojo con glow. Pulso rápido (1.5 segundos por ciclo). Debajo del badge hay una barra de daño que se consume visualmente — sin número, solo la barra vaciándose. Genera urgencia sin texto adicional.

### ANALYZING — "el jugador ejecutó un comando sobre este nodo"
El estado más importante y el que más falta en los diseños actuales. Cuando el jugador presiona Enter con un comando correcto, el nodo entra en ANALYZING **inmediatamente** — antes de que el terminal empiece a imprimir output. Borde cyan. Un scanner barre verticalmente el nodo de arriba abajo en loop. Le dice al jugador: "tu comando está actuando aquí ahora mismo". Cuando el terminal termina, el nodo sale de ANALYZING y entra en su estado final.

### CONTAINED — "remediado, resuelto"
La transición desde COMPROMISED no es un simple cambio de color. Es un wipe visual de izquierda a derecha — el verde barre al rojo durante 600ms. La barra de daño se invierte y se llena de verde. El glow rojo se apaga. El nodo queda completamente quieto — sin pulso, sin animación. La quietud comunica resolución.

## Revelación de nodo (UNKNOWN → estado real)

La silueta UNKNOWN se desvanece mientras el nodo real emerge simultáneamente, con un leve scale-up (como si se materializara). La transición completa dura 600ms. Este momento debe estar sincronizado con el chat del Security Lead (ver Tarea 4).

## Nodos draggables

El jugador puede mover los nodos libremente dentro del área del grafo. Las flechas siguen a los nodos en tiempo real. Lo que el jugador **no puede** mover son las flechas directamente — solo los nodos.

## Layout inicial
Los nodos UNKNOWN deben estar posicionados desde el inicio con suficiente espacio entre sí (mínimo 160px entre centros). El jugador debe ver claramente que hay múltiples nodos pendientes de descubrir.

---

# TAREA 3 — FLECHAS ENTRE NODOS

## Estados

**INACTIVE:** trazo discontinuo, color muy tenue, sin animación de flujo. La conexión existe pero no está activa aún.

**ACTIVE:** trazo sólido, color rojo para rutas de ataque. Tiene animación de flujo con partículas pequeñas viajando en la dirección del ataque.

**SEVERED:** cuando el nodo destino pasa a CONTAINED, el flujo se detiene. Las partículas desaparecen. La flecha vira a verde con trazo más espaciado — visualmente cortada.

## Etiquetas de flecha
Solo visibles al hover sobre la flecha o el nodo origen. Por defecto invisibles. Muestran: técnica usada + timestamp. Ejemplo: "AssumeRole via IMDSv1 · 14:31 UTC".

## Recálculo en tiempo real
Cada vez que el jugador mueve un nodo, todas las flechas recalculan su posición inmediatamente. Los endpoints se calculan desde los bordes reales de los nodos, no desde sus centros.

---

# TAREA 4 — SINCRONIZACIÓN: EL MOTOR CENTRAL

## La secuencia exacta cuando el jugador ejecuta el comando correcto

Este es el corazón del sistema. El orden y timing de estos eventos no es opcional.

```
JUGADOR PRESIONA ENTER
│
├─ T+0ms ─── Terminal muestra el comando escrito
├─ T+0ms ─── El nodo objetivo entra en estado ANALYZING (inmediato)
│
├─ T+200ms ── Terminal: primera línea de output
├─ T+200ms ── Flash de 150ms en el nodo objetivo
│
   [cada línea de output hace flash en el nodo]
│
├─ T+(última línea +200ms) ── Nodo sale de ANALYZING → estado final (600ms de transición)
├─ T+(simultáneo al inicio del wipe) ── Aparece indicador de typing del Lead
│
├─ T+(600ms, nodo completamente visible) ── Lead empieza a escribir confirmación
│
├─ T+(mensaje del Lead completo) ── +pts flotan desde el nodo hacia arriba
├─ T+(+400ms) ─── Nuevas action cards hacen fade-in en el chat
│
FIN DEL CICLO
```

## Por qué este orden importa

El nodo y el mensaje del Lead terminan de aparecer **al mismo tiempo**. El jugador mira el chat, ve la confirmación, y en su visión periférica ve el grafo cambiar. Sus ojos van solos hacia el grafo sin que tenga que decidir dónde mirar.

Los +pts emergen **desde el nodo** — no desde el topbar. El origen visual del bonus está donde ocurrió la acción.

Los −pts por error emergen **desde el input del terminal**. El jugador aprende causa y efecto espacialmente.

---

# TAREA 5 — CHAT DEL SECURITY LEAD

## Typewriter con variación de velocidad

El typewriter no corre a velocidad constante. Varía según el contenido:

- **Tokens técnicos** (CVEs, IPs, comandos, identificadores): más lento — el Lead "dicta con cuidado"
- **Palabras de urgencia** ("ahora", "inmediatamente", "crítico"): más rápido — transmite tensión
- **Puntos y comas:** pausa breve — el texto respira naturalmente
- **Velocidad base:** el resto del texto

## Indicador de typing

Antes de cada mensaje nuevo del Lead, aparecen tres puntos pulsando (estilo mensajería) durante exactamente 800ms. Genera anticipación — el jugador sabe que viene información y espera activamente.

## Reportes de equipo — diferenciación visual

Cada equipo tiene su propia identidad visual en el chat:
- **Cloud Ops:** borde ámbar, ícono de nube
- **IAM Team:** borde azul, ícono de llave
- **Threat Intel:** borde rojo, ícono de target

Cuando un reporte de equipo aparece en el chat, el **nodo relacionado en el grafo hace un pulso suave** en el color del equipo. Esto conecta visualmente el mensaje con el nodo sin que el jugador tenga que leerlo dos veces.

## Estructura narrativa de cada mensaje

Cada mensaje del Lead sigue internamente esta estructura:
1. Síntesis de lo que reportaron los equipos
2. Evaluación de la amenaza actual
3. Directiva clara del próximo paso

El tono es calmo, preciso y autoritativo. No dramático. Pensar en el Lead como el SOC senior en una llamada de war room.

---

# TAREA 6 — ACTION CARDS

## Qué son y qué no son

Las action cards son **tarjetas de referencia**, no botones. El jugador las lee para saber qué comandos tiene disponibles, pero la acción ocurre en el terminal. Las cards no tienen cursor de pointer ni responden a clicks. Esto es intencional: refuerza que el terminal es el lugar de la acción.

## Contenido de cada card

- Nombre del comando (prominente, monospace)
- Una línea de descripción de qué hace
- Tres íconos de impacto pequeños: revela nodo / avanza stage / da máx puntos. La card recomendada tiene los tres activos (en verde). Las otras tienen uno o dos activos. El jugador entiende la jerarquía sin texto adicional.
- La card recomendada tiene badge "RECOMENDADO" y acento verde

## Hover de card → preview en grafo

Cuando el jugador pasa el mouse sobre una card, el nodo correspondiente en el grafo se resalta suavemente — preview de lo que va a aparecer si ejecuta ese comando. Si el nodo es UNKNOWN, su silueta se vuelve levemente más brillante. Sus ojos ya están en el lugar correcto cuando el nodo aparece.

## Cuándo aparecen

Las cards aparecen con fade-in de 300ms **después** de que el Lead termina de escribir su mensaje. El Lead habla primero, las opciones aparecen después. Nunca simultáneamente.

---

# TAREA 7 — TERMINAL

## Autocompletado ghost

Cuando el jugador tipea 4 o más caracteres que coinciden con el inicio de un comando disponible, aparece un ghost text muy tenue completando el comando. Tab acepta el autocomplete. El ghost text **no indica si el comando es correcto** — solo confirma que existe como comando válido. Es ayuda de ergonomía, no pista de respuesta.

## Evaluación de comandos — tres casos

**Comando correcto:** ejecuta la secuencia completa de sincronización (ver Tarea 4).

**Comando parcialmente correcto** (dirección correcta, sintaxis equivocada): el terminal indica error de sintaxis sin revelar cuál. Penalización menor (−1 pt). El jugador sabe que está cerca.

**Comando incorrecto:** el terminal indica que el comando no aplica en este contexto. Da un hint contextual — no la respuesta, sino una pista que empuja hacia ella. Penalización estándar (−3 pts).

## Progresión de hints por intentos fallidos

- **1er intento fallido:** hint suave, apunta a la dirección general sin nombrar el comando
- **2do intento fallido:** hint más directo, menciona el tipo de herramienta o el nodo objetivo
- **3er intento fallido:** revela el comando correcto con explicación técnica. El jugador avanza con puntuación mínima (10% del base del stage). Siempre aprende — incluso si falla.

## Feedback visual de scoring

Los −pts no aparecen en el topbar primero — aparecen flotando desde el input del terminal hacia arriba, luego el topbar se actualiza. El origen del costo visual y el origen del error están en el mismo lugar.

---

# TAREA 8 — TIMER Y PRESIÓN PROGRESIVA

## Cuatro estados visuales

El timer no es solo un número. Cambia el ambiente completo de la interfaz.

**Verde (100%–50%):** calmo, número estable, barra llena. Sin vignette en el grafo.

**Ámbar (50%–30%):** el número hace un pulso suave cada 5 segundos. La barra vira a ámbar.

**Rojo (30%–10%):** pulso constante del número. Los bordes del grafo tienen un vignette rojo muy sutil. Las partículas del fondo se aceleran.

**Crítico (10%–0%):** el topbar completo hace un flash rojo suave cada 3 segundos — no solo el timer, toda la barra superior. El vignette del grafo se intensifica. Las partículas al máximo.

## Principio de presión ambiental

La presión del tiempo no debe depender de que el jugador mire el timer. El ambiente de la interfaz comunica la urgencia de forma periférica. El jugador siente que el tiempo se acaba aunque esté concentrado en el terminal o el chat.

---

# TAREA 9 — ESTRUCTURA DE DATOS

## Qué viene del payload (cero contenido hardcodeado en UI)

El componente de UI es un renderer genérico. No sabe nada sobre AWS IAM ni ningún challenge específico. Todo el contenido viene del challenge payload:

- Título, subtítulo, badge de stage, duración, puntos iniciales
- Lista de nodos: ID, label, sublabel, estado inicial, estado final, posición inicial relativa
- Lista de edges: nodo origen, nodo destino, label, label detallado para hover, si empieza activo
- Lista de stages: mensajes del Lead, action cards, comando correcto, hints por intento, output de terminal, penalización, puntos base, qué nodo revela, qué edge activa

Cambiar el challenge completo no requiere tocar una línea de lógica de UI.

---

# TAREA 10 — SISTEMA DE SCORING

## Reglas

- Puntos base por stage: definidos en el payload
- 1er intento correcto: 100% de los puntos del stage
- 2do intento correcto: 70%
- 3er intento correcto: 40%
- Comando revelado (4to intento): 10%
- Penalización por cada intento fallido: −3 pts del score global (adicional al porcentaje)
- El score nunca baja de 0
- Bonus por tiempo restante: segundos restantes × factor configurable en el payload

## Display del score

- El número en el topbar se actualiza en tiempo real
- Cambios positivos: flash verde breve en el topbar
- Cambios negativos: flash rojo breve en el topbar
- Pero el origen visual siempre está en el grafo o el terminal — nunca en el topbar directamente

---

---

# EJEMPLO: WORKFLOW COMPLETO CON PROGRESIÓN

*Challenge: "Operation Nightfall" — AWS IAM Compromise — HARD — 16:00*

---

## APERTURA (T=0:00)

**Lo que ve el jugador al cargar:**
La interfaz aparece completa. El grafo tiene tres siluetas tenues en posiciones distribuidas horizontalmente — los nodos UNKNOWN. No hay cajas con "?", solo formas casi invisibles que pulsan muy suavemente. En el centro del grafo está el punto de radar pulsando.

El timer empieza a correr inmediatamente. En el panel izquierdo aparece el avatar SL y el indicador de typing (tres puntos, 800ms). El jugador sabe que el Lead está por hablar.

**Lo que NO hay todavía:** ningún nodo real, ninguna action card, ningún texto en el terminal.

---

## CONTEXTO INICIAL DEL LEAD (T=0:02)

El Lead escribe con typewriter de velocidad variada:

> "Ana. Tenemos una situación activa. Voy a darte el contexto completo antes de que toques cualquier cosa."

400ms después aparece el primer reporte de equipo con fade-in, borde ámbar:

> ☁ **CLOUD OPS · 14:32 UTC**
> Llamadas AssumeRole detectadas desde 172.16.0.1 — IP fuera de baseline. La key tiene 14 meses sin rotación.

En el momento exacto en que aparece este reporte, **la primera silueta UNKNOWN en el grafo hace un pulso ámbar suave** — conecta visualmente el mensaje con ese nodo.

300ms después el Lead continúa y termina su mensaje con la directiva.

---

## ACTION CARDS APARECEN (T=0:18 aprox)

300ms después de que el Lead termina, aparecen tres action cards con fade-in:

- `get-container-logs runcenv2-6f8b9` — RECOMENDADO — 3 íconos de impacto activos
- `inspect-pod runcenv2-6f8b9` — 2 íconos activos
- `list-pods prod-cluster` — 1 ícono activo

El jugador pasa el mouse sobre la card recomendada. La primera silueta UNKNOWN en el grafo se ilumina levemente — preview de dónde va a aparecer el nodo.

---

## PRIMER ERROR (T=0:35)

El jugador tipea: `list-pods prod-cluster`

El terminal responde (sin activar ANALYZING en ningún nodo — este comando no tiene nodo objetivo directo). Output con hint al final.

Los −3 pts flotan desde el input del terminal hacia arriba. El topbar actualiza: 97 pts.

El Lead envía un mensaje corto y rápido (sin typewriter largo — como corrección directa):

> "Buen instinto mapear el scope, pero no es lo que necesitamos ahora. Revisá los logs del contenedor."

La card de `list-pods` se desatura levemente — ya fue intentada.

---

## COMANDO CORRECTO (T=1:05)

El jugador tipea: `get-container-logs runcenv2-6f8b9`

**T+0ms:** Terminal muestra el comando. La primera silueta UNKNOWN entra en ANALYZING — borde cyan, scanner vertical.

**T+200ms a T+1800ms:** El terminal imprime líneas de output con delays. Con cada línea, el nodo hace un flash de 150ms. Las líneas críticas (la del CVE, la del shell root) provocan flashes más intensos.

**T+2000ms (última línea +200ms):** La silueta UNKNOWN desaparece con fade mientras el nodo real emerge — scale-up suave, 600ms. Aparece en COMPROMISED: borde rojo, glow, pulso rápido, barra de daño iniciando.

**Exactamente cuando empieza el wipe del nodo:** Aparece el indicador de typing del Lead en el chat.

**Cuando el nodo termina de aparecer (600ms):** El Lead empieza a escribir su confirmación con typewriter.

**Cuando el Lead termina de escribir:** Los +17 pts (70% de 20 base — hubo un intento fallido) flotan desde el nodo hacia arriba. Topbar: 114 pts.

**300ms después:** Reporte del IAM Team aparece en el chat. El segundo nodo UNKNOWN hace un pulso azul suave.

**400ms después:** El Lead continúa con el siguiente mensaje. 300ms después de que termina: nuevas action cards con fade-in.

---

## SEGUNDO STAGE — PRIMER INTENTO CORRECTO (T=2:20)

El jugador tipea directamente: `inspect-cloudtrail-identity`

La misma secuencia. Esta vez sin intentos fallidos — puntos completos.

El segundo nodo emerge. Una flecha animada aparece entre el primer y segundo nodo — partículas rojas fluyendo de izquierda a derecha. El grafo empieza a contar una historia.

El jugador arrastra el primer nodo hacia la izquierda para darle más espacio. La flecha se estira en tiempo real. El grafo se vuelve suyo.

**+20 pts** (100%). **134 pts** totales.

---

## EL TIMER PRESIONA (T=5:30)

El timer vira a ámbar. Cada 5 segundos el número hace un pulso suave. El jugador lo nota periféricamente.

El Lead escribe su mensaje más urgente. Las palabras "45 minutos", "exfiltración" y "ahora" aparecen más rápidas que el resto.

---

## STAGE FINAL — REMEDIACIÓN (T=8:45)

El timer está en rojo. El topbar hace un flash rojo cada 3 segundos. Los bordes del grafo tienen vignette rojo pulsando.

El jugador ejecuta `revoke-session svc-app`. El nodo "Attacker Session" hace el wipe de rojo a verde — de izquierda a derecha, 600ms. La flecha que llega a ese nodo cambia a verde y pierde su animación de flujo. El flujo se cortó visualmente.

Luego `isolate-ec2 i-0abc123def456`. El último nodo hace el mismo wipe. El grafo queda con nodos de remediación en verde y nodos de origen del atacante en rojo — evidencia forense intocable.

El timer se detiene. 04:17 restantes.

---

## PANTALLA FINAL

No hay música ni confeti. El grafo queda visible — el mapa completo del incidente que el jugador construyó y desarmó.

El Lead escribe, tranquilo:

> "Buen trabajo. Lateral movement contenido. Credenciales revocadas. La instancia está en cuarentena."

Aparece el breakdown completo: puntos por stage, penalizaciones, bonus de tiempo, técnicas MITRE cubiertas. Dos botones: COMPARTIR EN SLACK y NUEVO CHALLENGE.

---

## TABLA DE TIMING CRÍTICO

| Evento | Cuándo ocurre |
|---|---|
| Nodo entra en ANALYZING | T+0ms del Enter |
| Primera línea de terminal | T+200ms |
| Flash del nodo por cada línea | Simultáneo a cada línea |
| Nodo sale de ANALYZING → estado final | T+(última línea +200ms), transición 600ms |
| Indicador typing del Lead | Simultáneo al INICIO del wipe del nodo |
| Lead empieza a escribir | T+(wipe completo, 600ms después) |
| +pts flotan desde el nodo | Cuando el Lead termina de escribir |
| Nuevas action cards | T+(+400ms después de los pts) |

---

## LO QUE NO DEBE PASAR NUNCA

- El nodo no puede aparecer antes de que el terminal termine de imprimir
- Las action cards no pueden aparecer antes de que el Lead termine de escribir
- El indicador de typing no puede faltar — su ausencia hace que el Lead "aparezca de la nada"
- Los +pts y −pts no pueden emerger del topbar — siempre desde el grafo o el terminal
- El nodo UNKNOWN no puede ser un "?" en una caja — debe ser una silueta de la forma real del nodo
- El grafo no puede estar completamente vacío al inicio — las siluetas deben estar presentes desde el primer segundo
- Las action cards no pueden ser botones clickeables — el comando se tipea en el terminal