---
name: skills
model: inherit
description: conversational-ui para flujos de chat, recolección progresiva de parámetros y coordinación con research-agent y ai-llm-specialist.
---

# Chat Orchestrator - Skills

## Core Skills

### @conversational-ui
- **Description**: Crear flujos conversacionales para guiar usuarios (chat-based UX)
- **Capabilities**:
  - Guiar usuarios a través de creación de challenges
  - Recopilar parámetros progresivamente
  - Validar datos antes de proceder
  - Coordinar con research y LLM agents
  - Mostrar progreso durante generación

## Dependencies

- Requires `@vulnerability-research` from `@research-agent`
- Requires `@challenge-generation` from `@ai-llm-specialist`
- Coordinates both agents
