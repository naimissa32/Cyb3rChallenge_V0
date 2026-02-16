# Sistema de Logging para Troubleshooting

## 📋 Resumen

Se ha implementado un sistema de logging estructurado para analizar cada paso del proceso de generación de challenges y facilitar el troubleshooting rápido.

## 🎯 Características

### **Logger Estructurado**
- **Categorías**: CONVERSATION, RESEARCH, LLM, GENERATION, DATABASE, API
- **Niveles**: DEBUG, INFO, WARN, ERROR
- **Información incluida**:
  - Timestamp ISO
  - Session ID
  - Step/Etapa
  - Mensaje descriptivo
  - Datos adicionales (opcional)
  - Duración en milisegundos
  - Errores con stack trace

### **Funcionalidades**

1. **Logging Automático**: Cada operación crítica se registra automáticamente
2. **Medición de Tiempos**: Helper `measureTime()` para medir duración de operaciones
3. **Filtrado**: Obtener logs por sesión, categoría, nivel
4. **Exportación**: Exportar logs como JSON para análisis
5. **Resumen Estadístico**: Estadísticas de logs (totales, por nivel, por categoría, errores)

## 📍 Puntos de Logging Implementados

### **1. Chat Orchestrator** (`lib/services/chat-orchestrator.ts`)

- ✅ Creación de sesión
- ✅ Procesamiento de mensajes del usuario
- ✅ Cada etapa de conversación (greeting, topic, focus, etc.)
- ✅ Inicio de generación
- ✅ Cada paso de generación (research, LLM, save, complete)
- ✅ Errores y warnings

**Ejemplo de log**:
```
[2024-01-15T10:30:00.000Z] [INFO] [GENERATION] [start_generation] [session_123...] Starting challenge generation (duration: 0ms)
  Data: {
    "topic": "AWS IAM",
    "questionCount": 5
  }
```

### **2. Research Agent** (`lib/research/research-agent.ts`)

- ✅ Inicio de investigación
- ✅ Cache hit/miss
- ✅ Query de cada API (NVD, CISA, GitHub, MITRE, RSS)
- ✅ Procesamiento de resultados
- ✅ Ejecución de agents de procesamiento
- ✅ Errores de APIs individuales

**Ejemplo de log**:
```
[2024-01-15T10:30:05.000Z] [INFO] [RESEARCH] [query_apis] Querying all research sources in parallel
[2024-01-15T10:30:08.000Z] [INFO] [API] [query_nvd] Completed successfully (duration: 2500ms)
[2024-01-15T10:30:08.000Z] [WARN] [API] [query_mitre] MITRE API failed (duration: 3000ms)
  Error: MITRE ATT&CK API error: 404 Not Found
```

### **3. AI/LLM Specialist** (`lib/services/ai-llm-specialist.ts`)

- ✅ Inicio de generación
- ✅ Construcción de prompt
- ✅ Determinación de provider
- ✅ Llamada a LLM (primary y fallback)
- ✅ Parsing de respuesta
- ✅ Errores de quota/autenticación

**Ejemplo de log**:
```
[2024-01-15T10:30:20.000Z] [INFO] [LLM] [generate_challenge] Starting challenge generation
[2024-01-15T10:30:21.000Z] [INFO] [LLM] [build_prompt] Prompt built successfully (duration: 500ms)
[2024-01-15T10:30:21.000Z] [INFO] [LLM] [llm_call] Calling LLM
  Data: { "provider": "anthropic" }
[2024-01-15T10:30:25.000Z] [WARN] [LLM] [llm_call] Primary provider failed, attempting fallback
  Error: Anthropic API error: Rate limit exceeded
[2024-01-15T10:30:25.000Z] [INFO] [LLM] [llm_fallback] Falling back to OpenAI
[2024-01-15T10:30:30.000Z] [INFO] [LLM] [llm_fallback] Fallback to OpenAI succeeded (duration: 5000ms)
```

## 🔍 Uso del Logger

### **Obtener Logs de una Sesión**

```typescript
import { logger } from '@/lib/utils/logger'

// Obtener todos los logs de una sesión
const sessionLogs = logger.getSessionLogs('session_1234567890_abc123')

// Exportar como JSON
const jsonLogs = logger.exportLogs('session_1234567890_abc123')
console.log(jsonLogs)
```

### **Obtener Resumen Estadístico**

```typescript
// Resumen de una sesión específica
const summary = logger.getSummary('session_1234567890_abc123')
console.log(summary)
// {
//   total: 45,
//   byLevel: { DEBUG: 10, INFO: 25, WARN: 5, ERROR: 5 },
//   byCategory: { RESEARCH: 15, LLM: 10, GENERATION: 20 },
//   errors: [...],
//   warnings: [...],
//   averageDuration: 1250
// }
```

### **Filtrar Logs**

```typescript
// Por categoría
const researchLogs = logger.getCategoryLogs(LogCategory.RESEARCH)

// Por nivel
const errorLogs = logger.getLevelLogs(LogLevel.ERROR)

// Logs recientes
const recentLogs = logger.getRecentLogs(50)
```

## 🐛 Troubleshooting Rápido

### **1. Identificar Dónde Falló**

```typescript
// Obtener todos los errores de una sesión
const sessionLogs = logger.getSessionLogs(sessionId)
const errors = sessionLogs.filter(log => log.level === LogLevel.ERROR)

// Ver el último error
const lastError = errors[errors.length - 1]
console.log(`Error en: ${lastError.step}`)
console.log(`Mensaje: ${lastError.message}`)
console.log(`Duración: ${lastError.duration}ms`)
```

### **2. Analizar Tiempos de Ejecución**

```typescript
const sessionLogs = logger.getSessionLogs(sessionId)
const timedLogs = sessionLogs.filter(log => log.duration !== undefined)

// Encontrar operaciones más lentas
const slowest = timedLogs.sort((a, b) => (b.duration || 0) - (a.duration || 0))
console.log('Operaciones más lentas:', slowest.slice(0, 5))
```

### **3. Verificar Estado de APIs**

```typescript
const apiLogs = logger.getCategoryLogs(LogCategory.API)
const failedAPIs = apiLogs.filter(log => log.level === LogLevel.WARN || log.level === LogLevel.ERROR)

console.log('APIs que fallaron:', failedAPIs.map(log => log.step))
```

### **4. Analizar Flujo Completo**

```typescript
const sessionLogs = logger.getSessionLogs(sessionId)

// Ver el flujo paso a paso
sessionLogs.forEach(log => {
  console.log(`[${log.timestamp}] ${log.category}/${log.step}: ${log.message}`)
  if (log.duration) {
    console.log(`  ⏱️  ${log.duration}ms`)
  }
  if (log.error) {
    console.log(`  ❌ ${log.error.message}`)
  }
})
```

## 📊 Ejemplo de Análisis Completo

```typescript
import { logger, LogCategory, LogLevel } from '@/lib/utils/logger'

function analyzeSession(sessionId: string) {
  const summary = logger.getSummary(sessionId)
  const logs = logger.getSessionLogs(sessionId)
  
  console.log('=== Análisis de Sesión ===')
  console.log(`Total de logs: ${summary.total}`)
  console.log(`Errores: ${summary.errors.length}`)
  console.log(`Warnings: ${summary.warnings.length}`)
  console.log(`Duración promedio: ${summary.averageDuration}ms`)
  
  // Análisis por categoría
  console.log('\n=== Por Categoría ===')
  Object.entries(summary.byCategory).forEach(([category, count]) => {
    console.log(`${category}: ${count}`)
  })
  
  // Errores críticos
  if (summary.errors.length > 0) {
    console.log('\n=== Errores Críticos ===')
    summary.errors.forEach(error => {
      console.log(`[${error.step}] ${error.message}`)
      if (error.error) {
        console.log(`  → ${error.error.message}`)
      }
    })
  }
  
  // Timeline de eventos
  console.log('\n=== Timeline ===')
  logs.forEach(log => {
    const icon = log.level === LogLevel.ERROR ? '❌' : 
                 log.level === LogLevel.WARN ? '⚠️' : 
                 log.level === LogLevel.INFO ? 'ℹ️' : '🔍'
    console.log(`${icon} [${log.category}/${log.step}] ${log.message}`)
  })
}
```

## 🎯 Próximos Pasos

1. **Endpoint de API**: Crear endpoint para obtener logs de una sesión
2. **Dashboard**: Crear UI para visualizar logs en tiempo real
3. **Alertas**: Configurar alertas automáticas para errores críticos
4. **Persistencia**: Guardar logs en base de datos para análisis histórico
