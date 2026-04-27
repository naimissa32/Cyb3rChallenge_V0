# Product Marketing Context

*Last updated: 2026-04-09*

---

## Product Overview

**One-liner:**
"Train Your Security Team Before Attackers Do" — AI-powered cybersecurity challenges based on real, current threats.

**What it does:**
Cyb3rChallenge prepares security teams with realistic, interactive incident response training that simulates real-world breaches and pressure. Generates personalized challenges from live CVEs and threat intelligence using AI, with gamified multiplayer competition—no lab infrastructure required.

**Tagline:**
"Train before. Threats arrive." / "El Duolingo de Incident Response"

**Product category:**
Security Awareness Training / Gamified Cybersecurity Training Platform / Tabletop Exercise Automation

**Product type:**
SaaS B2B (freemium model)

**Business model:**
- **Starter** — Free: up to 50 team members, 5 challenges/month, basic analytics
- **Professional** — $299/month: up to 500 members, unlimited challenges, advanced analytics, real-time threat updates
- **Enterprise** — Custom: unlimited members, SSO/SAML, compliance audits, dedicated support, on-premise option

---

## Target Audience

**Target companies:**
- LATAM-first: Argentina → Brasil → México
- Sector privado con equipos de seguridad (SOC, IR teams)
- Universidades y bootcamps de ciberseguridad
- Empresas con necesidades de compliance (HIPAA, PCI-DSS, GDPR)

**Decision-makers:**
- CISOs (comprador principal)
- Security Managers (implementador)
- Training Coordinators / L&D en IT Security
- Profesores y coordinadores de programas de ciberseguridad

**Primary use case:**
Reemplazar tabletop exercises y security awareness training estáticos con simulaciones de incident response interactivas, actualizadas y escalables.

**Jobs to be done:**
1. "Preparar a mi equipo para responder correctamente antes de que un ataque real ocurra"
2. "Mantener el training actualizado con amenazas reales sin depender de un facilitador"
3. "Demostrar al board/directivos que el equipo está entrenado y mejorar métricas de ROI del programa de seguridad"

**Use cases:**
- SOC teams: practice triage e incident response ante nuevas amenazas
- Security awareness: onboarding y training continuo para analistas
- Universidades/bootcamps: ejercicios prácticos sin infraestructura de laboratorio
- Compliance training: preparación para auditorías y certificaciones
- Red team/Blue team drills: simulaciones competitivas en tiempo real

---

## Personas

| Persona | Cares about | Challenge | Value we promise |
|---------|-------------|-----------|------------------|
| **CISO** | ROI del programa de seguridad, compliance, reducir riesgo | Justificar inversión en training; demostrar mejora real | Analytics y métricas claras de progreso; reportes para el board |
| **Security Manager** | Preparar al equipo, mantener contenido actualizado | Falta de tiempo; training obsoleto; equipo desenganchado | Generación automática con IA; training siempre actualizado |
| **Analista SOC** | Aprender con casos reales; no aburrirse con quizzes genéricos | Training desconectado de la realidad del trabajo diario | Scenarios realistas con presión real; competencia con peers |
| **Instructor/Profesor** | Enseñar con casos prácticos sin montar laboratorios | Setup costoso y complejo para ejercicios prácticos | Challenges listos en segundos; sin infraestructura requerida |

---

## Problems & Pain Points

**Core problem:**
Las amenazas evolucionan cada día, pero el training de seguridad es estático, obsoleto y aburrido. Los equipos no están preparados para responder a incidentes reales.

**Why alternatives fall short:**
- **Presentaciones y quizzes genéricos**: no simulan presión real ni contexto de incidente actual
- **Tabletop exercises tradicionales**: requieren facilitador, son caros y no escalan
- **Plataformas tipo HackTheBox/TryHackMe**: requieren infraestructura de laboratorio compleja; orientadas a individual, no a equipos
- **LMS corporativos**: contenido desactualizado, completamente desenganchante

**What it costs them:**
- Tiempo: horas de setup para ejercicios que se quedan obsoletos en semanas
- Dinero: facilitadores de tabletop exercises son caros; laboratorios cuestan más
- Oportunidad: equipos no preparados = mayor tiempo de respuesta ante brechas reales (MTTR alto)
- Risk: 70% de empleados sigue comportamientos riesgosos después del training tradicional

**Emotional tension:**
"Sé que mi equipo no está listo, pero no tengo cómo demostrárselo ni cómo mejorarlo rápido. Si pasa algo mañana, perdemos."

**Pain points específicos (verbatim del producto):**
- "Threats evolve every day. Teams don't."
- "Teams are slow to prepare"
- "Bored and disengaged"
- "Training doesn't reflect reality"
- "Attackers train every single day"

---

## Competitive Landscape

**Directo (mismo problema, misma solución):**
- HackTheBox / TryHackMe — caen corto porque requieren VMs y laboratorios complejos; orientados a individual, no a equipos; no generan contenido desde CVEs actuales en tiempo real

**Secundario (mismo problema, solución diferente):**
- Tabletop exercises facilitados (consultoras) — caen corto porque no escalan, son caros, dependen de facilitador humano, y son difíciles de iterar
- KnowBe4 / Proofpoint Security Awareness — caen corto porque son quizzes genéricos sin simulación real de incidentes ni contexto técnico profundo

**Indirecto (enfoque conflictivo):**
- No hacer nada / confiar en certificaciones (CISSP, CompTIA) — caen corto porque el conocimiento teórico no se traduce en capacidad de respuesta bajo presión

---

## Differentiation

**Key differentiators:**
- **No infrastructure required**: challenges basados en conocimiento, sin VMs ni labs
- **AI-powered real-time generation**: challenges generados desde CVEs actuales en segundos
- **Multiplayer competitivo**: experiencia tipo Kahoot pero para incident response (2 moods: Chill y War Room)
- **Narrative interactiva con Security Lead**: simula la presión y contexto de un incidente real
- **LATAM-native**: pricing en USD/ARS adaptado, primero en español

**How we do it differently:**
Automatizamos y gamificamos tabletop exercises. En vez de contratar un facilitador, la IA actúa como Security Lead que guía al equipo a través de un escenario basado en amenazas reales actuales.

**Why that's better:**
- 10x más barato que tabletop exercises facilitados
- Actualizado automáticamente con nuevas amenazas (no hay que esperar al próximo ciclo de training)
- Más engaging: competencia + presión simulada = mayor retención
- Escalable: de 5 a 5000 usuarios sin cambiar de herramienta

**Why customers choose us:**
"Because they've already experienced the incident before it happens."

---

## Objections

| Objection | Response |
|-----------|----------|
| "Ya tenemos KnowBe4 / plataforma X" | Somos complementarios, no reemplazamos awareness básico. Llevamos el training al siguiente nivel: simulación real de decisiones bajo presión con amenazas actuales. |
| "¿Cómo sé que el contenido es preciso?" | Los challenges se generan desde CVEs verificados y threat intelligence en tiempo real. Cada challenge incluye fuentes y justificaciones técnicas. |
| "Nuestro equipo no tiene tiempo para training" | Challenges de 10-15 minutos. Multiplayer asincrónico disponible. Sin setup. Empezar en segundos. |
| "¿Qué pasa si la IA genera algo incorrecto?" | El host puede revisar y editar cualquier challenge antes de jugarlo. La IA es el punto de partida, no el árbitro. |

**Anti-persona:**
- Empresas sin equipo de seguridad dedicado (menos de 5 personas en IT en total)
- Organizaciones que buscan certificaciones formales (no somos un LMS para compliance formal)
- Equipos que solo quieren phishing simulation (muy específico, no nuestro core)

---

## Switching Dynamics

**Push (qué los empuja a salir de su solución actual):**
- El training existente está desactualizado y el equipo lo sabe (lo ignoran)
- Un incidente real mostró gaps en la preparación del equipo
- El board/directivos piden métricas de efectividad del training que no pueden proveer

**Pull (qué los atrae a nosotros):**
- "Challenges en segundos basados en amenazas de hoy" — velocidad + relevancia
- Prueba gratuita sin fricción, sin tarjeta de crédito
- Interfaz que parece una herramienta real de operaciones, no un LMS corporativo

**Habit (qué los mantiene con la solución actual):**
- Ya pagaron KnowBe4 por un año
- El proceso de aprobación de nuevas herramientas es largo
- "Siempre lo hemos hecho así con tabletops"

**Anxiety (qué les preocupa de cambiar):**
- "¿Qué tan preciso es el contenido generado por IA?"
- "¿Cómo integro esto con mi proceso de compliance existente?"
- "¿El equipo realmente va a usarlo o es otra herramienta que nadie toca?"

---

## Customer Language

**How they describe the problem:**
- "Mi equipo no está listo para responder a un ataque real"
- "El training que tenemos es un PowerPoint de hace 3 años"
- "Los tabletop exercises cuestan una fortuna y tardan meses en organizar"
- "Threats evolve every day. Teams don't."
- "Attackers train every single day. We don't."

**How they describe us:**
- "Como Kahoot pero para incident response"
- "El Duolingo de la ciberseguridad"
- "Training que parece un simulador real, no un quiz de RRHH"

**Words to use:**
- "Real threats" / "amenazas reales"
- "Incident response"
- "Simulated pressure" / "presión real"
- "CVE-based" / "threat intelligence"
- "No infrastructure required"
- "AI-powered generation"
- "Train before. Threats arrive."

**Words to avoid:**
- "Learning management system" / "LMS" (suena corporativo/aburrido)
- "Compliance training" como posicionamiento principal (es un beneficio, no el hook)
- "Quiz" (implica algo fácil y desconectado)
- "Gamification" como término técnico (mostrar la experiencia, no el concepto)

**Glossary:**
| Term | Meaning |
|------|---------|
| Challenge | Escenario de incident response completo con preguntas y narrativa |
| Chill Mode | Modo de juego relajado, tono amigable |
| War Room Mode | Modo de juego con presión alta, urgencia real |
| Security Lead | Personaje de IA que narra y guía el escenario |
| Threat Feed | Feed en tiempo real de CVEs y amenazas actuales |
| Session | Partida multijugador de un challenge |
| Tabletop (exercise) | Ejercicio de simulación de incidente facilitado por humano (lo que reemplazamos) |

---

## Brand Voice

**Tone:**
Urgente, técnico, directo. Transmite que esto es una herramienta seria para profesionales, no un juego corporativo.

**Style:**
- Oraciones cortas. Puntos fuertes. Sin relleno.
- Second-person: "Tu equipo", "Tu objetivo es..."
- Mezcla español/inglés según contexto (español para LATAM, inglés para copy técnico y UI)
- Imperativo cuando corresponde: "Entrená antes. Las amenazas no esperan."

**Personality:**
- **Urgente**: Los ataques no esperan. El training tampoco puede.
- **Técnico**: Hablamos el idioma del SOC, no de RRHH.
- **Inmersivo**: El producto se siente como una sala de operaciones real.
- **Directo**: Sin marketing fluff. Los hechos hablan.
- **Motivador**: Tu equipo puede estar listo. Esta es la forma.

---

## Proof Points

**Metrics (aspiracionales/landing):**
- 50K+ Teams Ready Faster
- 10K+ Vulnerabilities Covered
- 1M+ Challenges Created Daily
- 98% Organizations Trust Us

**Target customers/logos:**
- Empresas enterprise tech (Microsoft, Google, Meta, Apple, Amazon, Salesforce aparecen en la landing)
- LATAM: empresas con equipos de SOC, universidades con programas de ciberseguridad

**Value themes:**
| Theme | Proof |
|-------|-------|
| Velocidad | "Create a challenge in seconds" — vs horas de prep para tabletop tradicional |
| Relevancia | Generado desde CVEs actuales — siempre actualizado |
| Engagement | Multiplayer + gamification — retención superior vs quizzes estáticos |
| ROI | Analytics de progreso para reportar al board |
| Accesibilidad | No infrastructure — cualquier equipo puede empezar hoy |

---

## Goals

**Business goal:**
Conseguir los primeros 100 equipos pagos en LATAM (Argentina-first). Demostrar product-market fit antes de expandir a Brasil y México.

**Conversion action:**
"Start Free Trial" → crear primer challenge → invitar al equipo → upgrade a Professional

**Current metrics:**
MVP en desarrollo activo. Sin métricas públicas de usuarios reales todavía (producto en etapa pre-launch / early access).
