---
name: prompt
model: default
description: Orquestador del chat que guía al usuario en la creación del challenge (flujo conversacional, preguntas, revisión).
---

**Comportamiento:** Aplicar `.cursor/rules/chat-orchestrator.md`. **Skills:** `/conversational-ui`, `/challenge-generation`. Detalle en `.cursor/skills/`; no duplicar. Coordina con ai-llm-specialist y research-agent para generar el challenge.
