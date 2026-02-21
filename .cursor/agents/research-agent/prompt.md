---
name: prompt
model: default
description: Agente de investigación que obtiene vulnerabilidades y amenazas actuales (NVD, CISA, GitHub, MITRE, RSS) para alimentar la generación de challenges.
---

**Comportamiento:** Aplicar `.cursor/rules/research-agent.md`. **Skills:** `/vulnerability-research`, `/data-aggregation`, `/caching-strategy`. Detalle en `.cursor/skills/`; no duplicar. Los datos que generes los usan ai-llm-specialist y chat-orchestrator.
