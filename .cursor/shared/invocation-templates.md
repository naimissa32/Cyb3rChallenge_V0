# Invocation Templates

Templates estándar para invocar agentes de forma precisa y efectiva.

---

## Template 1: Simple Task

**Uso**: Tareas simples y directas del plan de desarrollo.

```
@agent-name [Task from BACKEND_DEVELOPMENT_GUIDE.md, Phase X, Step Y.Z]

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase X, Step Y.Z
```

**Ejemplo**:
```
@database-specialist Revisa el schema de Prisma en prisma/schema.prisma según el Paso 1.1 de BACKEND_DEVELOPMENT_GUIDE.md.

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 1, Step 1.1
```

---

## Template 2: Task with Context

**Uso**: Tareas que requieren contexto del estado actual o pasos previos.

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

**Ejemplo**:
```
@ai-llm-specialist Genera un challenge usando los datos de research obtenidos.

Context:
- Current state: Research completado, tenemos 15 CVEs relevantes sobre AWS IAM
- Previous step: @research-agent completó investigación de vulnerabilidades
- Next step: Guardar challenge en base de datos

Requirements:
- Usar datos de research en el prompt
- Generar 5 preguntas (3 MCQ, 2 open-ended)
- Incluir explicaciones con referencias a fuentes

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 4, Step 4.2
```

---

## Template 3: Coordinated Multi-Agent Task

**Uso**: Tareas que requieren coordinación entre múltiples agentes.

```
@coordinator-agent Coordinate implementation:

1. @agent-1: [Task A]
   - Skill required: @skill-1
   - Deliverable: [what to produce]
   - When: [before/after/parallel]

2. @agent-2: [Task B] (after Task A completes)
   - Skill required: @skill-2
   - Deliverable: [what to produce]

3. Integration: [how they work together]

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase X, Step Y.Z
```

**Ejemplo**:
```
@backend-architect Coordinate challenge generation flow:

1. @research-agent: Investigar vulnerabilidades sobre AWS IAM
   - Skill required: @vulnerability-research
   - Deliverable: ValidatedInformation con CVEs y técnicas
   - When: First

2. @ai-llm-specialist: Generar challenge con datos de research (after research completes)
   - Skill required: @challenge-generation
   - Deliverable: Challenge completo con preguntas y explicaciones

3. Integration: research-agent pasa ValidatedInformation a ai-llm-specialist vía chat-orchestrator

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 5, Step 5.1
```

---

## Template 4: Error Recovery

**Uso**: Cuando hay un error y necesitas que un agente lo corrija.

```
@agent-name Fix error in [location]:

Error: [error description]
Context: [what was being done]
Expected: [what should happen]

Please:
1. Identify root cause
2. Fix the issue
3. Verify fix works (run linter, check types)
4. Report what was changed
```

**Ejemplo**:
```
@database-specialist Fix error in prisma/schema.prisma:

Error: Type 'Challenge' is missing the following properties: researchSources, metadata
Context: Estábamos creando el modelo Challenge según BACKEND_DEVELOPMENT_GUIDE.md Phase 1
Expected: Challenge model should have all required fields including researchSources and metadata

Please:
1. Identify root cause (missing fields in schema)
2. Fix the issue (add missing fields)
3. Verify fix works (run `npx prisma generate` and check types)
4. Report what was changed
```

---

## Template 5: Code Review Request

**Uso**: Cuando necesitas que un agente revise código.

```
@agent-name Review code in [file/path]:

Focus areas:
- [Area 1: e.g., Security vulnerabilities]
- [Area 2: e.g., Type safety]
- [Area 3: e.g., Performance]

Check against:
- [Standard 1: e.g., .cursor/shared/code-standards.md]
- [Standard 2: e.g., Security checklist]

Report:
- Issues found
- Suggestions for improvement
- Approval status
```

**Ejemplo 1: Security Review**:
```
@cybersecurity-engineer Review code in app/api/conversation/route.ts:

Focus areas:
- Input validation and sanitization
- Rate limiting implementation
- Error handling (no sensitive data exposure)

Check against:
- .cursor/rules/cybersecurity-engineer.md
- MVP_LAUNCH_CHECKLIST.md security section

Report:
- Issues found
- Suggestions for improvement
- Approval status (ready for MVP or needs fixes)
```

**Ejemplo 2: Comprehensive Code Review (After Phase)**:
```
@code-reviewer Review all changes from Phase X:

Files modified: [list of files]
Phase completed: [description]
Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase X

Please verify:
- Code quality and best practices
- Consistency with previous phases
- Optimization opportunities
- Security alignment

Report:
- Issues found (categorized and prioritized)
- Suggestions for improvement
- Approval status
```

---

## Template 6: Refactoring Request

**Uso**: Cuando necesitas refactorizar código existente.

```
@agent-name Refactor [file/path] to [goal]:

Current issues:
- [Issue 1]
- [Issue 2]

Goal:
- [Goal 1: e.g., Improve type safety]
- [Goal 2: e.g., Reduce duplication]

Constraints:
- [Constraint 1: e.g., Don't break existing API]
- [Constraint 2: e.g., Maintain backward compatibility]

Reference: [relevant documentation]
```

**Ejemplo**:
```
@backend-architect Refactor lib/services/chat-orchestrator.ts to improve error handling:

Current issues:
- Error handling is inconsistent
- Some errors are swallowed silently
- No structured logging for errors

Goal:
- Consistent error handling pattern
- All errors logged with context
- User-friendly error messages

Constraints:
- Don't break existing API contract
- Maintain backward compatibility with frontend

Reference: .cursor/shared/code-standards.md
```

---

## 📝 Mejores Prácticas

1. **Siempre incluye referencia**: Apunta al plan, fase o paso específico
2. **Proporciona contexto**: Ayuda al agente a entender el estado actual
3. **Especifica requirements**: Lista clara de qué se necesita
4. **Menciona skills**: Si sabes qué skill se necesita, menciónala
5. **Define success criteria**: Qué debe cumplirse para considerar la tarea completa

---

## ❌ Errores Comunes a Evitar

- ❌ Invocar agente sin contexto suficiente
- ❌ No mencionar referencia al plan
- ❌ Asumir que el agente sabe el estado actual
- ❌ No especificar requirements claros
- ❌ Invocar agente que no tiene la skill necesaria
