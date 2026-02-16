# Cómo Usar los Agentes de Cursor - Guía Práctica

## 🎯 Introducción

Esta guía te explica **cómo pedirle cosas a los agentes** de Cursor para desarrollar el backend de Cyb3rChallenge.

---

## 📋 Agentes Disponibles

### **Backend Team**
- `@backend-architect` - Coordina desarrollo backend, diseña APIs
- `@database-specialist` - Maneja base de datos, Prisma, Supabase
- `@research-agent` - Investiga vulnerabilidades, consume APIs/RSS
- `@ai-llm-specialist` - Integra LLMs (OpenAI, Anthropic)
- `@chat-orchestrator` - Gestiona conversación con usuario
- `@websocket-specialist` - Implementa tiempo real (Supabase Realtime)

### **Frontend Team**
- `@frontend-architect` - Coordina frontend
- `@ui-designer` - Diseña UI/UX
- `@view-builder` - Construye componentes React

---

## 💡 Cómo Pedirle Cosas a los Agentes

### **Formato Básico**

```
@nombre-del-agente [Tu petición específica]
```

### **Ejemplo 1: Implementación Simple**

```
@research-agent Implementa el cliente de NVD API en lib/research/nvd-api.ts.
Debe tener una función queryNVD(query: ResearchQuery) que retorne CVE[].
```

### **Ejemplo 2: Implementación con Detalles**

```
@research-agent Implementa el cliente de NVD API en lib/research/nvd-api.ts.

Requisitos:
- Función queryNVD(query: ResearchQuery): Promise<CVE[]>
- Manejar errores y timeouts (10s)
- Soporte para NVD_API_KEY opcional (aumenta rate limit)
- Retornar datos estructurados según types/research.ts
- Incluir cálculo de relevancia

Referencias:
- RESEARCH_SOURCES_CLASSIFICATION.md para ver detalles de la API
- types/research.ts para ver la estructura de CVE
```

### **Ejemplo 3: Revisión y Optimización**

```
@backend-architect Revisa lib/research/research-agent.ts y optimiza el código.

Asegúrate de que:
- Todas las fuentes se ejecuten en paralelo (Promise.all)
- Los errores se manejen correctamente (try/catch)
- El código sea type-safe (TypeScript strict)
- Siga las mejores prácticas (naming, estructura)
- Esté documentado (JSDoc comments)
```

### **Ejemplo 4: Coordinación de Múltiples Agentes**

```
@backend-architect Coordina la implementación del sistema de cache:

1. @database-specialist debe crear tabla research_cache en Prisma schema
2. @research-agent debe implementar funciones de cache en lib/research/cache.ts
3. @research-agent debe integrar cache en research-agent.ts

Asegúrate de que todos trabajen juntos correctamente.
```

---

## 🎯 Patrones de Peticiones

### **Patrón 1: "Implementa X"**

**Cuándo usar**: Cuando necesitas crear algo nuevo

**Ejemplo**:
```
@ai-llm-specialist Implementa el Prompt Builder en lib/llm/prompt-builder.ts.
Debe construir prompts enriquecidos con research data según CHALLENGE_GENERATION_STRATEGY.md.
```

---

### **Patrón 2: "Revisa y Mejora X"**

**Cuándo usar**: Cuando ya existe código pero quieres optimizarlo

**Ejemplo**:
```
@backend-architect Revisa app/api/challenges/generate/route.ts y mejora:
- Manejo de errores
- Validación de inputs
- Respuestas HTTP apropiadas
- Logging
```

---

### **Patrón 3: "Corrige Error en X"**

**Cuándo usar**: Cuando hay un bug o error

**Ejemplo**:
```
@research-agent Hay un error en lib/research/nvd-api.ts línea 45.
Error: "Cannot read property 'vulnerabilities' of undefined".
Revisa el código, identifica el problema y corrígelo.
```

---

### **Patrón 4: "Integra X con Y"**

**Cuándo usar**: Cuando necesitas conectar componentes

**Ejemplo**:
```
@chat-orchestrator Integra el Chat Orchestrator con:
- Research Agent (llamar performResearch cuando usuario confirma)
- AI/LLM Specialist (llamar generateChallenge con research data)
- Mostrar progreso en tiempo real (callbacks)
```

---

### **Patrón 5: "Crea Tests para X"**

**Cuándo usar**: Cuando necesitas tests

**Ejemplo**:
```
@backend-architect Crea tests unitarios para lib/research/nvd-api.ts en tests/research/nvd-api.test.ts.
Debe probar:
- queryNVD con diferentes queries
- Manejo de errores
- Timeouts
- Soporte para API key
```

---

## 📚 Referencias a Documentos

### **Cómo Referenciar Documentos**

Los agentes pueden leer documentos del proyecto. Menciona el archivo:

```
@research-agent Implementa el Research Agent según RESEARCH_SOURCES_CLASSIFICATION.md.
Usa las fuentes clasificadas allí y sigue la estrategia de consumo.
```

---

## 🔄 Flujo de Trabajo Recomendado

### **Paso 1: Planificar**
```
@backend-architect Revisa BACKEND_DEVELOPMENT_GUIDE.md y dime qué debemos hacer primero.
¿Debemos empezar con la Fase 1 (Arquitectura) o hay algo más urgente?
```

### **Paso 2: Implementar**
```
@database-specialist Implementa el schema de Prisma según el paso 1.1 de BACKEND_DEVELOPMENT_GUIDE.md.
```

### **Paso 3: Validar**
```
@backend-architect Valida que la implementación del paso anterior esté correcta.
Revisa el código, verifica tipos, y asegúrate de que siga las mejores prácticas.
```

### **Paso 4: Continuar**
```
@research-agent Ahora implementa el paso 2.1 de BACKEND_DEVELOPMENT_GUIDE.md.
```

---

## ⚠️ Errores Comunes y Cómo Evitarlos

### **Error 1: Petición Muy Vaga**

❌ **Mal**:
```
@research-agent Implementa el research agent
```

✅ **Bien**:
```
@research-agent Implementa el Research Agent principal en lib/research/research-agent.ts.
Debe coordinar todas las fuentes (NVD, CISA, RSS) y ejecutarlas en paralelo.
```

---

### **Error 2: No Mencionar Archivos Específicos**

❌ **Mal**:
```
@ai-llm-specialist Implementa el cliente de OpenAI
```

✅ **Bien**:
```
@ai-llm-specialist Implementa el cliente de OpenAI en lib/llm/openai-client.ts.
Debe tener función generateChallenge(prompt, researchData) usando modelo gpt-4-turbo-preview.
```

---

### **Error 3: No Referenciar Documentos**

❌ **Mal**:
```
@research-agent Implementa el parser de RSS
```

✅ **Bien**:
```
@research-agent Implementa el parser de RSS feeds en lib/research/rss-feeds.ts.
Usa la clasificación de RESEARCH_SOURCES_CLASSIFICATION.md.
Debe soportar todas las fuentes RSS listadas allí.
```

---

### **Error 4: No Coordinar Múltiples Agentes**

❌ **Mal**:
```
@research-agent Implementa research
@ai-llm-specialist Implementa LLM
```

✅ **Bien**:
```
@backend-architect Coordina la implementación:
1. @research-agent implementa performResearch
2. @ai-llm-specialist implementa generateChallenge
3. Asegúrate de que trabajen juntos (research data → LLM prompt)
```

---

## 🎓 Ejemplos Completos

### **Ejemplo Completo 1: Implementar Cliente de API**

```
@research-agent Implementa el cliente de CISA KEV API en lib/research/cisa-kev.ts.

Requisitos:
- Función queryCISAKEV(query: ResearchQuery): Promise<ExploitedVulnerability[]>
- Endpoint: https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json
- Filtrar por keywords y services del query
- Manejar errores y timeouts (10s)
- Retornar datos según types/research.ts

Referencias:
- RESEARCH_SOURCES_CLASSIFICATION.md (Nivel 1, fuente #2)
- types/research.ts para estructura de ExploitedVulnerability
```

---

### **Ejemplo Completo 2: Implementar Agente de Procesamiento**

```
@research-agent Implementa el Vulnerability Extractor Agent en lib/research/agents/vulnerability-extractor.ts.

Debe:
- Extraer CVEs de texto usando regex (CVE-\d{4}-\d{4,7})
- Verificar CVEs en NVD API (usar lib/research/nvd-api.ts)
- Extraer sistemas afectados (keywords: AWS, Okta, Microsoft, etc.)
- Extraer vectores de ataque (keywords: session replay, privilege escalation, etc.)
- Extraer severidad y CVSS score
- Verificar si está explotado (usar lib/research/cisa-kev.ts)

Retorna VulnerabilityInfo según INFORMATION_PROCESSING_AGENTS.md.

Referencias:
- INFORMATION_PROCESSING_AGENTS.md (sección Vulnerability Extractor)
- types/research.ts para tipos
```

---

### **Ejemplo Completo 3: Crear API Route**

```
@backend-architect Crea la API route en app/api/challenges/generate/route.ts.

Debe:
- Recibir POST request con body:
  {
    topic: string
    focus: string
    audience: string
    questionCount: number
    includeCommands: boolean
    warRoomMode: boolean
  }
- Crear GenerationSession en DB (usar Prisma)
- Iniciar proceso asíncrono llamando a @chat-orchestrator
- Retornar inmediatamente:
  {
    success: true
    sessionId: string
    message: "Challenge generation started"
  }
- Manejar errores apropiadamente (400, 500, etc.)

Referencias:
- BACKEND_DEVELOPMENT_GUIDE.md (Paso 6.1)
- prisma/schema.prisma para modelo GenerationSession
```

---

## 🚀 Comenzar Ahora

### **Primer Paso Recomendado**

```
@backend-architect Revisa BACKEND_DEVELOPMENT_GUIDE.md y dime:
1. ¿Qué fase debemos empezar?
2. ¿Qué archivos necesitamos crear primero?
3. ¿Hay alguna dependencia que debamos instalar?

Luego implementa el primer paso de la Fase 1.
```

---

**¡Con esta guía puedes comunicarte efectivamente con los agentes y desarrollar todo el backend!**
