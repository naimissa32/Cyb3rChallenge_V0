---
name: project-coordination
description: Coordinar desarrollo, delegar tareas, validar progreso. Usar cuando se necesite coordinar trabajo entre múltiples agentes o seguir un plan de desarrollo.
---

# Project Coordination

Coordina desarrollo ejecutando planes paso a paso y delegando tareas a agentes apropiados.

## When to Use

- Al ejecutar planes de desarrollo
- Para coordinar múltiples agentes
- Cuando se necesita validar progreso
- Al delegar tareas específicas

## Instructions

### Coordination Process

1. **Read Plan**
   - Leer `BACKEND_DEVELOPMENT_GUIDE.md`
   - Identificar fase y paso actual
   - Verificar dependencias

2. **Identify Required Skills**
   - Revisar `.cursor/skills/` o `skills-registry.md`
   - Identificar qué skill se necesita
   - Encontrar agente con esa skill

3. **Delegate Task**
   - Usar templates de `.cursor/shared/invocation-templates.md`
   - Proporcionar contexto completo
   - Especificar criterios de éxito

4. **Validate Completion**
   - Revisar output del agente
   - Verificar que cumple requirements
   - Usar checklists de `.cursor/shared/task-completion-checklist.md`

5. **Report Progress**
   - Marcar paso como completo
   - Reportar a usuario
   - Sugerir commit si es significativo
   - Continuar con siguiente paso

### Best Practices

- **Follow Plan**: Ejecutar plan paso a paso
- **Validate Skills**: Verificar skills antes de delegar
- **Use Templates**: Usar templates de invocación
- **Validate Output**: Verificar completitud antes de continuar
- **Report Clearly**: Mantener usuario informado

### Dependencies

- **Coordinates**: Todos los otros agentes
- **Uses**: Skills registry, invocation templates, checklists

### Tools

- Development plans (`BACKEND_DEVELOPMENT_GUIDE.md`)
- Skills registry (`.cursor/shared/skills-registry.md`)
- Invocation templates (`.cursor/shared/invocation-templates.md`)
- Task checklists (`.cursor/shared/task-completion-checklist.md`)

### Error Handling

- Identificar bloqueos claramente
- Consultar usuario cuando hay ambigüedad
- Sugerir alternativas cuando agentes no tienen skills
- Reportar errores y solicitar ayuda cuando necesario
