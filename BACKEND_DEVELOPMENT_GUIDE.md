# Guía Completa de Desarrollo del Backend - Cyb3rChallenge

## 🎯 Objetivo

Esta guía te ayudará a **orquestar el desarrollo completo del backend** usando los agentes de Cursor, paso a paso, desde el inicio hasta tener un sistema funcional de generación de challenges.

---

## 📋 Tabla de Contenidos

1. [Preparación Inicial](#preparación-inicial)
2. [Fase 1: Arquitectura y Base de Datos](#fase-1-arquitectura-y-base-de-datos)
3. [Fase 2: Research Agent](#fase-2-research-agent)
4. [Fase 3: Agentes de Procesamiento](#fase-3-agentes-de-procesamiento)
5. [Fase 4: AI/LLM Specialist](#fase-4-aillm-specialist)
6. [Fase 5: Chat Orchestrator](#fase-5-chat-orchestrator)
7. [Fase 6: API Routes](#fase-6-api-routes)
8. [Fase 7: Testing y Validación](#fase-7-testing-y-validación)
9. [Fase 8: Integración Frontend-Backend](#fase-8-integración-frontend-backend)
10. [Fase 9: Validación Manual y Testing End-to-End](#fase-9-validación-manual-y-testing-end-to-end)
11. [Fase 10: Mejoras de UX y Optimización](#fase-10-mejoras-de-ux-y-optimización)
12. [Fases Pendientes para MVP - Ordenadas por Prioridad](#-fases-pendientes-para-mvp---ordenadas-por-prioridad)
13. [PRIORIDAD 1: Seguridad Crítica](#-prioridad-1-seguridad-crítica-día-1---crítico-para-mvp)
14. [PRIORIDAD 2: Autenticación de Usuarios](#-prioridad-2-autenticación-de-usuarios-día-2---mañana---crítico-para-mvp)
15. [PRIORIDAD 3: Integración Frontend-Backend](#-prioridad-3-integración-frontend-backend-día-2---tarde---alta)
16. [PRIORIDAD 4: Gestión de Challenges](#-prioridad-4-gestión-de-challenges-día-2---tarde---alta)
17. [PRIORIDAD 5: Optimizaciones Esenciales](#-prioridad-5-optimizaciones-esenciales-día-3---mañana---alta)
18. [PRIORIDAD 6: Legal, SEO y Testing](#-prioridad-6-legal-seo-y-testing-día-3---tarde---media)
19. [POST-MVP: Fases Opcionales](#️-post-mvp-fases-opcionales-después-del-lanzamiento)
20. [Plan de Ejecución Paso a Paso para MVP](#-plan-de-ejecución-paso-a-paso-para-mvp)
21. [Análisis Completo: Vistas y Integración Frontend-Backend](#-análisis-completo-vistas-y-integración-frontend-backend)

---

## 🚀 Preparación Inicial

### **Paso 0.1: Verificar Estado del Proyecto**

**Comando para ti**:
```bash
# Verificar que estás en el branch correcto
git branch --show-current
# Debe mostrar: feature/backend/phase-1-architecture

# Verificar estructura de carpetas
ls -la lib/research/
```

**Si algo falta, pídele al agente**:
```
@backend-architect Verifica que tenemos la estructura base del proyecto lista para desarrollo del backend. 
Revisa que existan las carpetas lib/research, lib/services, y que el schema de Prisma esté configurado.
```

---

## 📦 Fase 1: Arquitectura y Base de Datos

### **Paso 1.1: Revisar y Ajustar Schema de Prisma**

**Pídele al agente**:
```
@database-specialist Revisa el schema de Prisma en prisma/schema.prisma. 
Asegúrate de que incluya todos los modelos necesarios para:
- Challenges (con campos para research sources, status, etc.)
- Questions (con tipos multiple-choice y open-ended)
- Options (para preguntas de opción múltiple)
- GameSessions, Players, Responses
- ResearchCache (para cachear resultados de investigación)

Si falta algo, agrégalo. Luego genera el cliente de Prisma.
```

**Lo que el agente hará**:
- ✅ Revisar schema actual
- ✅ Agregar campos faltantes (researchSources, metadata, etc.)
- ✅ Ejecutar `npx prisma generate`

---

### **Paso 1.2: Configurar Variables de Entorno**

**Pídele al agente**:
```
@backend-architect Crea un archivo .env.example con todas las variables de entorno necesarias:
- DATABASE_URL (Supabase PostgreSQL)
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- OPENAI_API_KEY (opcional, para LLM)
- ANTHROPIC_API_KEY (opcional, para LLM)
- NVD_API_KEY (opcional, para aumentar rate limit)

También crea documentación en BACKEND_ENV_SETUP.md explicando cómo obtener cada una.
```

---

### **Paso 1.3: Crear Tipos TypeScript**

**Pídele al agente**:
```
@backend-architect Crea los tipos TypeScript necesarios en types/:
- types/research.ts (ResearchQuery, ResearchResult, CVE, etc.)
- types/challenge.ts (Challenge, Question, Option, etc.)
- types/game.ts (GameSession, Player, Response, etc.)
- types/api.ts (API request/response types)

Asegúrate de que sean consistentes con el schema de Prisma.
```

---

### **Paso 1.4: Crear Schemas de Validación Zod**

**Pídele al agente**:
```
@backend-architect Crea schemas de validación Zod en lib/validations/:
- lib/validations/research.ts (validar ResearchQuery, ResearchResult)
- lib/validations/challenge.ts (validar Challenge, Question)
- lib/validations/game.ts (validar GameSession, Player, Response)

Estos schemas deben validar todos los campos requeridos y tipos.
```

---

## 🔍 Fase 2: Research Agent

### **Paso 2.1: Implementar Clientes de APIs Oficiales**

**Pídele al agente**:
```
@research-agent Implementa los clientes de APIs oficiales en lib/research/:
1. lib/research/nvd-api.ts - Cliente para NVD API (CVE database)
2. lib/research/cisa-kev.ts - Cliente para CISA KEV (vulnerabilidades explotadas)
3. lib/research/github-advisories.ts - Cliente para GitHub Security Advisories
4. lib/research/mitre-attack.ts - Cliente para MITRE ATT&CK API

Cada cliente debe:
- Tener función de query principal
- Manejar errores y timeouts
- Retornar datos estructurados según types/research.ts
- Incluir soporte para API keys cuando aplique
```

**Lo que el agente hará**:
- ✅ Crear funciones para cada API
- ✅ Implementar manejo de errores
- ✅ Agregar timeouts (5-10s)
- ✅ Retornar tipos estructurados

---

### **Paso 2.2: Implementar Parser de RSS Feeds**

**Pídele al agente**:
```
@research-agent Implementa el parser de RSS feeds en lib/research/rss-feeds.ts.

Debe:
- Parsear RSS/Atom feeds
- Soportar las fuentes oficiales (CISA, Microsoft, Google)
- Soportar fuentes verificadas (Krebs, Schneier, SANS)
- Soportar fuentes reconocidas (The Hacker News, SecurityWeek, etc.)
- Filtrar por keywords
- Calcular relevancia
- Manejar errores (si un feed falla, continuar con otros)

Usa la clasificación de RESEARCH_SOURCES_CLASSIFICATION.md.
```

---

### **Paso 2.3: Implementar Fuentes de Comunidad (Opcional)**

**Pídele al agente**:
```
@research-agent Implementa clientes para fuentes de comunidad en lib/research/sources/:
1. lib/research/sources/reddit.ts - Reddit API (r/cybersecurity, r/netsec)
2. lib/research/sources/hacker-news.ts - Hacker News API (Algolia)

Estas fuentes son opcionales y solo se usan si las fuentes principales no tienen suficientes resultados.
Deben tener validación estricta (score de credibilidad > 80).
```

---

### **Paso 2.4: Implementar Research Agent Principal**

**Pídele al agente**:
```
@research-agent Implementa el Research Agent principal en lib/research/research-agent.ts.

Debe:
- Coordinar todas las fuentes (APIs + RSS)
- Ejecutar todo en paralelo para máxima velocidad
- Agregar resultados de todas las fuentes
- Calcular relevancia y ordenar
- Limitar resultados (top 10 CVEs, top 5 incidentes)
- Generar summary de resultados

Usa la estrategia de RESEARCH_SOURCES_CLASSIFICATION.md (Fase 1 y 2 siempre, Fase 3 opcional).
```

---

### **Paso 2.5: Implementar Sistema de Cache**

**Pídele al agente**:
```
@database-specialist Implementa sistema de cache para research results en lib/research/cache.ts.

Debe:
- Guardar resultados en Supabase (tabla research_cache)
- TTL de 24 horas
- Cache key basado en topic + keywords + timeRange
- Verificar cache antes de hacer research
- Invalidar cache si es necesario

Si Supabase no está configurado, usa cache en memoria para MVP.
```

---

## 🧠 Fase 3: Agentes de Procesamiento

### **Paso 3.1: Implementar Vulnerability Extractor**

**Pídele al agente**:
```
@research-agent Implementa el Vulnerability Extractor Agent en lib/research/agents/vulnerability-extractor.ts.

Debe:
- Extraer CVEs de texto (regex: CVE-\d{4}-\d{4,7})
- Verificar CVEs en NVD API
- Extraer sistemas afectados (keywords: AWS, Okta, etc.)
- Extraer vectores de ataque
- Extraer severidad y CVSS score
- Verificar si está explotado (CISA KEV)

Retorna VulnerabilityInfo estructurado según INFORMATION_PROCESSING_AGENTS.md.
```

---

### **Paso 3.2: Implementar Attack Structure Analyzer**

**Pídele al agente**:
```
@research-agent Implementa el Attack Structure Analyzer Agent en lib/research/agents/attack-structure-analyzer.ts.

Debe:
- Analizar texto para identificar técnicas de ataque
- Mapear a MITRE ATT&CK (usar MITRE API)
- Construir cadena de ataque (orden cronológico)
- Extraer evidencia de cada paso
- Identificar tácticas involucradas

Retorna AttackStructure según INFORMATION_PROCESSING_AGENTS.md.
```

---

### **Paso 3.3: Implementar Resolution Extractor**

**Pídele al agente**:
```
@research-agent Implementa el Resolution Extractor Agent en lib/research/agents/resolution-extractor.ts.

Debe:
- Buscar keywords: "patch", "fix", "mitigation", "workaround"
- Extraer información de parches (versiones, fechas, links)
- Extraer mitigaciones (configuraciones, cambios de red)
- Extraer workarounds temporales
- Extraer mejores prácticas
- Construir timeline de resolución

Retorna ResolutionInfo según INFORMATION_PROCESSING_AGENTS.md.
```

---

### **Paso 3.4: Implementar Context Enricher**

**Pídele al agente**:
```
@research-agent Implementa el Context Enricher Agent en lib/research/agents/context-enricher.ts.

Debe:
- Extraer causa raíz técnica
- Extraer mecanismo del ataque
- Buscar incidentes similares en otras fuentes
- Calcular impacto (negocio, técnico, usuarios)
- Construir timeline de eventos (discovery, disclosure, patching)

Retorna EnrichedContext según INFORMATION_PROCESSING_AGENTS.md.
```

---

### **Paso 3.5: Implementar Information Validator**

**Pídele al agente**:
```
@research-agent Implementa el Information Validator Agent en lib/research/agents/information-validator.ts.

Debe:
- Verificar CVEs en NVD API
- Cross-referenciar con otras fuentes
- Validar precisión técnica (comparar con fuentes oficiales)
- Calcular score de credibilidad (0-100)
- Verificar completitud (todos los campos necesarios)

Retorna ValidatedInformation según INFORMATION_PROCESSING_AGENTS.md.
```

---

### **Paso 3.6: Integrar Todos los Agentes de Procesamiento**

**Pídele al agente**:
```
@research-agent Actualiza lib/research/research-agent.ts para integrar todos los agentes de procesamiento.

El flujo debe ser:
1. Recopilar información cruda (APIs + RSS)
2. Vulnerability Extractor → Extrae CVEs, severidad, vectores
3. Attack Structure Analyzer → Analiza cómo pasó el ataque
4. Resolution Extractor → Extrae cómo se resolvió
5. Context Enricher → Enriquece con contexto
6. Information Validator → Valida y verifica

Retorna ValidatedInformation completo y estructurado.
```

---

## 🤖 Fase 4: AI/LLM Specialist

### **Paso 4.1: Implementar Cliente OpenAI**

**Pídele al agente**:
```
@ai-llm-specialist Implementa cliente OpenAI en lib/llm/openai-client.ts.

Debe:
- Configurar cliente OpenAI con API key
- Implementar función generateChallenge(prompt, researchData)
- Usar modelo gpt-4-turbo-preview o gpt-4o
- Forzar JSON output (response_format: { type: "json_object" })
- Manejar errores y retries (exponential backoff)
- Implementar timeout (30s)
```

---

### **Paso 4.2: Implementar Cliente Anthropic**

**Pídele al agente**:
```
@ai-llm-specialist Implementa cliente Anthropic en lib/llm/anthropic-client.ts.

Debe:
- Configurar cliente Anthropic con API key
- Implementar función generateChallenge(prompt, researchData)
- Usar modelo claude-3-5-sonnet-20241022
- Manejar errores y retries
- Implementar timeout (30s)
```

---

### **Paso 4.3: Implementar Prompt Builder**

**Pídele al agente**:
```
@ai-llm-specialist Implementa el Prompt Builder en lib/llm/prompt-builder.ts.

Debe construir prompts enriquecidos con:
- System prompt (rol del AI como experto en ciberseguridad)
- Research context (CVEs, incidentes, técnicas MITRE)
- User requirements (tema, enfoque, audiencia, formato)
- Instructions (estructura del challenge, formato JSON)
- Examples (few-shot examples de challenges bien formados)

Usa la estrategia de CHALLENGE_GENERATION_STRATEGY.md.
```

---

### **Paso 4.4: Implementar Response Parser**

**Pídele al agente**:
```
@ai-llm-specialist Implementa el Response Parser en lib/llm/response-parser.ts.

Debe:
- Parsear JSON del LLM
- Validar con Zod schema (lib/validations/challenge.ts)
- Manejar errores de parsing (retry con prompt ajustado)
- Extraer challenge estructurado
- Validar que tenga todos los campos requeridos

Si el parsing falla, debe retry con prompt mejorado (máximo 3 intentos).
```

---

### **Paso 4.5: Implementar AI/LLM Specialist Principal**

**Pídele al agente**:
```
@ai-llm-specialist Implementa el AI/LLM Specialist principal en lib/services/ai-llm-specialist.ts.

Debe:
- Recibir userParams y researchData (ValidatedInformation)
- Construir prompt enriquecido (usar prompt-builder)
- Llamar a OpenAI o Anthropic (configurable)
- Parsear respuesta (usar response-parser)
- Validar challenge generado
- Retornar challenge estructurado o error

Implementa fallback: si OpenAI falla, intentar con Anthropic.
```

---

## 💬 Fase 5: Chat Orchestrator

### **Paso 5.1: Implementar State Management**
**Pídele al agente**:
```
@chat-orchestrator Implementa el sistema de gestión de estado en lib/services/chat-orchestrator.ts.

Debe:
- Gestionar ConversationState (stage, collected params, history)
- Guardar estado en Supabase (tabla conversation_sessions)
- Recuperar estado si el usuario vuelve
- Manejar timeouts (invalidar estado después de 1 hora)

Define tipos en types/conversation.ts.
```

---

### **Paso 5.2: Implementar Flujo Conversacional**

**Pídele al agente**:
```
@chat-orchestrator Implementa el flujo conversacional en lib/services/chat-orchestrator.ts.

Fases del flujo:
1. Greeting → Preguntar tema
2. Focus → Preguntar enfoque (técnico/vulnerabilidades/best-practices)
3. Audience → Preguntar nivel (junior/mid/senior)
4. Format → Preguntar cantidad de preguntas, CLI, War Room
5. Confirm → Resumir y confirmar
6. Generating → Mostrar progreso

Cada fase debe:
- Parsear respuesta del usuario (natural language)
- Validar input
- Avanzar a siguiente fase
- Guardar en estado
```

---

### **Paso 5.3: Implementar Coordinación con Otros Agentes**

**Pídele al agente**:
```
@chat-orchestrator Implementa la coordinación con otros agentes en lib/services/chat-orchestrator.ts.

Cuando el usuario confirma:
1. Llamar a Research Agent (performResearch)
2. Mostrar progreso: "Investigando vulnerabilidades..." (20%)
3. Llamar a AI/LLM Specialist (generateChallenge)
4. Mostrar progreso: "Generando challenge..." (60%)
5. Parsear y validar challenge
6. Mostrar progreso: "Finalizando..." (90%)
7. Retornar challenge preview

Implementa actualizaciones de progreso en tiempo real (usar callbacks).
```

---

## 🌐 Fase 6: API Routes

### **Paso 6.1: Crear API Route de Generación**

**Pídele al agente**:
```
@backend-architect Crea la API route en app/api/challenges/generate/route.ts.

Debe:
- Recibir POST request con parámetros del chat
- Crear GenerationSession en DB
- Iniciar proceso asíncrono de generación
- Retornar sessionId inmediatamente
- Implementar manejo de errores

Estructura de request:
{
  topic: string
  focus: string
  audience: string
  questionCount: number
  includeCommands: boolean
  warRoomMode: boolean
}

Estructura de response:
{
  success: boolean
  sessionId: string
  message: string
}
```

---

### **Paso 6.2: Crear API Route de Estado**

**Pídele al agente**:
```
@backend-architect Crea la API route en app/api/challenges/generate/[sessionId]/route.ts.

Debe:
- Recibir GET request con sessionId
- Consultar estado de generación en DB
- Retornar estado actual (pending, researching, generating, completed, error)
- Si está completed, retornar challenge preview
- Si hay error, retornar mensaje de error

Estructura de response:
{
  status: "pending" | "researching" | "generating" | "completed" | "error"
  progress: number (0-100)
  challenge?: ChallengePreview
  error?: string
}
```

---

### **Paso 6.3: Crear API Route de Regeneración**

**Pídele al agente**:
```
@backend-architect Crea la API route en app/api/challenges/generate/[sessionId]/regenerate/route.ts.

Debe:
- Recibir POST request con sessionId y modificaciones opcionales
- Regenerar challenge con nuevas especificaciones
- Actualizar GenerationSession
- Retornar nuevo challenge preview

Estructura de request:
{
  modifications?: {
    focus?: string
    questionCount?: number
    // etc.
  }
}
```

---

### **Paso 6.4: Crear API Route de Guardado**

**Pídele al agente**:
```
@backend-architect Crea la API route en app/api/challenges/route.ts.

Debe:
- POST /api/challenges → Guardar challenge aprobado
- GET /api/challenges → Listar challenges del usuario
- GET /api/challenges/[id] → Obtener challenge específico
- PUT /api/challenges/[id] → Actualizar challenge
- DELETE /api/challenges/[id] → Eliminar challenge

Implementa autenticación básica (usar Supabase Auth si está disponible).
```

---

## 🧪 Fase 7: Testing y Validación

### **Paso 7.1: Crear Tests Unitarios**

**Pídele al agente**:
```
@backend-architect Crea tests unitarios en __tests__/ o tests/:
- tests/research/nvd-api.test.ts
- tests/research/rss-feeds.test.ts
- tests/llm/prompt-builder.test.ts
- tests/services/chat-orchestrator.test.ts

Usa Vitest o Jest. Cada test debe:
- Probar función específica
- Mockear APIs externas
- Validar outputs esperados
```

---

### **Paso 7.2: Crear Tests de Integración**

**Pídele al agente**:
```
@backend-architect Crea tests de integración:
- tests/integration/research-agent.test.ts (test completo de research)
- tests/integration/challenge-generation.test.ts (test completo de generación)

Estos tests deben:
- Probar flujo completo end-to-end
- Usar mocks para APIs externas (NVD, OpenAI, etc.)
- Validar que el challenge generado sea válido
```

---

### **Paso 7.3: Validar Flujo Completo**

**Pídele al agente**:
```
@backend-architect Crea un script de validación en scripts/validate-backend.ts.

Debe:
- Verificar que todas las APIs estén configuradas
- Probar conexión a Supabase
- Probar Research Agent (con mocks)
- Probar AI/LLM Specialist (con mocks)
- Validar que el flujo completo funcione

Ejecuta: pnpm run validate-backend
```

---

## 🔗 Fase 8: Integración Frontend-Backend

**Objetivo**: Conectar el frontend con los endpoints del backend para que la aplicación sea completamente funcional.

### **Paso 8.1: Conectar ChallengeChat con API de Generación**

**Pídele al agente**:
```
@view-builder Modifica components/challenge/challenge-chat.tsx para conectarlo con el backend.

Debe:
- Reemplazar el setTimeout mock con llamada real a POST /api/challenges/generate
- Enviar los parámetros del usuario (topic, focus, audience, etc.) al endpoint
- Manejar la respuesta inicial que incluye sessionId
- Mostrar mensaje de confirmación al usuario
- Manejar errores de red y mostrar mensajes apropiados

Usa fetch API o una librería HTTP como axios. Asegúrate de incluir el header x-user-id.
```

**Lo que el agente hará**:
- ✅ Reemplazar código mock con llamadas reales
- ✅ Implementar manejo de errores
- ✅ Agregar estados de carga (loading, error, success)
- ✅ Validar datos antes de enviar

---

### **Paso 8.2: Implementar Polling de Estado**

**Pídele al agente**:
```
@view-builder Implementa polling de estado en components/challenge/challenge-chat.tsx.

Debe:
- Hacer polling a GET /api/challenges/generate/[sessionId] cada 2-3 segundos
- Mostrar el progreso actual (progress, message) al usuario
- Actualizar los steps de generación en tiempo real usando onGenerationStart
- Detener el polling cuando status === 'completed' o 'error'
- Limpiar el intervalo cuando el componente se desmonte

Usa useEffect y setInterval. Asegúrate de limpiar recursos correctamente.
```

**Lo que el agente hará**:
- ✅ Implementar polling con useEffect y setInterval
- ✅ Actualizar UI con progreso en tiempo real
- ✅ Manejar estados de completado y error
- ✅ Limpiar intervalos al desmontar

---

### **Paso 8.3: Mostrar Challenge Generado**

**Pídele al agente**:
```
@view-builder Modifica components/challenge/challenge-chat.tsx para mostrar el challenge cuando esté completo.

Debe:
- Cuando status === 'completed', extraer el challenge de la respuesta
- Llamar a onChallengeGenerated con el challenge completo
- Transformar los datos del API al formato ChallengeData esperado
- Manejar el caso donde el challenge aún no está disponible (status === 'generating')

Asegúrate de que el formato de datos coincida con el tipo ChallengeData definido.
```

**Lo que el agente hará**:
- ✅ Extraer challenge de la respuesta del API
- ✅ Transformar datos al formato correcto
- ✅ Llamar callbacks apropiados
- ✅ Manejar casos edge

---

### **Paso 8.4: Implementar Manejo de Errores Robusto**

**Pídele al agente**:
```
@view-builder Mejora el manejo de errores en components/challenge/challenge-chat.tsx.

Debe:
- Mostrar mensajes de error amigables al usuario
- Manejar diferentes tipos de errores (red, servidor, validación)
- Permitir reintentar la generación en caso de error
- Mostrar estado de error en la UI (toast, banner, etc.)
- Log errores para debugging (console.error)

Usa try-catch en todas las llamadas async. Proporciona feedback visual claro.
```

**Lo que el agente hará**:
- ✅ Implementar try-catch completo
- ✅ Crear mensajes de error user-friendly
- ✅ Agregar opción de retry
- ✅ Mejorar feedback visual

---

## 🧪 Fase 9: Validación Manual y Testing End-to-End

**Objetivo**: Validar que toda la aplicación funciona correctamente de extremo a extremo.

### **Paso 9.1: Crear Scripts de Prueba Manual**

**Pídele al agente**:
```
@backend-architect Crea scripts de prueba manual en scripts/test-endpoints.sh.

Debe incluir:
- Test de generación básica de challenge
- Test de verificación de estado
- Test de guardado de challenge
- Test de listado de challenges
- Test de error handling

Usa curl o crea un script Node.js con fetch. Incluye instrucciones claras de uso.
```

**Lo que el agente hará**:
- ✅ Crear scripts de prueba automatizados
- ✅ Documentar cómo ejecutarlos
- ✅ Validar todos los endpoints principales

---

### **Paso 9.2: Validar Flujo Completo End-to-End**

**Pídele al agente**:
```
@backend-architect Crea una guía de validación end-to-end en VALIDATION_E2E_GUIDE.md.

Debe documentar:
- Pasos para probar generación completa desde frontend
- Cómo verificar que los datos se guardan en BD
- Cómo validar que el research agent funciona
- Cómo verificar que la generación con IA funciona
- Checklist de validación completa

Incluye comandos específicos y resultados esperados.
```

**Lo que el agente hará**:
- ✅ Crear guía de validación completa
- ✅ Documentar todos los pasos
- ✅ Incluir comandos y resultados esperados

---

### **Paso 9.3: Probar Persistencia en Base de Datos**

**Pídele al agente**:
```
@database-specialist Crea un script para validar persistencia en scripts/validate-db.ts.

Debe:
- Verificar que los challenges se guardan correctamente
- Validar que las relaciones (questions, options) se crean bien
- Verificar que los research sources se guardan
- Probar queries de lectura (listar, obtener por ID)
- Validar índices y performance básica

Usa Prisma Client. Incluye logging claro de resultados.
```

**Lo que el agente hará**:
- ✅ Crear script de validación de BD
- ✅ Probar CRUD completo
- ✅ Validar relaciones y constraints
- ✅ Verificar performance básica

---

## 🎨 Fase 10: Mejoras de UX y Optimización

**Objetivo**: Mejorar la experiencia de usuario y optimizar el rendimiento.

### **Paso 10.1: Mejorar Feedback Visual de Progreso**

**Pídele al agente**:
```
@ui-designer Mejora components/challenge/generation-steps.tsx para mostrar progreso más detallado.

Debe:
- Mostrar porcentaje de progreso (0-100%)
- Mostrar tiempo estimado restante
- Animar transiciones entre steps
- Mostrar iconos/indicadores visuales para cada etapa
- Agregar skeleton loaders mientras carga

Usa animaciones suaves. Mantén el diseño minimalista pero informativo.
```

**Lo que el agente hará**:
- ✅ Mejorar componente de progreso
- ✅ Agregar animaciones
- ✅ Mejorar feedback visual
- ✅ Agregar estimaciones de tiempo

---

### **Paso 10.2: Implementar Manejo de Errores Graceful**

**Pídele al agente**:
```
@view-builder Mejora el manejo de errores en toda la aplicación de creación de challenges.

Debe:
- Mostrar toasts/banners informativos para errores
- Permitir recuperación automática cuando sea posible
- Mostrar sugerencias de solución para errores comunes
- Mantener el estado de la conversación después de errores
- Agregar opción de "Reportar problema" para errores inesperados

Usa sonner o similar para toasts. Mantén mensajes claros y accionables.
```

**Lo que el agente hará**:
- ✅ Implementar sistema de notificaciones
- ✅ Agregar recuperación automática
- ✅ Mejorar mensajes de error
- ✅ Agregar opciones de ayuda

---

### **Paso 10.3: Optimizar Performance y Carga**

**Pídele al agente**:
```
@frontend-architect Optimiza el rendimiento de la página de creación de challenges.

Debe:
- Implementar lazy loading para componentes pesados
- Optimizar re-renders innecesarios (usar React.memo, useMemo)
- Agregar debouncing para inputs
- Optimizar polling (reducir frecuencia cuando no hay cambios)
- Agregar loading states granulares

Revisa el bundle size. Usa React DevTools Profiler para identificar problemas.
```

**Lo que el agente hará**:
- ✅ Optimizar re-renders
- ✅ Implementar lazy loading
- ✅ Mejorar polling
- ✅ Reducir bundle size

---

### **Paso 10.4: Agregar Validación en Frontend**

**Pídele al agente**:
```
@view-builder Agrega validación en el frontend antes de enviar requests.

Debe:
- Validar que el topic no esté vacío
- Validar que questionCount esté en rango válido (1-20)
- Mostrar errores de validación inline
- Prevenir envío de formularios inválidos
- Validar formato de datos antes de mostrar preview

Usa Zod para validación. Muestra errores claros y accionables.
```

**Lo que el agente hará**:
- ✅ Agregar validación con Zod
- ✅ Mostrar errores inline
- ✅ Prevenir envíos inválidos
- ✅ Mejorar UX de validación

---

## 📝 Ejemplos de Uso de Agentes

### **Ejemplo 1: Pedir Implementación Específica**

```
@research-agent Implementa el cliente de NVD API en lib/research/nvd-api.ts.
Debe tener función queryNVD(query: ResearchQuery) que retorne CVE[].
Incluye manejo de errores, timeout de 10s, y soporte para NVD_API_KEY opcional.
```

### **Ejemplo 2: Pedir Revisión y Mejora**

```
@backend-architect Revisa lib/research/research-agent.ts y optimiza el código.
Asegúrate de que:
- Todas las fuentes se ejecuten en paralelo
- Los errores se manejen correctamente
- El código sea type-safe
- Siga las mejores prácticas de TypeScript
```

### **Ejemplo 3: Pedir Coordinación de Múltiples Agentes**

```
@backend-architect Coordina la implementación del flujo completo de generación:
1. @research-agent debe implementar performResearch
2. @ai-llm-specialist debe implementar generateChallenge
3. @chat-orchestrator debe coordinar ambos
4. @database-specialist debe guardar el challenge

Asegúrate de que todos los agentes trabajen juntos correctamente.
```

### **Ejemplo 4: Pedir Debugging**

```
@backend-architect Hay un error en lib/research/nvd-api.ts línea 45.
El error es: "Cannot read property 'vulnerabilities' of undefined".
Revisa el código, identifica el problema y corrígelo.
```

---

## 🎯 Orden Recomendado de Desarrollo

### **Sprint 1: Fundación (Semana 1)**
1. ✅ Fase 1: Arquitectura y Base de Datos (Pasos 1.1 - 1.4)
2. ✅ Fase 2: Research Agent - APIs Oficiales (Pasos 2.1 - 2.2)

### **Sprint 2: Research Completo (Semana 1-2)**
3. ✅ Fase 2: Research Agent - RSS y Comunidad (Pasos 2.3 - 2.5)
4. ✅ Fase 3: Agentes de Procesamiento (Pasos 3.1 - 3.6)

### **Sprint 3: Generación con IA (Semana 2-3)**
5. ✅ Fase 4: AI/LLM Specialist (Pasos 4.1 - 4.5)
6. ✅ Fase 5: Chat Orchestrator (Pasos 5.1 - 5.3)

### **Sprint 4: APIs y Testing (Semana 3-4)**
7. ✅ Fase 6: API Routes (Pasos 6.1 - 6.4)
8. ✅ Fase 7: Testing y Validación (Pasos 7.1 - 7.3)

### **Sprint 5: Integración y Validación (Semana 4-5)**
9. ⏳ Fase 8: Integración Frontend-Backend (Pasos 8.1 - 8.4)
10. ⏳ Fase 9: Validación Manual y Testing End-to-End (Pasos 9.1 - 9.3)

### **Sprint 6: Optimización y Producción (Semana 5-6)**
11. ⏳ Fase 10: Mejoras de UX y Optimización (Pasos 10.1 - 10.4)

---

## 🚨 Troubleshooting

### **Problema: Agente no entiende la petición**

**Solución**: Sé más específico
```
❌ "Implementa el research agent"
✅ "@research-agent Implementa el cliente de NVD API en lib/research/nvd-api.ts con función queryNVD(query: ResearchQuery) que retorne CVE[]"
```

### **Problema: Agente no usa el código existente**

**Solución**: Referencia archivos específicos
```
@research-agent Revisa lib/research/types.ts y asegúrate de que tu implementación use esos tipos.
También revisa RESEARCH_SOURCES_CLASSIFICATION.md para ver qué fuentes debemos usar.
```

### **Problema: Múltiples agentes trabajando en lo mismo**

**Solución**: Coordina con backend-architect
```
@backend-architect Coordina la implementación:
- @research-agent implementa los clientes de APIs
- @database-specialist implementa el cache
- Asegúrate de que trabajen juntos correctamente
```

---

## ✅ Checklist de Completitud

### **Fase 1: Arquitectura**
- [ ] Schema de Prisma completo y actualizado
- [ ] Variables de entorno configuradas
- [ ] Tipos TypeScript creados
- [ ] Schemas Zod de validación creados

### **Fase 2: Research Agent**
- [ ] Clientes de APIs oficiales implementados
- [ ] Parser de RSS feeds implementado
- [ ] Fuentes de comunidad implementadas (opcional)
- [ ] Research Agent principal implementado
- [ ] Sistema de cache implementado

### **Fase 3: Agentes de Procesamiento**
- [ ] Vulnerability Extractor implementado
- [ ] Attack Structure Analyzer implementado
- [ ] Resolution Extractor implementado
- [ ] Context Enricher implementado
- [ ] Information Validator implementado
- [ ] Todos los agentes integrados

### **Fase 4: AI/LLM Specialist**
- [ ] Cliente OpenAI implementado
- [ ] Cliente Anthropic implementado
- [ ] Prompt Builder implementado
- [ ] Response Parser implementado
- [ ] AI/LLM Specialist principal implementado

### **Fase 5: Chat Orchestrator**
- [ ] State Management implementado
- [ ] Flujo conversacional implementado
- [ ] Coordinación con otros agentes implementada

### **Fase 6: API Routes**
- [ ] POST /api/challenges/generate implementado
- [ ] GET /api/challenges/generate/[sessionId] implementado
- [ ] POST /api/challenges/generate/[sessionId]/regenerate implementado
- [ ] CRUD de challenges implementado

### **Fase 7: Testing**
- [ ] Tests unitarios creados
- [ ] Tests de integración creados
- [ ] Script de validación creado

### **Fase 8: Integración Frontend-Backend**
- [ ] ChallengeChat conectado con API de generación
- [ ] Polling de estado implementado
- [ ] Challenge generado se muestra correctamente
- [ ] Manejo de errores robusto implementado

### **Fase 9: Validación Manual y Testing End-to-End**
- [ ] Scripts de prueba manual creados
- [ ] Guía de validación end-to-end documentada
- [ ] Persistencia en BD validada
- [ ] Flujo completo probado y funcionando

### **Fase 10: Mejoras de UX y Optimización**
- [ ] Feedback visual de progreso mejorado
- [ ] Manejo de errores graceful implementado
- [ ] Performance optimizada
- [ ] Validación en frontend agregada

---

## 🚀 Fases Pendientes para MVP - Ordenadas por Prioridad

**🎯 ENFOQUE MVP**: Mínimo viable, esencial, seguro. Estas fases están ordenadas por prioridad crítica para el lanzamiento.

### **Fase 11: Seguridad Crítica (MVP - Prioridad 1)**

**Objetivo**: Proteger la aplicación contra abuso y vulnerabilidades

#### Paso 11.1: Implementar Rate Limiting

**Pídele al agente**:
```
@backend-architect Implementa rate limiting para proteger la aplicación.

1. Crea lib/middleware/rate-limit.ts con lógica de rate limiting simple (in-memory Map)
2. Configura límites: 5 challenges/hora por IP
3. Agrega rate limiting a /api/conversation y /api/challenges/generate
4. Implementa mensajes de error claros cuando se excede el límite

Usa solución simple para MVP (in-memory, no Redis necesario).
```

**Archivos a crear/modificar**:
- `lib/middleware/rate-limit.ts` (nuevo)
- `app/api/conversation/route.ts`
- `app/api/challenges/generate/[sessionId]/route.ts`

#### Paso 11.2: Validación y Sanitización de Input

**Pídele al agente**:
```
@cybersecurity-engineer Implementa validación y sanitización de input de usuario.

1. Crea lib/utils/input-sanitizer.ts
2. Valida longitud máxima de mensajes (1000 caracteres)
3. Sanitiza input para prevenir XSS e inyección en prompts LLM
4. Valida caracteres permitidos
5. Aplica sanitización antes de enviar a LLM
```

**Archivos a crear/modificar**:
- `lib/utils/input-sanitizer.ts` (nuevo)
- `lib/services/chat-orchestrator.ts`
- `app/api/conversation/route.ts`

#### Paso 11.3: Agregar Timeouts

**Pídele al agente**:
```
@backend-architect Agrega timeouts a todas las operaciones largas.

1. Timeout en performResearch() → 30 segundos
2. Timeout en generateChallenge() → 60 segundos
3. Timeout en API calls externas → 10 segundos
4. Usa Promise.race para implementar timeouts
```

**Archivos a modificar**:
- `lib/research/research-agent.ts`
- `lib/services/ai-llm-specialist.ts`
- `lib/research/nvd-api.ts`
- `lib/research/cisa-kev.ts`
- `lib/research/github-advisories.ts`

---

### **Fase 12: Optimizaciones Esenciales (MVP - Prioridad 2)**

**Objetivo**: Reducir tiempo de generación de 43.4s a ~30s

#### Paso 12.1: Eliminar Llamadas Duplicadas a APIs

**Pídele al agente**:
```
@backend-architect Optimiza los processing agents para eliminar llamadas duplicadas a APIs.

1. Modifica extractVulnerabilities para recibir datos ya obtenidos de NVD
2. Modifica analyzeAttackStructure para recibir datos ya obtenidos de MITRE
3. Modifica validateInformation para usar datos ya obtenidos
4. Actualiza research-agent.ts para pasar datos a processing agents en lugar de hacer nuevas llamadas

Impacto esperado: -5-15s por challenge
```

**Archivos a modificar**:
- `lib/research/agents/vulnerability-extractor.ts`
- `lib/research/agents/attack-structure-analyzer.ts`
- `lib/research/agents/information-validator.ts`
- `lib/research/research-agent.ts`

#### Paso 12.2: Optimizar Database Save

**Pídele al agente**:
```
@database-specialist Optimiza el guardado de challenges en la base de datos.

1. Implementa batch inserts para questions usando createManyAndReturn
2. Implementa batch inserts para options usando createMany
3. Usa transacciones explícitas con prisma.$transaction
4. Verifica que el tiempo de guardado sea < 2s

Impacto esperado: -6-7s por challenge
```

**Archivo a modificar**:
- `lib/services/chat-orchestrator.ts` (función `startChallengeGeneration`)

---

### **Fase 13: Autenticación de Usuarios** ⭐ NUEVO - CRÍTICO PARA MVP

**Objetivo**: Identificar usuarios y asociar challenges a usuarios

#### Paso 13.1: Configurar Supabase Auth

**Pídele al agente**:
```
@backend-architect Integra Supabase Auth para autenticación de usuarios.

1. Instala @supabase/supabase-js y @supabase/auth-helpers-nextjs
2. Configura Supabase client en lib/supabase/client.ts
3. Configura variables de entorno (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)
4. Crea middleware para proteger rutas
```

**Archivos a crear/modificar**:
- `lib/supabase/client.ts` (nuevo)
- `lib/supabase/middleware.ts` (nuevo)
- `.env.example` (actualizar)

#### Paso 13.2: Páginas de Autenticación

**Pídele al agente**:
```
@view-builder Crea páginas de autenticación.

1. Crea app/login/page.tsx - Página de login
2. Crea app/signup/page.tsx - Página de registro
3. Implementa formularios con react-hook-form y validación Zod
4. Integra con Supabase Auth
```

**Archivos a crear**:
- `app/login/page.tsx` (nuevo)
- `app/signup/page.tsx` (nuevo)
- `components/auth/login-form.tsx` (nuevo)
- `components/auth/signup-form.tsx` (nuevo)

#### Paso 13.3: Proteger Endpoints

**Pídele al agente**:
```
@backend-architect Protege endpoints con autenticación.

1. Crea lib/middleware/auth.ts para verificar sesión
2. Protege /api/conversation y /api/challenges con autenticación
3. Obtén userId de sesión de Supabase (no de headers)
4. Asocia challenges a userId al crear
```

**Archivos a crear/modificar**:
- `lib/middleware/auth.ts` (nuevo)
- `app/api/conversation/route.ts`
- `app/api/challenges/route.ts`
- `lib/services/chat-orchestrator.ts`

---

### **Fase 14: Gestión de Challenges** ⭐ NUEVO - ALTA PRIORIDAD

**Objetivo**: Permitir a usuarios ver, editar, eliminar y compartir sus challenges

#### Paso 14.1: Página "Mis Challenges"

**Pídele al agente**:
```
@view-builder Crea página para gestionar challenges del usuario.

1. Crea app/my-challenges/page.tsx
2. Lista challenges del usuario actual (filtrados por creatorId)
3. Muestra título, fecha de creación, estado
4. Agrega acciones: editar, eliminar, compartir, duplicar
```

**Archivos a crear**:
- `app/my-challenges/page.tsx` (nuevo)
- `components/challenge/challenge-list.tsx` (nuevo)
- `components/challenge/challenge-card.tsx` (nuevo)

#### Paso 14.2: Editar y Eliminar Challenges

**Pídele al agente**:
```
@view-builder Implementa edición y eliminación de challenges.

1. Modifica app/challenges/[id]/page.tsx para permitir edición
2. Agrega botón "Eliminar" con confirmación
3. Implementa API para actualizar challenge
4. Verifica que solo el creador puede editar/eliminar
```

**Archivos a modificar**:
- `app/challenges/[id]/page.tsx`
- `app/api/challenges/[id]/route.ts` (ya existe, verificar)

#### Paso 14.3: Compartir Challenges

**Pídele al agente**:
```
@gamification-specialist Implementa funcionalidad de compartir challenges.

1. Genera link único para cada challenge: /challenges/[id]/play
2. O genera PIN estilo Kahoot (opcional)
3. Agrega botón "Compartir" con copy to clipboard
4. Crea página de juego público (sin auth requerida)
```

**Archivos a crear/modificar**:
- `app/challenges/[id]/share/page.tsx` (nuevo)
- `components/challenge/share-button.tsx` (nuevo)
- `app/challenges/[id]/play/page.tsx` (verificar si existe)

---

### **Fase 15: Legal, SEO y Polish** ⭐ NUEVO

**Objetivo**: Preparar para lanzamiento público

#### Paso 15.1: Páginas Legales

**Pídele al agente**:
```
@view-builder Crea páginas legales requeridas.

1. Crea app/legal/terms/page.tsx - Términos y Condiciones
2. Crea app/legal/privacy/page.tsx - Política de Privacidad
3. Agrega links en footer
4. Incluye información básica sobre uso del servicio
```

**Archivos a crear**:
- `app/legal/terms/page.tsx` (nuevo)
- `app/legal/privacy/page.tsx` (nuevo)

#### Paso 15.2: SEO Básico

**Pídele al agente**:
```
@frontend-architect Implementa SEO básico.

1. Agrega metadata a todas las páginas (title, description)
2. Crea app/sitemap.ts para sitemap.xml
3. Crea app/robots.ts para robots.txt
4. Agrega Open Graph tags
```

**Archivos a crear/modificar**:
- `app/sitemap.ts` (nuevo)
- `app/robots.ts` (nuevo)
- `app/layout.tsx` (actualizar metadata)
- Todas las páginas (agregar metadata)

---
- `lib/research/research-agent.ts`
- `lib/services/ai-llm-specialist.ts`

---

### **Fase 13: Caching Agresivo**

**Objetivo**: Reducir latencia para challenges similares

#### Paso 13.1: Mejorar Cache de Research

**Pídele al agente**:
```
@backend-architect Mejora el sistema de cache para research results.

1. Extiende tiempo de cache a 24 horas (vulnerabilidades cambian lentamente)
2. Mejora la función de cache key para incluir todos los parámetros relevantes
3. Agrega métricas de cache hit rate
4. Implementa invalidación de cache cuando sea necesario
```

**Archivos a modificar**:
- `lib/research/cache.ts`

#### Paso 13.2: Implementar Cache de Challenges

**Pídele al agente**:
```
@backend-architect Implementa cache para challenges similares.

1. Crea lib/cache/challenge-cache.ts
2. Cache challenges con mismo tema + audiencia + enfoque
3. Tiempo de cache: 7 días
4. Verifica cache antes de generar nuevo challenge
5. Retorna challenge cacheado si existe

Impacto esperado: -5-15s para challenges similares
```

**Archivos a crear**:
- `lib/cache/challenge-cache.ts` (nuevo)

---

### **Fase 18: Optimización de LLM Prompt** ⏳ POST-MVP

**Objetivo**: Reducir tiempo de generación LLM

#### Paso 14.1: Reducir Tamaño del Prompt

**Pídele al agente**:
```
@ai-llm-specialist Optimiza el prompt del LLM para reducir latencia.

1. Limita research data a top 10-15 resultados más relevantes
2. Resume información antes de enviar al LLM
3. Optimiza estructura del prompt para ser más conciso
4. Verifica que calidad no se vea afectada

Impacto esperado: -5-10s por challenge
```

**Archivos a modificar**:
- `lib/llm/prompt-builder.ts`
- `lib/services/chat-orchestrator.ts`

---

### **Fase 19: Monitoreo y Preparación para Producción** ⏳ POST-MVP

**Objetivo**: Visibilidad y preparación para lanzamiento

#### Paso 15.1: Implementar Métricas y Monitoreo

**Pídele al agente**:
```
@backend-architect Implementa sistema de métricas y monitoreo.

1. Crea lib/metrics/performance-tracker.ts para trackear tiempos
2. Agrega métricas: tiempo total, tiempo por fase, tasa de éxito
3. Crea endpoint /api/health para health checks
4. Agrega logging estructurado mejorado (ya existe, verificar)
```

**Archivos a crear**:
- `lib/metrics/performance-tracker.ts` (nuevo)
- `app/api/health/route.ts` (nuevo)

#### Paso 15.2: Testing de Carga

**Pídele al agente**:
```
@backend-architect Crea scripts de testing de carga.

1. Crea scripts/load-test.ts para simular 50-100 usuarios simultáneos
2. Verifica que tiempos están dentro de objetivos (<25s)
3. Verifica que rate limiting funciona correctamente
4. Verifica que caching funciona correctamente
```

**Archivos a crear**:
- `scripts/load-test.ts` (nuevo)

#### Paso 15.3: Documentación de Deployment

**Pídele al agente**:
```
@backend-architect Crea documentación completa para deployment.

1. Crea DEPLOYMENT_GUIDE.md con instrucciones paso a paso
2. Crea PRODUCTION_CHECKLIST.md con checklist de pre-lanzamiento
3. Actualiza .env.example con todas las variables necesarias
4. Documenta límites y restricciones
```

**Archivos a crear**:
- `DEPLOYMENT_GUIDE.md` (nuevo)
- `PRODUCTION_CHECKLIST.md` (nuevo)

---

## 🎓 Consejos Finales

1. **Sé Específico**: Menciona archivos, funciones, y tipos específicos
2. **Usa Referencias**: Menciona documentos de estrategia cuando sea relevante
3. **Coordina Agentes**: Usa @backend-architect para coordinar múltiples agentes
4. **Valida Paso a Paso**: Después de cada fase, valida que todo funcione
5. **Revisa Código**: Pide al agente que revise y optimice el código periódicamente

---

---

## 🎯 Estado Actual del Proyecto

### ✅ Fases Completadas (1-7)
- **Fase 1**: Arquitectura y Base de Datos ✅
- **Fase 2**: Research Agent ✅
- **Fase 3**: Agentes de Procesamiento ✅
- **Fase 4**: AI/LLM Specialist ✅
- **Fase 5**: Chat Orchestrator ✅
- **Fase 6**: API Routes ✅
- **Fase 7**: Testing y Validación ✅

### ✅ Fases Completadas (8)
- **Fase 8**: Integración Frontend-Backend ✅

### ⏳ Fases Pendientes para MVP - Ordenadas por Prioridad

**🎯 ENFOQUE MVP**: Mínimo viable, esencial, seguro. Las fases están ordenadas por prioridad crítica para el lanzamiento.

#### 🔴 **PRIORIDAD 1: Seguridad Crítica** (Día 1) - CRÍTICO
- **Fase 11**: Seguridad Crítica (Rate Limiting + Validación + Timeouts)
  - ⏱️ Tiempo estimado: 3-5 horas
  - 🎯 Objetivo: Proteger aplicación antes de lanzar

#### 🔴 **PRIORIDAD 2: Autenticación** (Día 2 - Mañana) - CRÍTICO
- **Fase 13**: Autenticación de Usuarios (Supabase Auth + Login/Signup)
  - ⏱️ Tiempo estimado: 4-7 horas
  - 🎯 Objetivo: Identificar usuarios y asociar challenges

#### 🟡 **PRIORIDAD 3: Integración Frontend** (Día 2 - Tarde) - ALTA
- **Fase 16**: Integración de Vistas Existentes (Conectar ChallengesLibrary, ChallengeDetail)
  - ⏱️ Tiempo estimado: 2.5-4.5 horas
  - 🎯 Objetivo: Conectar vistas existentes con backend

#### 🟡 **PRIORIDAD 4: Gestión de Challenges** (Día 2 - Tarde) - ALTA
- **Fase 14**: Gestión de Challenges (Mis Challenges + Compartir)
  - ⏱️ Tiempo estimado: 3-5 horas
  - 🎯 Objetivo: Permitir gestión completa de challenges

#### 🟡 **PRIORIDAD 5: Optimizaciones** (Día 3 - Mañana) - ALTA
- **Fase 12**: Optimizaciones Esenciales (Eliminar duplicados + DB Save)
  - ⏱️ Tiempo estimado: 3-5 horas
  - 🎯 Objetivo: Reducir tiempo de generación a ~30s

#### 🟢 **PRIORIDAD 6: Legal y Testing** (Día 3 - Tarde) - MEDIA
- **Fase 15**: Legal, SEO y Testing (Términos + Privacidad + SEO + Testing)
  - ⏱️ Tiempo estimado: 3-6 horas
  - 🎯 Objetivo: Preparar para lanzamiento público

**⏱️ Tiempo Total Estimado para MVP**: 18-32 horas (2.5-4 días de trabajo)

**Nota**: Ver sección detallada más abajo para instrucciones paso a paso de cada fase. Ver `MVP_LAUNCH_CHECKLIST.md` y `MVP_VIEWS_AND_INTEGRATION_ANALYSIS.md` para checklist completo y análisis de vistas.

---

## 📋 Plan de Ejecución Paso a Paso para MVP

### **Día 1: Seguridad Crítica** (3-5 horas)

**Orden de ejecución**:
1. ✅ **Paso 11.1**: Implementar Rate Limiting (1-2h)
2. ✅ **Paso 11.2**: Validación y Sanitización (1-2h)
3. ✅ **Paso 11.3**: Agregar Timeouts (1h)

**Al finalizar**: La aplicación estará protegida contra abuso básico.

---

### **Día 2 - Mañana: Autenticación** (4-7 horas)

**Orden de ejecución**:
1. ✅ **Paso 13.1**: Configurar Supabase Auth (1-2h)
2. ✅ **Paso 13.2**: Páginas de Autenticación (2-3h)
3. ✅ **Paso 13.3**: Proteger Endpoints (1-2h)

**Al finalizar**: Los usuarios podrán autenticarse y sus challenges estarán asociados.

---

### **Día 2 - Tarde: Integración y Gestión** (5.5-9.5 horas)

**Orden de ejecución**:
1. ✅ **Paso 16.1**: Conectar ChallengesLibrary (30min)
2. ✅ **Paso 16.2**: Conectar ChallengeDetail (1-2h)
3. ✅ **Paso 16.3**: Verificar Game Components (1-2h)
4. ✅ **Paso 14.1**: Página "Mis Challenges" (2-3h)
5. ✅ **Paso 14.2**: Compartir Challenges (1-2h)

**Al finalizar**: Los usuarios podrán ver, gestionar y compartir sus challenges.

---

### **Día 3 - Mañana: Optimizaciones** (3-5 horas)

**Orden de ejecución**:
1. ✅ **Paso 12.1**: Eliminar Llamadas Duplicadas (2-3h)
2. ✅ **Paso 12.2**: Optimizar Database Save (1-2h)

**Al finalizar**: El tiempo de generación será ~30s (reducción de ~13s).

---

### **Día 3 - Tarde: Legal y Testing** (3-6 horas)

**Orden de ejecución**:
1. ✅ **Paso 15.1**: Páginas Legales (1-2h)
2. ✅ **Paso 15.2**: SEO Básico (1-2h)
3. ✅ **Paso 15.3**: Testing de Seguridad y Funcional (1-2h)

**Al finalizar**: La aplicación estará lista para lanzamiento público.

---

## 🎯 Resumen Ejecutivo: Próximos Pasos

### **Total de Trabajo Restante**: 18-32 horas (2.5-4 días)

| Prioridad | Fase | Tiempo | Estado |
|-----------|------|--------|--------|
| 🔴 **1** | Seguridad Crítica | 3-5h | ⏳ Pendiente |
| 🔴 **2** | Autenticación | 4-7h | ⏳ Pendiente |
| 🟡 **3** | Integración Frontend | 2.5-4.5h | ⏳ Pendiente |
| 🟡 **4** | Gestión Challenges | 3-5h | ⏳ Pendiente |
| 🟡 **5** | Optimizaciones | 3-5h | ⏳ Pendiente |
| 🟢 **6** | Legal y Testing | 3-6h | ⏳ Pendiente |

### **Recomendación de Ejecución**

**Opción A: Desarrollo Secuencial (Recomendado)**
- Día 1: Fase 11 (Seguridad)
- Día 2: Fase 13 (Auth) + Fase 16 (Integración)
- Día 3: Fase 14 (Gestión) + Fase 12 (Optimizaciones) + Fase 15 (Legal/Testing)

**Opción B: Desarrollo Paralelo (Si hay múltiples desarrolladores)**
- Desarrollador 1: Fase 11 (Seguridad)
- Desarrollador 2: Fase 13 (Auth)
- Desarrollador 3: Fase 16 (Integración Frontend)

---

## 📊 Análisis Completo: Vistas y Integración Frontend-Backend

**Última actualización**: Análisis completo de estado de vistas y funcionalidades para MVP

### ✅ Vistas Existentes (7)

| Vista | Ruta | Componente | Frontend | Backend | Estado |
|-------|------|------------|----------|---------|--------|
| **Landing** | `/` | Home | ✅ | ❌ No requiere | ✅ Completa |
| **Crear Challenge** | `/create-challenge` | ChallengeCreator | ✅ | ✅ | ✅ **Completa** |
| **Lista Challenges** | `/challenges` | ChallengesLibrary | ✅ | ✅ API existe | ⚠️ **FALTA CONECTAR** |
| **Detalle Challenge** | `/challenges/[id]` | ChallengeDetail | ✅ | ✅ API existe | ⚠️ **FALTA CONECTAR** |
| **Lobby** | `/game/lobby/[sessionId]` | GameLobby | ✅ | ⚠️ Verificar | ⚠️ **MOCK DATA** |
| **Gameplay** | `/game/play/[sessionId]` | GameplayView | ✅ | ⚠️ Verificar | ⚠️ **MOCK DATA** |
| **Resultados** | `/results/[sessionId]` | ResultsView | ✅ | ⚠️ Verificar | ⚠️ **MOCK DATA** |

### ❌ Vistas Faltantes (4) - CRÍTICAS

1. 🔴 **Login** (`/login`) - **NO EXISTE** - CRÍTICO
2. 🔴 **Signup** (`/signup`) - **NO EXISTE** - CRÍTICO
3. 🔴 **Términos** (`/legal/terms`) - **NO EXISTE** - CRÍTICO (Legal)
4. 🔴 **Privacidad** (`/legal/privacy`) - **NO EXISTE** - CRÍTICO (Legal)

### 🔌 Integraciones Pendientes

#### **Prioridad 1: Conectar Vistas Existentes** (2-3 horas)

1. **ChallengesLibrary** → `/api/challenges`
   - **Archivo**: `components/challenge/challenges-library.tsx`
   - **Problema**: Usa `MOCK_CHALLENGES`
   - **Solución**: Reemplazar con `fetch('/api/challenges')`
   - **Tiempo**: 30 minutos

2. **ChallengeDetail** → `/api/challenges/[id]`
   - **Archivo**: `components/challenge/challenge-detail.tsx`
   - **Problema**: Usa `MOCK_CHALLENGE`
   - **Solución**: Reemplazar con `fetch(`/api/challenges/${challengeId}`)`
   - **Tiempo**: 1 hora (incluye editar/guardar)

#### **Prioridad 2: Verificar Game Components** (1-2 horas)

3. **GameLobby** - Verificar si necesita backend
   - **Archivo**: `components/game/game-lobby.tsx`
   - **Estado**: Usa `MOCK_PLAYERS`, tiene TODOs para WebSocket
   - **Acción**: Verificar si necesita Supabase Realtime o API

4. **GameplayView** - Verificar si necesita backend
   - **Archivo**: `components/game/gameplay-view.tsx`
   - **Estado**: Usa `MOCK_QUESTIONS`, `MOCK_CHAT_MESSAGES`
   - **Acción**: Verificar si necesita backend para gameplay

5. **ResultsView** - Verificar si necesita backend
   - **Archivo**: `components/game/results-view.tsx`
   - **Estado**: Usa `MOCK_RESULTS`
   - **Acción**: Verificar si necesita API para resultados

**Nota**: Para MVP, si el juego no es crítico, puede esperar. Pero si es core del producto, necesita implementación.

### 📋 Resumen Ejecutivo

**Vistas Existentes**: 7
- ✅ 1 completamente funcional (Crear Challenge)
- ⚠️ 2 necesitan integración (Lista, Detalle)
- ⚠️ 3 necesitan verificación (Lobby, Gameplay, Results)
- ✅ 1 solo marketing (Landing)

**Vistas Faltantes**: 4
- 🔴 2 críticas (Login, Signup)
- 🔴 2 críticas (Términos, Privacidad)

**Integraciones Pendientes**: 2-5
- 🔴 2 confirmadas (Lista, Detalle)
- ⚠️ 3 a verificar (Lobby, Gameplay, Results)

**Tiempo Estimado Total**: 8-12 horas
- Conectar vistas existentes: 2-3 horas
- Crear vistas faltantes: 4-6 horas
- Verificar game components: 1-2 horas
- Testing: 1-2 horas

### 🎯 Plan de Acción Actualizado

#### **Día 1: Integración Frontend-Backend** (2-3 horas)
1. Conectar `ChallengesLibrary` con `/api/challenges`
2. Conectar `ChallengeDetail` con `/api/challenges/[id]`
3. Verificar `GameLobby`, `GameplayView`, `ResultsView`

#### **Día 2: Vistas Faltantes** (4-6 horas)
4. Crear `/login` y `/signup` (Supabase Auth)
5. Crear `/legal/terms` y `/legal/privacy`
6. Agregar links en navbar y footer

#### **Día 3: Testing y Polish** (1-2 horas)
7. Testing de integraciones
8. Verificar flujo completo
9. Ajustes finales

**Ver `MVP_VIEWS_AND_INTEGRATION_ANALYSIS.md` para análisis detallado**

---

**📋 Ver `MVP_LAUNCH_CHECKLIST.md` para checklist completo pre-lanzamiento**

**¡Con esta guía puedes desarrollar todo el backend paso a paso usando los agentes de Cursor!**
