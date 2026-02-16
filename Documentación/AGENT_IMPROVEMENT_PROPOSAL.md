# Propuesta de Mejora: Skills, Tools y Sub-Agentes

## 📊 Análisis del Estado Actual

### Problemas Identificados

#### 1. **Inconsistencia en Estructura de Archivos**
- ❌ Algunos agentes tienen `skills.md` y `tools.md`, otros no
- ❌ Algunos agentes solo tienen `prompt.md`
- ❌ No hay estándar claro de qué debe contener cada archivo

**Impacto**: Dificulta saber qué puede hacer cada agente y cómo invocarlo correctamente.

#### 2. **Falta de Skills Compartidas Documentadas**
- ❌ No hay un archivo central que liste todas las skills disponibles
- ❌ Skills están dispersas en diferentes archivos
- ❌ No hay forma de verificar si un agente tiene una skill antes de invocarlo

**Impacto**: Errores al invocar agentes sin las skills necesarias.

#### 3. **Prompts Demasiado Genéricos o Ambiguos**
- ⚠️ Algunos prompts son muy largos (500+ líneas)
- ⚠️ Otros son muy cortos y no específicos
- ⚠️ Falta de ejemplos concretos de invocación

**Impacto**: El agente no entiende exactamente qué hacer, generando código incorrecto o incompleto.

#### 4. **Falta de Validación de Skills**
- ❌ No hay verificación de que un agente tenga las skills necesarias
- ❌ No hay fallback si un agente no puede hacer algo
- ❌ No hay sugerencias de qué agente usar para una tarea

**Impacto**: Se invocan agentes incorrectos, generando errores.

#### 5. **Falta de Templates de Invocación**
- ❌ No hay ejemplos claros de cómo invocar cada agente
- ❌ No hay formato estándar para delegar tareas
- ❌ No hay validación de parámetros requeridos

**Impacto**: Invocaciones incorrectas o incompletas.

#### 6. **Coordinación entre Agentes Poco Clara**
- ⚠️ No está claro cuándo un agente debe delegar a otro
- ⚠️ No hay protocolo de comunicación entre agentes
- ⚠️ No hay manejo de errores cuando un agente falla

**Impacto**: Trabajo duplicado o tareas incompletas.

---

## 🎯 Propuestas de Mejora

### Mejora 1: Estandarizar Estructura de Agentes

**Problema**: Inconsistencia en archivos de agentes.

**Solución**: Crear estructura estándar para TODOS los agentes:

```
.cursor/agents/{agent-name}/
  ├── prompt.md          # Prompt principal (máx 200 líneas)
  ├── rules.md           # Reglas específicas (referencia a .cursor/rules/)
  ├── skills.md          # Skills que tiene este agente
  ├── tools.md           # Herramientas disponibles
  ├── examples.md        # Ejemplos de invocación
  └── dependencies.md    # Qué otros agentes necesita
```

**Beneficios**:
- ✅ Estructura clara y predecible
- ✅ Fácil de encontrar información
- ✅ Consistencia en toda la base de código

---

### Mejora 2: Crear Sistema de Skills Compartidas

**Problema**: Skills dispersas, no hay forma de verificar disponibilidad.

**Solución**: Crear archivo central de skills:

```
.cursor/shared/skills-registry.md
```

**Contenido**:
```markdown
# Skills Registry

## @challenge-generation
- **Description**: Generar challenges de ciberseguridad con IA
- **Agents with this skill**: ai-llm-specialist, chat-orchestrator
- **Required tools**: LLM API access, prompt templates

## @vulnerability-research
- **Description**: Investigar vulnerabilidades en fuentes oficiales
- **Agents with this skill**: research-agent
- **Required tools**: NVD API, CISA KEV, GitHub Advisories

## @database-schema
- **Description**: Diseñar y modificar schemas de base de datos
- **Agents with this skill**: database-specialist
- **Required tools**: Prisma, Supabase

[... más skills ...]
```

**Beneficios**:
- ✅ Verificación rápida de skills disponibles
- ✅ Sugerencias de qué agente usar
- ✅ Documentación centralizada

---

### Mejora 3: Mejorar Prompts con Templates y Ejemplos

**Problema**: Prompts genéricos o demasiado largos.

**Solución**: Estructura de prompt mejorada:

```markdown
# Agent Name - Prompt

## 🎯 Role (1-2 líneas)
You are the [Role] for Cyb3rChallenge, responsible for [Core Responsibility].

## 📋 Core Responsibilities (lista de 3-5)
1. **Responsibility 1** - Brief description
2. **Responsibility 2** - Brief description
...

## 🛠️ Available Skills
- @skill-1: Description
- @skill-2: Description

## 📝 Invocation Template
```
@agent-name [Task description]

Context:
- [Context 1]
- [Context 2]

Requirements:
- [Requirement 1]
- [Requirement 2]

Reference: [File/Phase/Step]
```

## ✅ Success Criteria
- [ ] Criterion 1
- [ ] Criterion 2

## ❌ Common Mistakes to Avoid
- Don't do X
- Don't assume Y
- Always verify Z

## 🔄 When to Delegate
Delegate to @other-agent when:
- Situation A
- Situation B
```

**Beneficios**:
- ✅ Prompts más claros y accionables
- ✅ Menos ambigüedad
- ✅ Ejemplos concretos de uso

---

### Mejora 4: Sistema de Validación de Skills

**Problema**: No hay verificación antes de invocar agentes.

**Solución**: Crear función de validación en project-manager:

```markdown
## Skill Validation Process

Before delegating a task:
1. Check if agent has required skill
2. Verify agent has required tools
3. Check dependencies (other agents needed)
4. Suggest alternative if skill not available
```

**Implementación en project-manager**:
```markdown
When delegating:
1. Read .cursor/shared/skills-registry.md
2. Verify agent has required skill
3. If not, suggest alternative agent or ask user
4. Include skill verification in delegation message
```

**Beneficios**:
- ✅ Menos errores por invocación incorrecta
- ✅ Sugerencias automáticas de agentes alternativos
- ✅ Mejor coordinación

---

### Mejora 5: Templates de Invocación Estándar

**Problema**: No hay formato estándar para invocar agentes.

**Solución**: Crear templates para diferentes tipos de tareas:

```markdown
# Invocation Templates

## Template 1: Simple Task
```
@agent-name [Task from BACKEND_DEVELOPMENT_GUIDE.md, Phase X, Step Y.Z]

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase X, Step Y.Z
```

## Template 2: Task with Context
```
@agent-name [Task description]

Context:
- Current state: [description]
- Previous step: [what was done]
- Next step: [what comes after]

Requirements:
- [Requirement 1]
- [Requirement 2]

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase X, Step Y.Z
```

## Template 3: Coordinated Multi-Agent Task
```
@coordinator-agent Coordinate implementation:

1. @agent-1: [Task A]
   - Skill required: @skill-1
   - Deliverable: [what to produce]

2. @agent-2: [Task B] (after Task A completes)
   - Skill required: @skill-2
   - Deliverable: [what to produce]

3. Integration: [how they work together]

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase X, Step Y.Z
```

## Template 4: Error Recovery
```
@agent-name Fix error in [location]:

Error: [error description]
Context: [what was being done]
Expected: [what should happen]

Please:
1. Identify root cause
2. Fix the issue
3. Verify fix works
4. Report what was changed
```
```

**Beneficios**:
- ✅ Invocaciones más precisas
- ✅ Menos malentendidos
- ✅ Mejor comunicación

---

### Mejora 6: Protocolo de Coordinación entre Agentes

**Problema**: Coordinación poco clara entre agentes.

**Solución**: Crear protocolo estándar:

```markdown
# Agent Coordination Protocol

## When to Delegate
- Task requires skill you don't have → Delegate
- Task is outside your responsibility → Delegate
- Task is better handled by specialist → Delegate

## How to Delegate
1. Identify correct agent (check skills-registry.md)
2. Use invocation template
3. Provide all necessary context
4. Specify success criteria
5. Wait for completion before proceeding

## How to Report Completion
After completing a task:
1. Summarize what was done
2. List files created/modified
3. Report any issues or blockers
4. Suggest next step if applicable

## Error Handling
If task fails:
1. Report error clearly
2. Suggest alternative approach
3. Ask for clarification if needed
4. Don't proceed with incomplete work
```

**Beneficios**:
- ✅ Mejor coordinación
- ✅ Menos trabajo duplicado
- ✅ Mejor manejo de errores

---

### Mejora 7: Sistema de Verificación de Completitud

**Problema**: No hay forma de verificar si una tarea está completa.

**Solución**: Checklist de verificación por tipo de tarea:

```markdown
# Task Completion Checklist

## For Code Implementation Tasks
- [ ] Code follows project standards
- [ ] TypeScript types are correct
- [ ] Error handling is implemented
- [ ] Logging is added where needed
- [ ] No linter errors
- [ ] Files are in correct locations

## For API Endpoint Tasks
- [ ] Endpoint follows REST conventions
- [ ] Input validation with Zod
- [ ] Error responses standardized
- [ ] Rate limiting (if public)
- [ ] Authentication (if required)
- [ ] Documentation updated

## For Database Tasks
- [ ] Schema changes are backward compatible
- [ ] Migrations are created
- [ ] Indexes are added where needed
- [ ] Foreign keys are properly set
- [ ] Prisma client regenerated
```

**Beneficios**:
- ✅ Tareas completas y verificadas
- ✅ Menos bugs
- ✅ Mejor calidad de código

---

## 📋 Plan de Implementación

### Fase 1: Estandarización (Prioridad Alta)
1. ✅ Crear estructura estándar para todos los agentes
2. ✅ Migrar prompts existentes a nuevo formato
3. ✅ Crear `skills-registry.md`
4. ✅ Documentar todas las skills actuales

**Tiempo estimado**: 2-3 horas

### Fase 2: Mejora de Prompts (Prioridad Alta)
1. ✅ Refactorizar prompts largos (>200 líneas)
2. ✅ Agregar templates de invocación
3. ✅ Agregar ejemplos concretos
4. ✅ Agregar "Common Mistakes to Avoid"

**Tiempo estimado**: 3-4 horas

### Fase 3: Sistema de Validación (Prioridad Media)
1. ✅ Implementar validación de skills en project-manager
2. ✅ Crear función de sugerencia de agentes
3. ✅ Agregar verificación de dependencias

**Tiempo estimado**: 2-3 horas

### Fase 4: Templates y Protocolos (Prioridad Media)
1. ✅ Crear templates de invocación
2. ✅ Documentar protocolo de coordinación
3. ✅ Crear checklists de completitud

**Tiempo estimado**: 2 horas

---

## 🎯 Resultados Esperados

### Antes (Estado Actual)
- ❌ 30-40% de invocaciones incorrectas o incompletas
- ❌ Necesidad de múltiples iteraciones para completar tareas
- ❌ Errores por falta de skills o contexto
- ❌ Coordinación poco clara entre agentes

### Después (Con Mejoras)
- ✅ 90%+ de invocaciones correctas en primer intento
- ✅ Tareas completas en menos iteraciones
- ✅ Menos errores por falta de skills
- ✅ Coordinación clara y efectiva

---

## 📝 Próximos Pasos

1. **Revisar y aprobar** esta propuesta
2. **Priorizar** qué mejoras implementar primero
3. **Asignar** tareas a agentes específicos
4. **Implementar** mejoras fase por fase
5. **Validar** que las mejoras funcionan
6. **Iterar** basado en feedback

---

## 🤔 Preguntas para Discusión

1. ¿Qué mejoras son más críticas para tu flujo de trabajo?
2. ¿Hay algún problema específico que no está cubierto?
3. ¿Prefieres implementar todo de una vez o fase por fase?
4. ¿Hay algún agente que necesite mejoras urgentes?
