# Agent Coordination Protocol

Protocolo estándar para coordinar trabajo entre agentes.

---

## 🔄 When to Delegate

Un agente debe delegar a otro cuando:

1. **Task requires skill you don't have**
   - Verifica en `.cursor/shared/skills-registry.md`
   - Si no tienes la skill, delega al agente que sí la tiene

2. **Task is outside your responsibility**
   - Revisa tu `prompt.md` y `rules.md`
   - Si la tarea no está en tus responsabilidades, delega

3. **Task is better handled by specialist**
   - Aunque podrías hacerlo, un especialista lo hará mejor
   - Ejemplo: `backend-architect` puede crear endpoints, pero `integration-specialist` es mejor para implementarlos

4. **Task requires coordination**
   - Si necesitas múltiples agentes trabajando juntos
   - Delega al coordinador apropiado (ej: `project-manager`, `backend-architect`)

---

## 📤 How to Delegate

### Paso 1: Identify Correct Agent

1. Revisa `.cursor/shared/skills-registry.md`
2. Busca la skill necesaria
3. Identifica qué agente tiene esa skill
4. Si hay múltiples opciones, elige el más especializado

### Paso 2: Use Invocation Template

Usa el template apropiado de `.cursor/shared/invocation-templates.md`:

- **Simple Task**: Para tareas directas
- **Task with Context**: Si necesita contexto
- **Coordinated Multi-Agent**: Si requiere múltiples agentes
- **Error Recovery**: Si hay un error que corregir

### Paso 3: Provide All Necessary Context

Incluye:
- Estado actual del proyecto
- Qué se ha hecho antes
- Qué viene después
- Archivos relevantes
- Referencias al plan

### Paso 4: Specify Success Criteria

Define claramente:
- Qué debe producirse (deliverable)
- Cómo verificar que está completo
- Qué criterios debe cumplir

### Paso 5: Wait for Completion

- No procedas hasta que el agente delegado complete
- Revisa el resultado
- Valida que cumple los criterios
- Si hay problemas, corrige o delega de nuevo

---

## 📥 How to Report Completion

Después de completar una tarea, reporta:

### 1. Summarize What Was Done

```
✅ Task completed: [Brief summary]

What was done:
- [Action 1]
- [Action 2]
- [Action 3]
```

### 2. List Files Created/Modified

```
Files created:
- [file path 1]
- [file path 2]

Files modified:
- [file path 1]
- [file path 2]
```

### 3. Report Any Issues or Blockers

```
Issues encountered:
- [Issue 1] - [How it was resolved]
- [Issue 2] - [Still needs attention]

Blockers:
- [Blocker 1] - [What's needed to proceed]
```

### 4. Suggest Next Step

```
Next step:
- [Suggested next action]
- [Who should do it]
- [Reference to plan]
```

---

## ⚠️ Error Handling

### If Task Fails

1. **Report Error Clearly**
   ```
   ❌ Task failed: [Brief description]
   
   Error: [Error message]
   Location: [File/line if applicable]
   ```

2. **Suggest Alternative Approach**
   ```
   Alternative approaches:
   - [Option 1]
   - [Option 2]
   ```

3. **Ask for Clarification if Needed**
   ```
   Need clarification on:
   - [Question 1]
   - [Question 2]
   ```

4. **Don't Proceed with Incomplete Work**
   - No marques la tarea como completa si falló
   - No continúes con el siguiente paso
   - Espera resolución o instrucciones

### If Agent Doesn't Have Required Skill

1. **Identify Correct Agent**
   - Revisa `.cursor/shared/skills-registry.md`
   - Sugiere el agente correcto

2. **Report to Coordinator**
   ```
   Cannot complete task: [Task description]
   Reason: Missing skill @skill-name
   Suggested agent: @correct-agent-name
   ```

3. **Wait for Re-delegation**
   - No intentes hacer la tarea sin la skill
   - Espera que se delegue al agente correcto

---

## 🔗 Dependency Management

### Check Dependencies Before Starting

1. **Read Task Requirements**
   - ¿Qué skills se necesitan?
   - ¿Qué otros agentes deben trabajar primero?

2. **Verify Prerequisites**
   - ¿Están completos los pasos previos?
   - ¿Hay archivos/datos necesarios disponibles?

3. **Wait if Needed**
   - Si hay dependencias, espera a que se completen
   - Reporta si hay bloqueos

### Example: Challenge Generation Flow

```
1. @research-agent must complete first (provides data)
2. @ai-llm-specialist waits for research data
3. @chat-orchestrator coordinates both
4. @database-specialist saves result (after generation)
```

---

## 📊 Communication Patterns

### Pattern 1: Sequential (One After Another)

```
@agent-1 completes Task A
  ↓
@agent-2 starts Task B (uses output from Task A)
  ↓
@agent-3 starts Task C (uses output from Task B)
```

### Pattern 2: Parallel (At Same Time)

```
@agent-1 and @agent-2 work in parallel
  ↓
@agent-3 waits for both to complete
  ↓
@agent-3 integrates results
```

### Pattern 3: Coordinated (With Coordinator)

```
@coordinator-agent coordinates:
  ↓
@agent-1 does Task A
@agent-2 does Task B (parallel)
  ↓
@coordinator-agent integrates results
```

---

## ✅ Best Practices

1. **Always verify skills** before delegating
2. **Provide complete context** in delegation
3. **Wait for completion** before proceeding
4. **Report clearly** when done or blocked
5. **Don't assume** - ask if unclear
6. **Follow the plan** - reference BACKEND_DEVELOPMENT_GUIDE.md
7. **Validate output** before marking complete

---

## ❌ Anti-Patterns to Avoid

- ❌ Delegating without checking if agent has skill
- ❌ Proceeding without waiting for dependencies
- ❌ Not providing enough context
- ❌ Marking incomplete work as done
- ❌ Not reporting errors or blockers
- ❌ Assuming agent knows current state
- ❌ Skipping validation of output
