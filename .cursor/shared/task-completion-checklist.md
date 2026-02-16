# Task Completion Checklist

Checklists de verificación para diferentes tipos de tareas.

---

## 📝 Code Implementation Tasks

### Before Marking Complete, Verify:

- [ ] **Code follows project standards**
  - Revisa `.cursor/shared/code-standards.md`
  - Sigue convenciones de TypeScript
  - Usa nombres descriptivos

- [ ] **TypeScript types are correct**
  - No `any` types (except where necessary)
  - Tipos explícitos en funciones públicas
  - Interfaces bien definidas

- [ ] **Error handling is implemented**
  - Try-catch donde sea necesario
  - Errores manejados apropiadamente
  - Mensajes de error user-friendly

- [ ] **Logging is added where needed**
  - Usa `logger` de `lib/utils/logger.ts`
  - Logs estructurados con contexto
  - Nivel apropiado (DEBUG, INFO, WARN, ERROR)

- [ ] **No linter errors**
  - Ejecuta `npm run lint` o equivalente
  - Corrige todos los errores
  - Sin warnings críticos

- [ ] **Files are in correct locations**
  - Sigue estructura de carpetas del proyecto
  - Nombres de archivos descriptivos
  - Organización lógica

---

## 🔌 API Endpoint Tasks

### Before Marking Complete, Verify:

- [ ] **Endpoint follows REST conventions**
  - GET para leer, POST para crear, PUT para actualizar, DELETE para eliminar
  - URLs descriptivas y consistentes
  - Métodos HTTP correctos

- [ ] **Input validation with Zod**
  - Schema Zod para request body
  - Validación de query parameters
  - Validación de path parameters

- [ ] **Error responses standardized**
  - Usa `createErrorResponse` de `types/api.ts`
  - Códigos de error apropiados (400, 401, 404, 429, 500)
  - Mensajes user-friendly (no exponer internos)

- [ ] **Rate limiting (if public endpoint)**
  - Implementado en endpoints públicos
  - Límites apropiados (ver Fase 11)
  - Headers de rate limit en respuesta

- [ ] **Authentication (if required)**
  - Verificación de usuario autenticado
  - Validación de permisos
  - Headers de autenticación manejados

- [ ] **Documentation updated**
  - Comentarios JSDoc en función
  - Descripción de parámetros
  - Ejemplos de request/response

---

## 🗄️ Database Tasks

### Before Marking Complete, Verify:

- [ ] **Schema changes are backward compatible**
  - No rompe datos existentes
  - Migraciones reversibles
  - Campos opcionales donde sea necesario

- [ ] **Migrations are created**
  - Migración Prisma creada
  - Nombre descriptivo de migración
  - Migración probada

- [ ] **Indexes are added where needed**
  - Índices en foreign keys
  - Índices en columnas frecuentemente consultadas
  - Índices compuestos si es necesario

- [ ] **Foreign keys are properly set**
  - Relaciones bien definidas
  - Cascade deletes configurado apropiadamente
  - Constraints de integridad

- [ ] **Prisma client regenerated**
  - Ejecutado `npx prisma generate`
  - Tipos TypeScript actualizados
  - Sin errores de tipos

---

## 🎨 Frontend Component Tasks

### Before Marking Complete, Verify:

- [ ] **Component follows design system**
  - Usa componentes de shadcn/ui
  - Sigue principios de diseño (Jony Ive minimalism)
  - Consistente con otros componentes

- [ ] **TypeScript types are correct**
  - Props tipadas correctamente
  - No `any` types
  - Tipos exportados si es necesario

- [ ] **Accessibility (WCAG 2.1 AA)**
  - Labels apropiados
  - Navegación por teclado
  - Screen reader friendly
  - Contraste de colores adecuado

- [ ] **Responsive design**
  - Funciona en mobile, tablet, desktop
  - Breakpoints apropiados
  - Layout adaptable

- [ ] **Error and loading states**
  - Estados de carga manejados
  - Errores mostrados apropiadamente
  - Empty states si aplica

---

## 🔒 Security Review Tasks

### Before Marking Complete, Verify:

- [ ] **Input validation**
  - Todos los inputs validados
  - Sanitización aplicada
  - Longitud máxima verificada

- [ ] **No sensitive data exposure**
  - API keys no en logs
  - Errores no exponen internos
  - Stack traces solo en desarrollo

- [ ] **Rate limiting**
  - Implementado en endpoints públicos
  - Límites apropiados
  - Headers de rate limit

- [ ] **Authentication/Authorization**
  - Endpoints protegidos
  - Permisos verificados
  - Sesiones validadas

- [ ] **SQL Injection prevention**
  - Usa Prisma (parameterized queries)
  - No raw SQL con user input
  - Validación de tipos

---

## 🧪 Testing Tasks

### Before Marking Complete, Verify:

- [ ] **Tests cover main scenarios**
  - Happy path
  - Error cases
  - Edge cases

- [ ] **Tests are passing**
  - Todos los tests pasan
  - Sin tests skipped (a menos que sea intencional)
  - Coverage apropiado

- [ ] **Tests are maintainable**
  - Nombres descriptivos
  - Arrange-Act-Assert pattern
  - Sin dependencias externas innecesarias

---

## 📚 Documentation Tasks

### Before Marking Complete, Verify:

- [ ] **Documentation is accurate**
  - Información actualizada
  - Ejemplos funcionan
  - Sin información obsoleta

- [ ] **Documentation is complete**
  - Cubre todos los aspectos relevantes
  - Incluye ejemplos
  - Explica decisiones importantes

- [ ] **Documentation is accessible**
  - Bien organizada
  - Fácil de encontrar
  - Formato consistente

---

## 🔄 Integration Tasks

### Before Marking Complete, Verify:

- [ ] **Frontend-Backend integration works**
  - API calls funcionan
  - Errores manejados
  - Loading states implementados

- [ ] **Error handling is consistent**
  - Errores mostrados apropiadamente
  - Mensajes user-friendly
  - Logging en backend

- [ ] **Data flow is correct**
  - Datos se pasan correctamente
  - Tipos coinciden
  - Validación en ambos lados

---

## ✅ General Checklist (All Tasks)

- [ ] **Task meets requirements**
  - Revisa el plan original
  - Verifica que se cumplieron todos los requisitos
  - No hay funcionalidad faltante

- [ ] **Code is reviewed**
  - Auto-revisión realizada
  - Errores comunes verificados
  - Buenas prácticas aplicadas

- [ ] **No breaking changes (unless intentional)**
  - No rompe funcionalidad existente
  - Compatible con código actual
  - Migraciones si es necesario

- [ ] **Ready for next step**
  - Dependencias resueltas
  - Output usable por siguiente paso
  - Documentación actualizada

---

## 📋 Usage

Antes de marcar una tarea como completa, revisa el checklist apropiado y verifica cada ítem.

Si algún ítem no aplica, márcalo como N/A y explica por qué.

Si hay ítems sin verificar, la tarea NO está completa.
