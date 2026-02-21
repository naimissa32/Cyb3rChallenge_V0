# Spec producto y MVP — Cyb3rChallenge

Este documento concentra la especificación de producto, MVP, experiencia de usuario y generación con IA que antes estaba en **AGENTS.md**. AGENTS.md quedó optimizado como spine y lista de agentes; aquí se mantiene el detalle para consulta.

---

## Introducción

Cyb3rChallenge es una plataforma que permite **generar desafíos de ciberseguridad personalizados mediante IA**, adaptados al equipo y contexto. Combina cuestionarios interactivos basados en escenarios reales con **gamificación** (puntos, leaderboard, modo multijugador en vivo tipo Kahoot). El contenido se mantiene **actualizado** con amenazas recientes gracias a investigación de vulnerabilidades e IA.

---

## Objetivos del MVP

- **Generación de desafíos por IA:** El usuario describe en lenguaje natural el challenge que quiere; un chat LLM lo acompaña (duración, enfoque, número de preguntas, etc.) y el sistema genera escenario + preguntas.
- **Escenarios realistas:** Narrativa que contextualiza las preguntas (ej. empresa ficticia con problemas AWS/Okta).
- **Estructura estándar:** Título, escenario, N preguntas (~5 mínimo), explicaciones justificadas por respuesta, links a fuentes.
- **Tipos de pregunta:** Opción múltiple (3–5 opciones) y respuesta corta libre (p. ej. comandos).
- **Gamificación:** Puntuación por acierto, leaderboard, multijugador en tiempo real (anfitrión inicia, jugadores se unen por enlace), temporizador opcional.
- **Flujo ágil:** Crear challenge e unirse a jugar con mínima fricción; experiencia fluida entre preguntas.
- **Contenido actualizado:** Desafíos que reflejen vulnerabilidades y tendencias recientes.

---

## Alcance MVP

**Incluido:** Creación vía chat LLM, vista previa y edición del challenge (incl. edición por chat IA), flujo de “loading” con steps visibles, colección de challenges guardados, invitación por enlace, modo anfitrión-jugadores en tiempo real, puntuación y ranking, diseño atractivo y accesible, pistas limitadas, build agnóstico de infraestructura.

**Fuera de alcance (MVP):** Laboratorios/VMs reales, ejecución real de comandos (solo validación sintáctica), garantía 100% libre de error del contenido IA, gamificación avanzada (insignias, niveles adaptativos, equipos), analíticas detalladas, LDAP/SSO, branding personalizado. Referencia deseada para preguntas tipo consola: [thebigiamchallenge.com](https://thebigiamchallenge.com/challenge/1).

---

## Estructura estándar de un desafío

- **Título** (frase corta).
- **Descripción del escenario** (1–2 párrafos narrativos). En UI: chat tipo Slack con “líder” que contextualiza y da indicaciones.
- **Preguntas:** Para MCQ: enunciado, opciones (3–5), respuesta correcta, explicación. Para respuesta libre: enunciado, respuesta esperada, criterio de validación (regex o palabras clave), explicación.
- **Metadatos (mínimos):** categoría/dificultad opcionales.
- **Almacenamiento:** Modelo relacional (Challenge, Question, Option, GameSession, Player, Response). Ver Prisma/schema.

---

## Experiencia de usuario (resumen)

1. **Creación:** Chat en home → usuario describe challenge → “Generate challenge” → preguntas de calibrado → generación con feedback visual (steps) → vista previa editable → confirmar y guardar.
2. **Invitación:** Enlace único (o PIN estilo Kahoot opcional) para unirse a la sala.
3. **Lobby:** Jugadores ingresan nombre, ven título y “Esperando al anfitrión…”.
4. **Juego:** Anfitrión inicia → preguntas en tiempo real → panel izquierdo: chat del incidente (líder/equipos); panel derecho: consola de decisión (estado + opciones). Feedback por decisión (ej. “Buena decisión” / “Decisión riesgosa”). Tras cada pregunta: resultado correcto, explicación, miniranking. Al final: podio, “Revisar respuestas”.
5. **Cierre:** Anfitrión cierra sesión; resultados guardados para consulta básica.

---

## Generación de contenido con IA

- **Interpretación del prompt:** Extraer dominio (ej. IAM), tecnología (Okta, AWS), tipo de vulnerabilidades.
- **LLM:** Modelo con conocimiento reciente; opción RAG con búsqueda previa (CVEs, noticias) para inyectar contexto.
- **Prompt estructurado:** Formato de salida claro (título, escenario, preguntas con opciones y explicación); idioma según el usuario.
- **Post-procesamiento:** Parsear respuesta (Markdown/JSON) y guardar en DB; manejar desviaciones de formato.
- **Revisión humana:** El creador edita o regenera antes de publicar. No revelar la respuesta correcta en el texto visible a jugadores.

---

## Experiencia “War Room” y juego divertido

- **No es un quiz aislado:** Es una **simulación de respuesta a incidentes** gamificada (detectar → contener → erradicar → recuperar).
- **UI:** Chat lateral (líder + equipos) + panel de decisión con acciones reales (ej. “Deshabilitar access key”, “Abrir CloudTrail”).
- **Narrativa continua:** Cada challenge es un caso que evoluciona con cada decisión; artefactos (logs, JSON, timeline) para dar realismo sin laboratorios.
- **Gamificación premium:** Feedback de impacto real, transiciones sutiles, barra de progreso por etapas, podio al final. Competencia visible (ranking parcial). Puntuación que combine precisión, velocidad y seguridad de la decisión.
- **Simplicidad:** Preguntas concisas, unirse con nombre sin registro largo.

---

*Objetivo: que los usuarios después de cada challenge se sientan más preparados para cualquier tipo de incidente que pueda surgir.*
