# Cómo Usar el Project Manager - Guía Rápida

## 🎯 ¿Qué es el Project Manager?

El **Project Manager** es un agente **director** que:
- ✅ Lee el plan de desarrollo (`BACKEND_DEVELOPMENT_GUIDE.md`)
- ✅ Lo ejecuta paso a paso automáticamente
- ✅ Delega tareas a otros agentes especializados
- ✅ Valida el progreso antes de continuar
- ✅ Te reporta el estado constantemente
- ✅ Te consulta si tiene dudas

---

## 🚀 Cómo Empezar

### **Opción 1: Inicio Automático Completo**

Simplemente dile:

```
@project-manager Start development. Execute the plan from BACKEND_DEVELOPMENT_GUIDE.md step by step.
```

**El Project Manager hará**:
1. Leerá el plan completo
2. Empezará con Fase 1, Paso 1.1
3. Delegará a los agentes apropiados
4. Validará cada paso
5. Continuará automáticamente hasta completar todo

---

### **Opción 2: Inicio por Fase**

Si quieres ir fase por fase:

```
@project-manager Start with Phase 1: Architecture and Database from BACKEND_DEVELOPMENT_GUIDE.md.
Execute all steps in this phase.
```

---

### **Opción 3: Inicio desde un Paso Específico**

Si ya tienes algo hecho y quieres continuar:

```
@project-manager Continue from Phase 2, Step 2.3 of BACKEND_DEVELOPMENT_GUIDE.md.
Skip steps 2.1 and 2.2 (already done).
```

---

## 📊 Seguimiento del Progreso

### **Ver Estado Actual**

```
@project-manager What's the current status? What phase are we on?
```

### **Ver Próximos Pasos**

```
@project-manager What are the next 3 steps we need to do?
```

### **Ver Qué Está Completado**

```
@project-manager Show me what's been completed so far.
```

---

## ⏸️ Control del Proceso

### **Pausar**

```
@project-manager Pause. Don't continue to next step until I say so.
```

### **Continuar**

```
@project-manager Continue with the next step.
```

### **Saltar Paso**

```
@project-manager Skip Step 2.4 and move to Step 2.5.
```

---

## ❓ Cuando el Project Manager Te Consulta

El Project Manager te consultará cuando:
- Hay ambigüedad en el plan
- Necesita una decisión técnica
- Hay un bloqueo
- Necesita priorizar tareas

**Ejemplo de consulta**:
```
User, I need clarification on Step 3.2:

The plan says "implement Attack Structure Analyzer" but doesn't specify
if we should use MITRE ATT&CK API or parse from text.

Option A: Use MITRE ATT&CK API (more accurate, requires API key)
Option B: Parse from text using keywords (simpler, no API key needed)

Which should I proceed with?
```

**Tu respuesta**:
```
Option A - Use MITRE ATT&CK API for better accuracy.
```

---

## 🔄 Ejemplo de Flujo Completo

### **Tu Comando**:
```
@project-manager Start development. Execute BACKEND_DEVELOPMENT_GUIDE.md from the beginning.
```

### **Project Manager Responde**:
```
I'll start executing the backend development plan step by step.

**Phase 1: Architecture and Database**

**Step 1.1: Review and Adjust Prisma Schema**

@database-specialist Revisa el schema de Prisma en prisma/schema.prisma según el Paso 1.1 de BACKEND_DEVELOPMENT_GUIDE.md.
Asegúrate de que incluya todos los modelos necesarios para Challenges, Questions, Options, GameSessions, Players, Responses, y ResearchCache.
Si falta algo, agrégalo. Luego genera el cliente de Prisma.
```

### **Después de que el agente completa**:
```
✅ Step 1.1 completed: Prisma schema reviewed and updated.

**Step 1.2: Configure Environment Variables**

@backend-architect Crea un archivo .env.example con todas las variables de entorno necesarias según el Paso 1.2...
```

### **Después de completar una fase, sugiere commit**:
```
✅ Phase 1 completed: Architecture and Database setup done.

**Suggested Commit:**
@git-manager Create commit for Phase 1 completion:
- Message: "feat(phase-1): Complete Architecture and Database setup"
- Include: prisma/schema.prisma, types/, lib/validations/, .env.example
- Description: "Complete Phase 1 with Prisma schema, TypeScript types, Zod validation schemas, and environment configuration"
- Reference: BACKEND_DEVELOPMENT_GUIDE.md Phase 1, Steps 1.1-1.4

**Moving to Phase 2: Research Agent**

@research-agent Implementa los clientes de APIs oficiales según el Paso 2.1...
```

### **Continúa automáticamente hasta completar todo**

---

## 🎯 Ventajas del Project Manager

### **1. Automatización**
- ✅ No necesitas pedir cada paso manualmente
- ✅ El Project Manager sabe qué hacer y cuándo
- ✅ Sigue el plan sistemáticamente

### **2. Coordinación**
- ✅ Coordina múltiples agentes automáticamente
- ✅ Asegura que trabajen juntos correctamente
- ✅ Maneja dependencias entre tareas

### **3. Validación**
- ✅ Valida cada paso antes de continuar
- ✅ Asegura calidad del código
- ✅ Verifica que se cumplan los requisitos

### **4. Transparencia**
- ✅ Te reporta el progreso constantemente
- ✅ Te muestra qué está haciendo
- ✅ Te consulta cuando necesita ayuda

### **5. Gestión de Versiones**
- ✅ Sugiere commits después de cada fase
- ✅ Mantiene el proyecto organizado con commits descriptivos
- ✅ Usa @git-manager para crear commits apropiados
- ✅ Sigue formato de commits convencionales

---

## 📋 Comandos Útiles

### **Iniciar Desarrollo**
```
@project-manager Start development
```

### **Ver Estado**
```
@project-manager Status
```

### **Continuar**
```
@project-manager Continue
```

### **Pausar**
```
@project-manager Pause
```

### **Saltar Paso**
```
@project-manager Skip Step X.Y
```

### **Reiniciar Fase**
```
@project-manager Restart Phase X
```

### **Crear Commit Manualmente**
```
@project-manager Create commit for current progress
```

### **Ver Historial de Commits**
```
@project-manager Show commit history
```

---

## ✅ Resumen

**El Project Manager es tu "jefe de proyecto" automatizado**:
- Lee el plan
- Ejecuta paso a paso
- Coordina agentes
- Valida progreso
- Te reporta estado
- Te consulta cuando necesario

**Solo necesitas decirle**: `@project-manager Start development`

**Y él hará el resto automáticamente** 🚀

---

## ¿Cómo verificar que todo se cumple?

### Garantía al 100%

**No se puede garantizar al 100%** que un LLM siga instrucciones en cada invocación (hay variabilidad y límites de contexto). Lo que sí está hecho para **maximizar** que se cumpla:

1. **Regla fija** – `.cursor/rules/project-manager.md` incluye un bloque **"MANDATORY ON EVERY INVOCATION"** con el Agent Roster. Cursor aplica esta regla cuando el project-manager está en contexto.
2. **Prompt explícito** – En `.cursor/agents/project-manager/prompt.md` las primeras líneas son **"ON EVERY INVOCATION (MUST)"** con los 3 mandatos (usar roster, seguir plan, validar).
3. **Roster en dos sitios** – El mismo Agent Roster está en la regla y en el prompt, para que siempre esté disponible en contexto.

### Test rápido (5 segundos)

Cada vez que quieras comprobar que el Project Manager “ve” la configuración:

```
@project-manager Lista los agentes a los que puedes delegar y para qué usas cada uno.
```

Si responde con la lista de 15 agentes y su uso (backend-architect, database-specialist, research-agent, etc.), está usando el Agent Roster. Si no, prueba a reiniciar el chat o a mencionar de nuevo `@project-manager` con la misma pregunta.

### Si algo no se cumple

- **No delega al agente correcto**: Pídele explícitamente "Delega esto a @database-specialist" o "Usa el Agent Roster: esta tarea es de schema, ¿qué agente corresponde?".
- **Salta pasos**: "Sigue BACKEND_DEVELOPMENT_GUIDE.md paso a paso, no saltes. ¿En qué paso estamos?".
- **No valida**: "Valida el paso anterior antes de continuar. ¿Qué comprobaste?".

Con esto tienes **máxima probabilidad** de que cada invocación a @project-manager siga el plan y el roster, más un **test rápido** para verificarlo cuando quieras.
