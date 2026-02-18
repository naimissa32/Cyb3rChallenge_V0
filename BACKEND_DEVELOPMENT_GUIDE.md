# Guía de Desarrollo MVP - Cyb3rChallenge

## 🎯 Objetivo Principal

**Crear challenges de ciberseguridad de forma optimizada y eficiente para usuarios.**

Esta guía está enfocada **SOLO en lo necesario para MVP**: un producto funcional que permita a los usuarios crear challenges de forma rápida, segura y eficiente.

---

## 📋 Tabla de Contenidos

1. [Estado Actual: ¿Qué Funciona?](#-estado-actual-qué-funciona)
2. [MVP Pendiente: ¿Qué Falta?](#-mvp-pendiente-qué-falta)
3. [Plan de Ejecución MVP (Paso a Paso)](#-plan-de-ejecución-mvp-paso-a-paso)
4. [POST-MVP: Mejoras Futuras](#️-post-mvp-mejoras-futuras)
5. [Referencia Técnica: Fases Completadas](#-referencia-técnica-fases-completadas)

---

## ✅ Estado Actual: ¿Qué Funciona?

### **Funcionalidad Core: Crear Challenges** ✅ COMPLETO

| Componente | Estado | Descripción |
|------------|--------|-------------|
| **Chat Conversacional** | ✅ Funcional | Usuario puede crear challenge mediante chat |
| **Research Agent** | ✅ Funcional | Consulta NVD, CISA, GitHub, MITRE, RSS |
| **Generación con LLM** | ✅ Funcional | Genera challenges usando Anthropic/OpenAI |
| **Guardado en BD** | ✅ Funcional | Challenges se guardan en Supabase PostgreSQL |
| **Frontend Integrado** | ✅ Funcional | UI conectada con backend, progreso en tiempo real |
| **Seguridad Básica** | ✅ Funcional | Rate limiting, input sanitization, timeouts |

### **Vistas Existentes**

| Vista | Ruta | Estado | Backend |
|-------|------|--------|---------|
| **Landing** | `/` | ✅ Completa | No requiere |
| **Crear Challenge** | `/create-challenge` | ✅ **FUNCIONAL** | ✅ Conectado |
| **Lista Challenges** | `/challenges` | ⚠️ Mock data | ⚠️ API existe, falta conectar |
| **Detalle Challenge** | `/challenges/[id]` | ⚠️ Mock data | ⚠️ API existe, falta conectar |
| **Lobby** | `/game/lobby/[sessionId]` | ⚠️ Mock data | ⚠️ Verificar |
| **Gameplay** | `/game/play/[sessionId]` | ⚠️ Mock data | ⚠️ Verificar |
| **Resultados** | `/results/[sessionId]` | ⚠️ Mock data | ⚠️ Verificar |

### **Seguridad Implementada** ✅

- ✅ **Rate Limiting**: 5 challenges/hora por IP/usuario
- ✅ **Input Sanitization**: Previene XSS e inyección en prompts
- ✅ **Timeouts**: Research (30s), LLM (60s), APIs externas (10s)

---

## 🎯 MVP Pendiente: ¿Qué Falta?

**Enfoque**: Solo lo esencial para que usuarios puedan crear y gestionar challenges.

### **MVP 1: Autenticación de Usuarios** 🔴 CRÍTICO

**Objetivo**: Identificar usuarios y asociar challenges a usuarios.

**Tareas**:
1. Configurar Supabase Auth (1-2h)
2. Crear páginas Login/Signup (2-3h)
3. Proteger endpoints y asociar challenges a userId (1-2h)

**Tiempo total**: 4-7 horas

---

### **MVP 2: Conectar Vistas Existentes** 🟡 ALTA PRIORIDAD

**Objetivo**: Permitir ver y gestionar challenges creados.

**Tareas**:
1. Conectar `ChallengesLibrary` con `/api/challenges` (30min)
2. Conectar `ChallengeDetail` con `/api/challenges/[id]` (1-2h)
3. Verificar componentes de juego (1-2h) - *Solo si es crítico para MVP*

**Tiempo total**: 2.5-4.5 horas

---

### **MVP 3: Optimizaciones Esenciales** 🟡 ALTA PRIORIDAD

**Objetivo**: Reducir tiempo de generación de ~43s a ~30s.

**Tareas**:
1. Eliminar llamadas duplicadas a APIs (2-3h)
   - Processing agents re-consultan NVD/MITRE que ya se consultaron
   - Impacto: -5-15s por challenge
2. Optimizar guardado en BD (1-2h)
   - Usar batch inserts para questions/options
   - Impacto: -6-7s por challenge

**Tiempo total**: 3-5 horas

---

### **MVP 4: Páginas Legales** 🟢 MEDIA PRIORIDAD

**Objetivo**: Cumplir requisitos legales básicos.

**Tareas**:
1. Crear `/legal/terms` (1h)
2. Crear `/legal/privacy` (1h)
3. Agregar links en footer (30min)

**Tiempo total**: 2.5 horas

---

## 📋 Plan de Ejecución MVP (Paso a Paso)

### **Día 1: Autenticación** (4-7 horas)

**Objetivo**: Usuarios pueden registrarse, iniciar sesión, y sus challenges se asocian a su cuenta.

**Pasos**:
1. **Configurar Supabase Auth** (1-2h)
   ```
   @backend-architect Configura Supabase Auth:
   - Instala @supabase/supabase-js
   - Crea lib/supabase/client.ts
   - Configura variables de entorno
   ```

2. **Crear Páginas de Autenticación** (2-3h)
   ```
   @view-builder Crea páginas de autenticación:
   - app/login/page.tsx
   - app/signup/page.tsx
   - Componentes de formulario con validación
   ```

3. **Proteger Endpoints** (1-2h)
   ```
   @backend-architect Protege endpoints:
   - Crea lib/middleware/auth.ts
   - Protege /api/conversation y /api/challenges
   - Asocia challenges a userId al crear
   ```

**Resultado**: Usuarios autenticados, challenges asociados a cuentas.

---

### **Día 2 - Mañana: Conectar Vistas** (2.5-4.5 horas)

**Objetivo**: Usuarios pueden ver y gestionar sus challenges.

**Pasos**:
1. **Conectar ChallengesLibrary** (30min)
   ```
   @view-builder Conecta ChallengesLibrary con backend:
   - Reemplaza MOCK_CHALLENGES con fetch('/api/challenges')
   - Agrega loading states y error handling
   ```

2. **Conectar ChallengeDetail** (1-2h)
   ```
   @view-builder Conecta ChallengeDetail con backend:
   - Reemplaza MOCK_CHALLENGE con fetch(`/api/challenges/${id}`)
   - Implementa edición y guardado
   ```

3. **Verificar Game Components** (1-2h) - *Opcional si no es crítico*
   ```
   @view-builder Verifica si GameLobby, GameplayView, ResultsView necesitan backend.
   Si no es crítico para MVP, puede esperar.
   ```

**Resultado**: Usuarios pueden ver y editar sus challenges.

---

### **Día 2 - Tarde: Optimizaciones** (3-5 horas)

**Objetivo**: Reducir tiempo de generación a ~30s.

**Pasos**:
1. **Eliminar Llamadas Duplicadas** (2-3h)
   ```
   @backend-architect Optimiza processing agents:
   - Modifica vulnerability-extractor para recibir datos ya obtenidos de NVD
   - Modifica attack-structure-analyzer para recibir datos ya obtenidos de MITRE
   - Actualiza research-agent.ts para pasar datos en lugar de re-consultar
   ```

2. **Optimizar Database Save** (1-2h)
   ```
   @database-specialist Optimiza guardado:
   - Usa batch inserts con createMany para questions
   - Usa batch inserts con createMany para options
   - Usa transacciones explícitas
   ```

**Resultado**: Tiempo de generación reducido de ~43s a ~30s.

---

### **Día 3: Legal y Testing** (2.5-3 horas)

**Objetivo**: Cumplir requisitos legales y verificar que todo funciona.

**Pasos**:
1. **Páginas Legales** (2.5h)
   ```
   @view-builder Crea páginas legales:
   - app/legal/terms/page.tsx
   - app/legal/privacy/page.tsx
   - Agrega links en footer
   ```

2. **Testing Final** (30min)
   - Probar flujo completo: crear challenge → ver → editar
   - Verificar autenticación funciona
   - Verificar optimizaciones funcionan

**Resultado**: Producto listo para lanzamiento.

---

## 📊 Resumen Ejecutivo: MVP

### **Trabajo Restante**: 12-20 horas (1.5-2.5 días)

| # | Tarea | Tiempo | Prioridad | Estado |
|---|-------|--------|-----------|--------|
| **1** | Autenticación (Login/Signup/Auth) | 4-7h | 🔴 Crítica | ⏳ Pendiente |
| **2** | Conectar Vistas (Lista/Detalle) | 2.5-4.5h | 🟡 Alta | ⏳ Pendiente |
| **3** | Optimizaciones (Duplicados + DB) | 3-5h | 🟡 Alta | ⏳ Pendiente |
| **4** | Páginas Legales (Terms/Privacy) | 2.5h | 🟢 Media | ⏳ Pendiente |

### **Recomendación de Ejecución**

**Opción A: Secuencial (Recomendado)**
- Día 1: Autenticación (4-7h)
- Día 2: Conectar Vistas (2.5-4.5h) + Optimizaciones (3-5h)
- Día 3: Legal (2.5h) + Testing (30min)

**Opción B: Paralelo (Si hay múltiples desarrolladores)**
- Dev 1: Autenticación
- Dev 2: Conectar Vistas
- Dev 3: Optimizaciones

---

## 🚀 POST-MVP: Mejoras Futuras

**Estas mejoras NO son necesarias para MVP**, pero pueden implementarse después del lanzamiento:

### **Post-MVP 1: Gestión Avanzada de Challenges**
- Página "Mis Challenges" con filtros avanzados
- Compartir challenges con links/PINs
- Duplicar challenges
- Estadísticas de uso

### **Post-MVP 2: Optimizaciones Avanzadas**
- Cache agresivo de challenges similares
- Reducir tamaño de prompts LLM
- Database centralizada para research (en lugar de APIs en tiempo real)

### **Post-MVP 3: Funcionalidades de Juego**
- Implementar gameplay completo (si no está en MVP)
- Leaderboards persistentes
- Modo multijugador en tiempo real

### **Post-MVP 4: Monitoreo y Analytics**
- Métricas de performance
- Analytics de uso
- Health checks avanzados

---

## 📚 Referencia Técnica: Fases Completadas

### **Fase 1: Arquitectura y Base de Datos** ✅
- Schema de Prisma completo
- Variables de entorno configuradas
- Tipos TypeScript creados
- Schemas Zod de validación

### **Fase 2: Research Agent** ✅
- Clientes de APIs oficiales (NVD, CISA, GitHub, MITRE)
- Parser de RSS feeds
- Research Agent principal
- Sistema de cache básico

### **Fase 3: Agentes de Procesamiento** ✅
- Vulnerability Extractor
- Attack Structure Analyzer
- Resolution Extractor
- Context Enricher
- Information Validator

### **Fase 4: AI/LLM Specialist** ✅
- Cliente OpenAI
- Cliente Anthropic
- Prompt Builder
- Response Parser
- AI/LLM Specialist principal

### **Fase 5: Chat Orchestrator** ✅
- State Management
- Flujo conversacional
- Coordinación con otros agentes

### **Fase 6: API Routes** ✅
- POST /api/challenges/generate
- GET /api/challenges/generate/[sessionId]
- POST /api/challenges (guardar)
- GET /api/challenges (listar)
- GET /api/challenges/[id] (obtener)
- PUT /api/challenges/[id] (actualizar)
- DELETE /api/challenges/[id] (eliminar)

### **Fase 7: Testing y Validación** ✅
- Tests unitarios básicos
- Scripts de validación
- Validación de flujo completo

### **Fase 8: Integración Frontend-Backend** ✅
- ChallengeChat conectado con API
- Polling de estado implementado
- Challenge generado se muestra correctamente
- Manejo de errores robusto

### **Fase 9: Seguridad Crítica** ✅
- Rate Limiting implementado
- Input Sanitization implementado
- Timeouts implementados

---

## 🎓 Cómo Usar Esta Guía

1. **Revisa "Estado Actual"**: Entiende qué ya funciona
2. **Revisa "MVP Pendiente"**: Identifica qué falta
3. **Sigue "Plan de Ejecución"**: Ejecuta paso a paso
4. **Ignora "POST-MVP"**: Por ahora, enfócate solo en MVP

---

## 📝 Notas Importantes

- **Objetivo Principal**: Crear challenges de forma optimizada y eficiente
- **Enfoque MVP**: Solo lo esencial para que el producto funcione
- **Seguridad**: Ya implementada (rate limiting, sanitization, timeouts)
- **Optimizaciones**: Prioridad alta para mejorar experiencia de usuario

---

**¡Con esta guía puedes completar el MVP paso a paso!**
