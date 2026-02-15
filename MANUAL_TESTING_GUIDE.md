# 🧪 Guía de Pruebas Funcionales Manuales - Cyb3rChallenge

Esta guía proporciona una lista completa de pruebas funcionales para realizar como usuario, validando todas las funcionalidades del MVP.

---

## 📋 Pre-requisitos

Antes de comenzar las pruebas, asegúrate de:

1. ✅ Tener todas las variables de entorno configuradas (ver `ENV_VARIABLES_SUMMARY.md`)
2. ✅ Base de datos migrada (`npx prisma db push`)
3. ✅ Servidor de desarrollo corriendo (`pnpm dev`)
4. ✅ Backend validado (`pnpm run validate-backend`)

---

## 🎯 1. Pruebas de Generación de Challenge

### 1.1. Generación Básica de Challenge

**Objetivo**: Verificar que se puede generar un challenge completo desde cero.

**Pasos**:
1. Abre la aplicación en el navegador
2. En la página principal, localiza el chat de creación de challenge
3. Ingresa un prompt simple: *"Quiero un challenge sobre vulnerabilidades IAM en AWS"*
4. Responde las preguntas del asistente:
   - Tema: "AWS IAM"
   - Enfoque: "Vulnerabilidades"
   - Audiencia: "Intermedio"
   - Cantidad de preguntas: 5
   - Incluir comandos: Sí
   - Modo War Room: Sí
5. Confirma la generación

**Resultado Esperado**:
- ✅ El sistema genera un challenge completo
- ✅ El challenge tiene título, escenario y preguntas
- ✅ Las preguntas incluyen opciones múltiples y comandos
- ✅ Se muestra un resumen con explicaciones

**Criterios de Éxito**:
- Challenge generado en < 60 segundos
- Todas las preguntas tienen respuestas correctas
- Explicaciones están presentes
- Fuentes de research están incluidas

---

### 1.2. Generación con Parámetros Específicos

**Objetivo**: Verificar que se pueden especificar parámetros detallados.

**Pasos**:
1. Inicia un nuevo challenge
2. Especifica parámetros muy específicos:
   - Tema: "Okta SSO integrado con AWS"
   - Enfoque: "Troubleshooting"
   - Audiencia: "Avanzado"
   - Cantidad: 7 preguntas
   - Incluir comandos: Sí
3. Confirma

**Resultado Esperado**:
- ✅ El challenge refleja los parámetros específicos
- ✅ El nivel de dificultad es apropiado para "Avanzado"
- ✅ Las preguntas están enfocadas en troubleshooting
- ✅ Incluye comandos relevantes a Okta y AWS

---

### 1.3. Generación con Tema Actualizado

**Objetivo**: Verificar que el sistema incorpora información reciente.

**Pasos**:
1. Genera un challenge sobre: *"Últimas vulnerabilidades de Okta reportadas en 2024"*
2. Revisa las fuentes de research incluidas
3. Verifica que las CVEs mencionadas sean recientes

**Resultado Esperado**:
- ✅ El challenge menciona vulnerabilidades recientes (últimos 6-12 meses)
- ✅ Incluye CVEs actuales
- ✅ Las fuentes de research son recientes
- ✅ El escenario refleja amenazas actuales

---

## 🎯 2. Pruebas del Chat Orchestrator

### 2.1. Flujo Conversacional Completo

**Objetivo**: Verificar que el chat guía al usuario paso a paso.

**Pasos**:
1. Inicia una nueva conversación
2. Observa el mensaje de bienvenida
3. Responde cada pregunta del asistente:
   - Tema del challenge
   - Área de enfoque
   - Nivel de audiencia
   - Formato deseado
   - Modo War Room
4. Confirma todos los parámetros

**Resultado Esperado**:
- ✅ El chat hace preguntas claras y relevantes
- ✅ Las transiciones entre stages son fluidas
- ✅ El sistema recuerda respuestas anteriores
- ✅ Se puede volver atrás si es necesario

---

### 2.2. Persistencia de Sesión

**Objetivo**: Verificar que la sesión se guarda correctamente.

**Pasos**:
1. Inicia una conversación
2. Completa hasta el stage "focus"
3. Cierra el navegador
4. Abre nuevamente y recupera la sesión (usando sessionId)

**Resultado Esperado**:
- ✅ La sesión se recupera correctamente
- ✅ Todos los parámetros recolectados están presentes
- ✅ El historial de mensajes se mantiene
- ✅ Se puede continuar desde donde se dejó

---

### 2.3. Manejo de Sesiones Expiradas

**Objetivo**: Verificar que las sesiones expiradas se manejan correctamente.

**Pasos**:
1. Crea una sesión
2. Espera más de 1 hora (o modifica `expiresAt` en la DB)
3. Intenta recuperar la sesión

**Resultado Esperado**:
- ✅ La sesión expirada retorna error apropiado
- ✅ Se puede iniciar una nueva sesión
- ✅ No hay errores en el servidor

---

## 🎯 3. Pruebas de Research Agent

### 3.1. Research con Múltiples Fuentes

**Objetivo**: Verificar que el Research Agent consulta todas las fuentes.

**Pasos**:
1. Genera un challenge sobre un tema específico (ej: "AWS IAM")
2. Revisa los logs del servidor durante la generación
3. Verifica las fuentes de research en el challenge generado

**Resultado Esperado**:
- ✅ Se consultan múltiples fuentes (NVD, RSS, OWASP, etc.)
- ✅ Los resultados se agregan correctamente
- ✅ Las fuentes están validadas y scoreadas
- ✅ El challenge incluye referencias a las fuentes

---

### 3.2. Cache de Research

**Objetivo**: Verificar que el cache funciona correctamente.

**Pasos**:
1. Genera un challenge sobre "AWS IAM"
2. Espera a que termine
3. Genera otro challenge sobre el mismo tema inmediatamente
4. Compara los tiempos de generación

**Resultado Esperado**:
- ✅ El segundo challenge se genera más rápido
- ✅ Se reutiliza información del cache
- ✅ No se hacen llamadas redundantes a APIs
- ✅ La información sigue siendo relevante

---

### 3.3. Manejo de Errores en Research

**Objetivo**: Verificar que si una fuente falla, el proceso continúa.

**Pasos**:
1. Desactiva temporalmente el acceso a una fuente (ej: NVD API)
2. Genera un challenge
3. Verifica que el challenge se genera de todas formas

**Resultado Esperado**:
- ✅ El challenge se genera aunque una fuente falle
- ✅ Se muestran advertencias apropiadas
- ✅ Las otras fuentes siguen funcionando
- ✅ No hay errores críticos

---

## 🎯 4. Pruebas de API Routes

### 4.1. POST /api/challenges/generate

**Objetivo**: Verificar que se puede iniciar la generación vía API.

**Pasos**:
1. Usa Postman o curl para hacer una petición POST:
```bash
curl -X POST http://localhost:3000/api/challenges/generate \
  -H "Content-Type: application/json" \
  -H "x-user-id: test-user-123" \
  -d '{
    "topic": "AWS IAM",
    "focus": "vulnerabilities",
    "audience": "mid",
    "questionCount": 5,
    "includeCommands": true,
    "warRoomMode": true
  }'
```

**Resultado Esperado**:
- ✅ Retorna `202 Accepted`
- ✅ Incluye `sessionId` en la respuesta
- ✅ La generación comienza en background
- ✅ No hay errores en el servidor

---

### 4.2. GET /api/challenges/generate/[sessionId]

**Objetivo**: Verificar que se puede consultar el estado de generación.

**Pasos**:
1. Inicia una generación (usando 4.1)
2. Obtén el `sessionId` de la respuesta
3. Consulta el estado:
```bash
curl http://localhost:3000/api/challenges/generate/[SESSION_ID] \
  -H "x-user-id: test-user-123"
```

**Resultado Esperado**:
- ✅ Retorna el estado actual (`pending`, `researching`, `generating`, `completed`)
- ✅ Si está `completed`, incluye preview del challenge
- ✅ Si está en progreso, muestra porcentaje de avance
- ✅ Maneja correctamente estados de error

---

### 4.3. POST /api/challenges/generate/[sessionId]/regenerate

**Objetivo**: Verificar que se puede regenerar un challenge con modificaciones.

**Pasos**:
1. Genera un challenge (usando 4.1)
2. Espera a que termine
3. Regenera con modificaciones:
```bash
curl -X POST http://localhost:3000/api/challenges/generate/[SESSION_ID]/regenerate \
  -H "Content-Type: application/json" \
  -H "x-user-id: test-user-123" \
  -d '{
    "modifications": "Quiero más preguntas sobre comandos AWS CLI"
  }'
```

**Resultado Esperado**:
- ✅ El challenge se regenera con las modificaciones
- ✅ Se mantienen los parámetros originales
- ✅ Las modificaciones se aplican correctamente
- ✅ El nuevo challenge es diferente al anterior

---

### 4.4. POST /api/challenges

**Objetivo**: Verificar que se puede guardar un challenge.

**Pasos**:
1. Genera un challenge completo
2. Guárdalo:
```bash
curl -X POST http://localhost:3000/api/challenges \
  -H "Content-Type: application/json" \
  -H "x-user-id: test-user-123" \
  -d '{
    "title": "Test Challenge",
    "scenario": "Test scenario...",
    "questions": [...]
  }'
```

**Resultado Esperado**:
- ✅ Retorna `201 Created`
- ✅ Incluye el `id` del challenge guardado
- ✅ El challenge se guarda en la base de datos
- ✅ Se puede recuperar después

---

### 4.5. GET /api/challenges

**Objetivo**: Verificar que se pueden listar challenges guardados.

**Pasos**:
1. Guarda varios challenges (usando 4.4)
2. Lista todos los challenges:
```bash
curl http://localhost:3000/api/challenges \
  -H "x-user-id: test-user-123"
```

**Resultado Esperado**:
- ✅ Retorna lista de challenges
- ✅ Solo muestra challenges del usuario (si aplica)
- ✅ Incluye metadatos (título, fecha de creación, etc.)
- ✅ Paginación funciona correctamente

---

### 4.6. GET /api/challenges/[id]

**Objetivo**: Verificar que se puede obtener un challenge específico.

**Pasos**:
1. Guarda un challenge (usando 4.4)
2. Obtén el challenge por ID:
```bash
curl http://localhost:3000/api/challenges/[CHALLENGE_ID] \
  -H "x-user-id: test-user-123"
```

**Resultado Esperado**:
- ✅ Retorna el challenge completo
- ✅ Incluye todas las preguntas y opciones
- ✅ Maneja correctamente challenges no encontrados
- ✅ Verifica autorización (solo el creador puede verlo)

---

### 4.7. PUT /api/challenges/[id]

**Objetivo**: Verificar que se puede actualizar un challenge.

**Pasos**:
1. Guarda un challenge (usando 4.4)
2. Actualízalo:
```bash
curl -X PUT http://localhost:3000/api/challenges/[CHALLENGE_ID] \
  -H "Content-Type: application/json" \
  -H "x-user-id: test-user-123" \
  -d '{
    "title": "Updated Title",
    "scenario": "Updated scenario..."
  }'
```

**Resultado Esperado**:
- ✅ Retorna `200 OK`
- ✅ El challenge se actualiza en la base de datos
- ✅ Solo el creador puede actualizarlo
- ✅ Los campos no enviados se mantienen

---

### 4.8. DELETE /api/challenges/[id]

**Objetivo**: Verificar que se puede eliminar un challenge.

**Pasos**:
1. Guarda un challenge (usando 4.4)
2. Elimínalo:
```bash
curl -X DELETE http://localhost:3000/api/challenges/[CHALLENGE_ID] \
  -H "x-user-id: test-user-123"
```

**Resultado Esperado**:
- ✅ Retorna `200 OK` o `204 No Content`
- ✅ El challenge se elimina de la base de datos
- ✅ Solo el creador puede eliminarlo
- ✅ Maneja correctamente challenges no encontrados

---

## 🎯 5. Pruebas de Validación y Manejo de Errores

### 5.1. Validación de Parámetros

**Objetivo**: Verificar que se validan los parámetros requeridos.

**Pasos**:
1. Intenta generar un challenge sin `topic`:
```bash
curl -X POST http://localhost:3000/api/challenges/generate \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Resultado Esperado**:
- ✅ Retorna `400 Bad Request`
- ✅ Incluye mensaje de error claro
- ✅ Indica qué parámetros faltan

---

### 5.2. Manejo de Errores de LLM

**Objetivo**: Verificar que se manejan errores de proveedores LLM.

**Pasos**:
1. Desactiva temporalmente las API keys de OpenAI y Anthropic
2. Intenta generar un challenge

**Resultado Esperado**:
- ✅ Retorna error apropiado
- ✅ No hay crashes en el servidor
- ✅ El mensaje de error es claro para el usuario

---

### 5.3. Manejo de Errores de Base de Datos

**Objetivo**: Verificar que se manejan errores de conexión a DB.

**Pasos**:
1. Desactiva temporalmente la conexión a Supabase
2. Intenta realizar cualquier operación (generar, guardar, etc.)

**Resultado Esperado**:
- ✅ Retorna error apropiado
- ✅ No hay crashes en el servidor
- ✅ El mensaje de error es claro

---

## 🎯 6. Pruebas de Performance

### 6.1. Tiempo de Generación

**Objetivo**: Verificar que la generación es razonablemente rápida.

**Pasos**:
1. Genera un challenge con 5 preguntas
2. Mide el tiempo total de generación
3. Genera un challenge con 10 preguntas
4. Compara los tiempos

**Resultado Esperado**:
- ✅ Challenge de 5 preguntas: < 60 segundos
- ✅ Challenge de 10 preguntas: < 120 segundos
- ✅ El tiempo aumenta proporcionalmente

---

### 6.2. Concurrent Generations

**Objetivo**: Verificar que se pueden generar múltiples challenges simultáneamente.

**Pasos**:
1. Inicia 3 generaciones simultáneas (desde diferentes navegadores/sesiones)
2. Verifica que todas completan correctamente

**Resultado Esperado**:
- ✅ Todas las generaciones completan
- ✅ No hay interferencia entre sesiones
- ✅ Los resultados son independientes

---

## 🎯 7. Pruebas de Edge Cases

### 7.1. Tema Muy Específico

**Objetivo**: Verificar que funciona con temas muy específicos.

**Pasos**:
1. Genera un challenge sobre: *"Vulnerabilidades de privilege escalation en AWS IAM usando políticas mal configuradas con condiciones basadas en IP en regiones específicas"*

**Resultado Esperado**:
- ✅ El challenge se genera correctamente
- ✅ El contenido es relevante al tema específico
- ✅ No hay errores

---

### 7.2. Tema Muy Genérico

**Objetivo**: Verificar que funciona con temas genéricos.

**Pasos**:
1. Genera un challenge sobre: *"Ciberseguridad"*

**Resultado Esperado**:
- ✅ El challenge se genera correctamente
- ✅ El contenido es apropiado para un tema genérico
- ✅ No hay errores

---

### 7.3. Caracteres Especiales

**Objetivo**: Verificar que se manejan caracteres especiales correctamente.

**Pasos**:
1. Genera un challenge con tema: *"Vulnerabilidades en APIs REST con OAuth 2.0 & JWT tokens"*

**Resultado Esperado**:
- ✅ El challenge se genera correctamente
- ✅ Los caracteres especiales se manejan apropiadamente
- ✅ No hay errores de encoding

---

## 📊 Checklist de Pruebas

Usa este checklist para asegurarte de que todas las pruebas se completaron:

### Generación de Challenge
- [ ] Generación básica funciona
- [ ] Parámetros específicos se aplican
- [ ] Información actualizada se incluye
- [ ] Tiempos de generación son razonables

### Chat Orchestrator
- [ ] Flujo conversacional completo
- [ ] Persistencia de sesión
- [ ] Manejo de sesiones expiradas

### Research Agent
- [ ] Múltiples fuentes se consultan
- [ ] Cache funciona correctamente
- [ ] Errores se manejan gracefully

### API Routes
- [ ] POST /api/challenges/generate
- [ ] GET /api/challenges/generate/[sessionId]
- [ ] POST /api/challenges/generate/[sessionId]/regenerate
- [ ] POST /api/challenges
- [ ] GET /api/challenges
- [ ] GET /api/challenges/[id]
- [ ] PUT /api/challenges/[id]
- [ ] DELETE /api/challenges/[id]

### Validación y Errores
- [ ] Validación de parámetros
- [ ] Manejo de errores de LLM
- [ ] Manejo de errores de DB

### Performance
- [ ] Tiempos de generación aceptables
- [ ] Generaciones concurrentes funcionan

### Edge Cases
- [ ] Temas muy específicos
- [ ] Temas muy genéricos
- [ ] Caracteres especiales

---

## 🐛 Reporte de Bugs

Si encuentras algún problema durante las pruebas, documenta:

1. **Descripción**: Qué estabas haciendo cuando ocurrió
2. **Pasos para reproducir**: Lista exacta de pasos
3. **Resultado esperado**: Qué debería haber pasado
4. **Resultado actual**: Qué pasó realmente
5. **Logs**: Cualquier error en consola o servidor
6. **Screenshots**: Si aplica

---

## ✅ Criterios de Aceptación

Un challenge se considera **exitoso** si:

- ✅ Se genera en tiempo razonable (< 60s para 5 preguntas)
- ✅ Tiene título, escenario y preguntas válidas
- ✅ Todas las preguntas tienen respuestas correctas
- ✅ Incluye explicaciones educativas
- ✅ Incluye fuentes de research
- ✅ El contenido es relevante al tema solicitado
- ✅ No hay errores en el servidor
- ✅ Se puede guardar y recuperar correctamente

---

## 📚 Recursos Adicionales

- `TESTING_SUMMARY.md` - Resumen de tests automatizados
- `ENV_VARIABLES_SUMMARY.md` - Variables de entorno necesarias
- `BACKEND_DEVELOPMENT_GUIDE.md` - Guía de desarrollo completa
