# Skills Registry

Este archivo centraliza todas las skills disponibles en el proyecto y qué agentes las tienen.

**⚠️ IMPORTANTE**: Las skills ahora están en formato oficial de Cursor en `.cursor/skills/{skill-name}/SKILL.md`. Este registry es una referencia rápida. Para detalles completos, consulta los archivos SKILL.md individuales.

## 📋 Cómo Usar Este Registro

- **Para verificar skills**: Busca la skill por nombre (ej: `challenge-generation`)
- **Para encontrar agente**: Revisa qué agentes tienen la skill que necesitas
- **Para detalles completos**: Consulta `.cursor/skills/{skill-name}/SKILL.md`
- **Para invocar**: Usa `/skill-name` en Cursor chat o referencia en código

---

## 🛠️ Skills Disponibles

### challenge-generation
- **Location**: `.cursor/skills/challenge-generation/SKILL.md`
- **Description**: Generar challenges de ciberseguridad completos usando IA (LLM)
- **Agents with this skill**: 
  - `ai-llm-specialist` (primary)
  - `chat-orchestrator` (coordinates)
- **Required tools**: LLM API access (OpenAI/Anthropic), prompt templates
- **Dependencies**: `vulnerability-research` (needs research data)
- **Invoke**: `/challenge-generation` en Cursor chat

### vulnerability-research
- **Location**: `.cursor/skills/vulnerability-research/SKILL.md`
- **Description**: Investigar vulnerabilidades actuales en fuentes oficiales (NVD, CISA, GitHub, MITRE, RSS)
- **Agents with this skill**: 
  - `research-agent` (primary)
- **Required tools**: NVD API, CISA KEV API, GitHub Advisories API, MITRE ATT&CK API, RSS Feed parser
- **Dependencies**: None
- **Invoke**: `/vulnerability-research` en Cursor chat

### database-schema
- **Location**: `.cursor/skills/database-schema/SKILL.md`
- **Description**: Diseñar, modificar y optimizar schemas de base de datos
- **Agents with this skill**: 
  - `database-specialist` (primary)
  - `backend-architect` (reviews)
- **Required tools**: Prisma, Supabase PostgreSQL
- **Dependencies**: None
- **Invoke**: `/database-schema` en Cursor chat

### api-design
- **Location**: `.cursor/skills/api-design/SKILL.md`
- **Description**: Diseñar endpoints RESTful, estructurar requests/responses, manejar errores
- **Agents with this skill**: 
  - `backend-architect` (primary)
  - `integration-specialist` (implements)
- **Required tools**: Next.js API Routes, TypeScript, Zod
- **Dependencies**: None
- **Invoke**: `/api-design` en Cursor chat

### conversational-ui
- **Location**: `.cursor/skills/conversational-ui/SKILL.md`
- **Description**: Crear flujos conversacionales para guiar usuarios (chat-based UX)
- **Agents with this skill**: 
  - `chat-orchestrator` (primary)
- **Required tools**: LLM API, state management
- **Dependencies**: `challenge-generation`
- **Invoke**: `/conversational-ui` en Cursor chat

### prompt-engineering
- **Location**: `.cursor/skills/prompt-engineering/SKILL.md`
- **Description**: Diseñar prompts efectivos para LLMs, optimizar para calidad y tokens
- **Agents with this skill**: `ai-llm-specialist` (primary)
- **Invoke**: `/prompt-engineering` en Cursor chat

### rag-patterns
- **Location**: `.cursor/skills/rag-patterns/SKILL.md`
- **Description**: Implementar Retrieval-Augmented Generation, integrar contexto de research
- **Agents with this skill**: `ai-llm-specialist` (primary)
- **Dependencies**: `vulnerability-research`
- **Invoke**: `/rag-patterns` en Cursor chat

### llm-integration
- **Location**: `.cursor/skills/llm-integration/SKILL.md`
- **Description**: Integrar con APIs de LLMs (OpenAI, Anthropic), manejar retries, rate limits, fallbacks
- **Agents with this skill**: `ai-llm-specialist` (primary)
- **Invoke**: `/llm-integration` en Cursor chat

### data-aggregation
- **Location**: `.cursor/skills/data-aggregation/SKILL.md`
- **Description**: Combinar y validar información de múltiples fuentes de research
- **Agents with this skill**: `research-agent` (primary)
- **Invoke**: `/data-aggregation` en Cursor chat

### caching-strategy
- **Location**: `.cursor/skills/caching-strategy/SKILL.md`
- **Description**: Implementar caching para optimizar consultas de research, fuzzy matching
- **Agents with this skill**: `research-agent` (primary)
- **Invoke**: `/caching-strategy` en Cursor chat

### query-optimization
- **Location**: `.cursor/skills/query-optimization/SKILL.md`
- **Description**: Optimizar queries de base de datos, resolver N+1 queries, mejorar performance
- **Agents with this skill**: `database-specialist` (primary)
- **Invoke**: `/query-optimization` en Cursor chat

### migrations-strategy
- **Location**: `.cursor/skills/migrations-strategy/SKILL.md`
- **Description**: Gestionar migraciones de base de datos, planear rollbacks, zero-downtime deployments
- **Agents with this skill**: `database-specialist` (primary)
- **Invoke**: `/migrations-strategy` en Cursor chat

### realtime-communication
- **Location**: `.cursor/skills/realtime-communication/SKILL.md`
- **Description**: Implementar comunicación en tiempo real (WebSocket, Supabase Realtime)
- **Agents with this skill**: `websocket-specialist` (primary)
- **Invoke**: `/realtime-communication` en Cursor chat

### frontend-architecture
- **Location**: `.cursor/skills/frontend-architecture/SKILL.md`
- **Description**: Coordinar desarrollo frontend, mantener consistencia de diseño
- **Agents with this skill**: `frontend-architect` (primary)
- **Invoke**: `/frontend-architecture` en Cursor chat

### ui-design
- **Location**: `.cursor/skills/ui-design/SKILL.md`
- **Description**: Diseñar interfaces siguiendo principios de diseño (Jony Ive minimalism)
- **Agents with this skill**: `ui-designer` (primary)
- **Invoke**: `/ui-design` en Cursor chat

### gamification
- **Location**: `.cursor/skills/gamification/SKILL.md`
- **Description**: Implementar elementos de gamificación (puntos, leaderboards, badges)
- **Agents with this skill**: `gamification-specialist` (primary)
- **Invoke**: `/gamification` en Cursor chat

### component-patterns
- **Location**: `.cursor/skills/component-patterns/SKILL.md`
- **Description**: Crear componentes React reutilizables siguiendo patrones del proyecto
- **Agents with this skill**: `view-builder` (primary), `ui-designer` (designs)
- **Invoke**: `/component-patterns` en Cursor chat

### security-review
- **Location**: `.cursor/skills/security-review/SKILL.md`
- **Description**: Revisar código, procesos y arquitectura para vulnerabilidades de seguridad
- **Agents with this skill**: `cybersecurity-engineer` (primary)
- **Invoke**: `/security-review` en Cursor chat

### git-workflow
- **Location**: `.cursor/skills/git-workflow/SKILL.md`
- **Description**: Gestionar Git workflow, crear commits, branches, PRs siguiendo convenciones
- **Agents with this skill**: `git-manager` (primary)
- **Invoke**: `/git-workflow` en Cursor chat

### project-coordination
- **Location**: `.cursor/skills/project-coordination/SKILL.md`
- **Description**: Coordinar desarrollo, delegar tareas, validar progreso
- **Agents with this skill**: `project-manager` (primary)
- **Invoke**: `/project-coordination` en Cursor chat

### code-review
- **Location**: `.cursor/skills/code-review/SKILL.md`
- **Description**: Revisar código para calidad, mejores prácticas, consistencia y optimización
- **Agents with this skill**: `code-reviewer` (primary)
- **Invoke**: `/code-review` en Cursor chat

### best-practices
- **Location**: `.cursor/skills/best-practices/SKILL.md`
- **Description**: Verificar que el código sigue mejores prácticas de desarrollo
- **Agents with this skill**: `code-reviewer` (primary)
- **Invoke**: `/best-practices` en Cursor chat

### consistency-check
- **Location**: `.cursor/skills/consistency-check/SKILL.md`
- **Description**: Verificar consistencia con otras fases del proyecto
- **Agents with this skill**: `code-reviewer` (primary)
- **Invoke**: `/consistency-check` en Cursor chat

### code-optimization
- **Location**: `.cursor/skills/code-optimization/SKILL.md`
- **Description**: Identificar oportunidades de optimización en código y queries
- **Agents with this skill**: `code-reviewer` (primary)
- **Invoke**: `/code-optimization` en Cursor chat

### business-strategy
- **Location**: `.cursor/skills/business-strategy/SKILL.md`
- **Description**: Plan de negocio, monetización, pricing, token economics
- **Agents with this skill**: `business-strategy-specialist` (primary)
- **Invoke**: `/business-strategy` en Cursor chat

---

## 🔍 Búsqueda Rápida por Tarea

### "Necesito generar un challenge"
→ Skill: `challenge-generation` (`.cursor/skills/challenge-generation/SKILL.md`)
→ Invocar: `/challenge-generation` en Cursor chat
→ También necesita: `vulnerability-research` para contexto

### "Necesito investigar vulnerabilidades"
→ Skill: `vulnerability-research` (`.cursor/skills/vulnerability-research/SKILL.md`)
→ Invocar: `/vulnerability-research` en Cursor chat

### "Necesito crear/modificar schema de BD"
→ Skill: `database-schema` (`.cursor/skills/database-schema/SKILL.md`)
→ Invocar: `/database-schema` en Cursor chat

### "Necesito diseñar un endpoint API"
→ Skill: `api-design` (`.cursor/skills/api-design/SKILL.md`)
→ Invocar: `/api-design` en Cursor chat

### "Necesito crear flujo conversacional"
→ Skill: `conversational-ui` (`.cursor/skills/conversational-ui/SKILL.md`)
→ Invocar: `/conversational-ui` en Cursor chat

### "Necesito revisar seguridad"
→ Skill: `security-review` (`.cursor/skills/security-review/SKILL.md`)
→ Invocar: `/security-review` en Cursor chat

### "Necesito coordinar desarrollo"
→ Skill: `project-coordination` (`.cursor/skills/project-coordination/SKILL.md`)
→ Invocar: `/project-coordination` en Cursor chat

### "Necesito revisar código después de una fase"
→ Skill: `code-review` (`.cursor/skills/code-review/SKILL.md`)
→ Invocar: `/code-review` en Cursor chat
→ También usar: `@code-reviewer` para revisión completa

---

## 📝 Notas

- **Formato Oficial**: Todas las skills están en formato oficial de Cursor (`.cursor/skills/{name}/SKILL.md`)
- **Detección Automática**: Cursor detecta skills automáticamente al iniciar
- **Invocación**: Usa `/skill-name` en Cursor chat para invocar skills explícitamente
- **Múltiples Agentes**: Skills pueden tener múltiples agentes (ej: `database-schema` tiene `database-specialist` como primary y `backend-architect` como reviewer)
- **Dependencias**: Algunas skills tienen dependencias (ej: `challenge-generation` necesita `vulnerability-research`)
- **Referencia**: Este registry es una referencia rápida. Para detalles completos, consulta los archivos SKILL.md individuales

## 🔗 Referencias

- [Cursor Skills Documentation](https://cursor.com/docs/context/skills)
- [Agent Skills Standard](https://agentskills.io)
