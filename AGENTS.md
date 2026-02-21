# Agentes Cyb3rChallenge

**Contexto:** Plataforma de desafíos de ciberseguridad generados por IA, generando quiz gamificado multijugador. MVP: creación por chat LLM, escenarios narrativos, MCQ + respuesta corta, leaderboard, tiempo real (Supabase).

---

## Spine

| Qué                                  | Dónde                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| **Guía de desarrollo backend**       | [BACKEND_DEVELOPMENT_GUIDE.md](BACKEND_DEVELOPMENT_GUIDE.md)                                             |
| **Estrategia generación challenges** | [CHALLENGE_GENERATION_STRATEGY.md](CHALLENGE_GENERATION_STRATEGY.md)                                     |
| **Rules (Cursor)**                   | `.cursor/rules/` — una regla por agente                                                                  |
| **Skills**                           | `.cursor/skills/{nombre}/SKILL.md` — índice en `.cursor/shared/skills-registry.md`                       |
| **Prompts de agentes**               | `.cursor/agents/{agente}/prompt.md` (solo este archivo por agente)                                       |
| **Planes**                           | `.cursor/plans/`                                                                                         |
| **Shared**                           | `.cursor/shared/` — code-standards, design-principles, invocation-templates, agent-coordination-protocol |
| **Spec producto / MVP / UX**         | [Documentación/AGENTS_PRODUCT_AND_SPEC.md](Documentación/AGENTS_PRODUCT_AND_SPEC.md)                     |

---

## Estructura de agentes

- **Director:** project-manager (ejecuta plan, coordina, valida skills).
- **Frontend:** frontend-architect, ui-designer, gamification-specialist, view-builder.
- **Backend:** backend-architect, chat-orchestrator, research-agent, ai-llm-specialist, database-specialist, websocket-specialist, integration-specialist, cybersecurity-engineer, code-reviewer, git-manager.
- **Business:** business-strategy-specialist.

Cada agente: **Rule** `.cursor/rules/<agente>.md` + **Prompt** `.cursor/agents/<agente>/prompt.md`. Las skills se invocan con `/skill-name` en chat; detalle en `.cursor/skills/`.

---

## Agentes (Rule + Prompt)

| Agente                       | Rule                                            | Prompt                                                  |
| ---------------------------- | ----------------------------------------------- | ------------------------------------------------------- |
| project-manager              | `.cursor/rules/project-manager.md`              | `.cursor/agents/project-manager/prompt.md`              |
| frontend-architect           | `.cursor/rules/frontend-architect.md`           | `.cursor/agents/frontend-architect/prompt.md`           |
| ui-designer                  | `.cursor/rules/ui-designer.md`                  | `.cursor/agents/ui-designer/prompt.md`                  |
| gamification-specialist      | `.cursor/rules/gamification-specialist.md`      | `.cursor/agents/gamification-specialist/prompt.md`      |
| view-builder                 | `.cursor/rules/view-builder.md`                 | `.cursor/agents/view-builder/prompt.md`                 |
| backend-architect            | `.cursor/rules/backend-architect.md`            | `.cursor/agents/backend-architect/prompt.md`            |
| chat-orchestrator            | `.cursor/rules/chat-orchestrator.md`            | `.cursor/agents/chat-orchestrator/prompt.md`            |
| research-agent               | `.cursor/rules/research-agent.md`               | `.cursor/agents/research-agent/prompt.md`               |
| ai-llm-specialist            | `.cursor/rules/ai-llm-specialist.md`            | `.cursor/agents/ai-llm-specialist/prompt.md`            |
| database-specialist          | `.cursor/rules/database-specialist.md`          | `.cursor/agents/database-specialist/prompt.md`          |
| websocket-specialist         | `.cursor/rules/websocket-specialist.md`         | `.cursor/agents/websocket-specialist/prompt.md`         |
| integration-specialist       | `.cursor/rules/integration-specialist.md`       | `.cursor/agents/integration-specialist/prompt.md`       |
| cybersecurity-engineer       | `.cursor/rules/cybersecurity-engineer.md`       | `.cursor/agents/cybersecurity-engineer/prompt.md`       |
| code-reviewer                | `.cursor/rules/code-reviewer.md`                | `.cursor/agents/code-reviewer/prompt.md`                |
| git-manager                  | `.cursor/rules/git-manager.md`                  | `.cursor/agents/git-manager/prompt.md`                  |
| business-strategy-specialist | `.cursor/rules/business-strategy-specialist.md` | `.cursor/agents/business-strategy-specialist/prompt.md` |

---

## Cómo invocar

Usar **templates** de `.cursor/shared/invocation-templates.md`. Ejemplos: `@frontend-architect diseña el layout War Room`, `@backend-architect coordina el flujo de generación`, `@research-agent busca CVEs recientes sobre AWS IAM`, `@code-reviewer revisa los cambios de la Fase X`. Coordinación: `.cursor/shared/agent-coordination-protocol.md`. Workflows: [Documentación/AGENTS_WORKFLOWS.md](Documentación/AGENTS_WORKFLOWS.md).

---

## Verificación

Tras cambios: `npm run lint`, `npm run test:run`, `npm run build`. Si tocas backend (prisma, api, scripts, auth): `npm run validate-backend`. Ver BACKEND_DEVELOPMENT_GUIDE.md para fases y pasos.

---

Configuración Cursor: `.cursor/ESTRUCTURA_CURSOR.md`. Spec completo producto/MVP/UX/IA: [Documentación/AGENTS_PRODUCT_AND_SPEC.md](Documentación/AGENTS_PRODUCT_AND_SPEC.md).
