# 🧪 Guía de Testing Funcional - Cyb3rChallenge MVP

**Fecha**: 2025-01-XX  
**Versión**: MVP v1.0  
**Objetivo**: Verificar que todas las funcionalidades implementadas funcionan correctamente

---

## 📋 Índice

1. [Autenticación](#1-autenticación)
2. [Creación de Challenges](#2-creación-de-challenges)
3. [Gestión de Challenges](#3-gestión-de-challenges)
4. [Compartir Challenges](#4-compartir-challenges)
5. [Game Sessions](#5-game-sessions)
6. [Gameplay](#6-gameplay)
7. [Resultados y Leaderboard](#7-resultados-y-leaderboard)
8. [Seguridad](#8-seguridad)
9. [Páginas Legales](#9-páginas-legales)
10. [Flujo Completo End-to-End](#10-flujo-completo-end-to-end)

---

## 1. Autenticación

### 1.1 Registro de Usuario

**Objetivo**: Verificar que un nuevo usuario puede registrarse

**Pasos**:
1. Navegar a `/signup`
2. Ingresar email válido (ej: `test@example.com`)
3. Ingresar contraseña (mínimo 6 caracteres)
4. Confirmar contraseña
5. Hacer clic en "Sign Up"

**Resultado Esperado**:
- ✅ Usuario se registra exitosamente
- ✅ Redirección automática a la página principal
- ✅ Avatar del usuario aparece en la esquina superior derecha
- ✅ Usuario aparece en la base de datos (`auth.users` y `users`)

**Casos de Error a Probar**:
- ❌ Email ya registrado → Debe mostrar error
- ❌ Contraseña muy corta → Debe mostrar error de validación
- ❌ Contraseñas no coinciden → Debe mostrar error

---

### 1.2 Inicio de Sesión

**Objetivo**: Verificar que un usuario puede iniciar sesión

**Pasos**:
1. Navegar a `/login`
2. Ingresar email registrado
3. Ingresar contraseña correcta
4. Hacer clic en "Sign In"

**Resultado Esperado**:
- ✅ Usuario inicia sesión exitosamente
- ✅ Redirección automática a la página principal
- ✅ Avatar del usuario aparece inmediatamente (sin necesidad de recargar)
- ✅ Sesión persiste al recargar la página

**Casos de Error a Probar**:
- ❌ Email incorrecto → Debe mostrar error "Invalid credentials"
- ❌ Contraseña incorrecta → Debe mostrar error "Invalid credentials"
- ❌ Campos vacíos → Debe mostrar error de validación

---

### 1.3 Cerrar Sesión

**Objetivo**: Verificar que un usuario puede cerrar sesión

**Pasos**:
1. Estar autenticado
2. Hacer clic en el avatar del usuario (esquina superior derecha)
3. Hacer clic en "Logout" o "Sign Out"

**Resultado Esperado**:
- ✅ Sesión se cierra correctamente
- ✅ Redirección a la página de login o home
- ✅ Avatar desaparece
- ✅ No se puede acceder a rutas protegidas

---

## 2. Creación de Challenges

### 2.1 Crear Challenge desde Home

**Objetivo**: Verificar que un usuario autenticado puede crear un challenge

**Pasos**:
1. Iniciar sesión
2. En la página principal, encontrar el chat de creación de challenges
3. Escribir un prompt, por ejemplo:
   ```
   "Quiero crear un challenge sobre vulnerabilidades IAM en AWS y Okta para mi equipo de seguridad"
   ```
4. Hacer clic en "Generate Challenge" o enviar el mensaje
5. Responder las preguntas del agente IA (si las hay):
   - Cantidad de preguntas (default: 5)
   - Enfoque (técnico, troubleshooting, etc.)
   - Servicios específicos (si aplica)
6. Esperar a que se genere el challenge

**Resultado Esperado**:
- ✅ El agente IA hace preguntas relevantes
- ✅ Se muestra un indicador de progreso con steps:
  - "Recopilando información para el challenge"
  - "Revisando las fuentes"
  - "Diseñando el escenario"
  - "Generando preguntas"
- ✅ Challenge se genera exitosamente
- ✅ Se muestra vista previa del challenge con:
  - Título
  - Escenario
  - Lista de preguntas (mínimo 5)
  - Opciones para cada pregunta (si es multiple-choice)
  - Explicaciones para cada respuesta

---

### 2.2 Revisar y Editar Challenge Generado

**Objetivo**: Verificar que el usuario puede revisar y editar el challenge antes de guardarlo

**Pasos**:
1. Después de generar un challenge (paso 2.1)
2. Revisar el contenido generado:
   - Verificar que el escenario tiene sentido
   - Verificar que las preguntas son relevantes
   - Verificar que las respuestas correctas están marcadas
3. Hacer clic en "Editar" en cualquier sección (si está disponible)
4. Modificar algún texto (ej: cambiar el título)
5. Usar el chat de IA para pedir modificaciones:
   ```
   "Cambia la pregunta 3 para que sea más enfocada en troubleshooting"
   ```
6. Hacer clic en "Confirmar Challenge" o "Guardar"

**Resultado Esperado**:
- ✅ El challenge se puede editar
- ✅ La IA responde a solicitudes de modificación
- ✅ Los cambios se reflejan en la vista previa
- ✅ Al confirmar, el challenge se guarda en la base de datos
- ✅ Estado del challenge: `draft`

---

### 2.3 Regenerar Challenge

**Objetivo**: Verificar que el usuario puede regenerar un challenge si no está satisfecho

**Pasos**:
1. Después de generar un challenge
2. Hacer clic en "Regenerar" o usar el chat para pedir regeneración
3. Especificar qué cambiar (opcional)
4. Confirmar regeneración

**Resultado Esperado**:
- ✅ Se genera un nuevo challenge
- ✅ El challenge anterior se descarta
- ✅ El nuevo challenge tiene contenido diferente

---

## 3. Gestión de Challenges

### 3.1 Ver Lista de Challenges

**Objetivo**: Verificar que el usuario puede ver sus challenges guardados

**Pasos**:
1. Iniciar sesión
2. Navegar a `/challenges` o hacer clic en "My Challenges"
3. Ver la lista de challenges

**Resultado Esperado**:
- ✅ Se muestra lista de challenges del usuario
- ✅ Cada challenge muestra:
  - Título
  - Estado (draft, published, archived)
  - Fecha de creación
  - Número de preguntas
- ✅ Challenges ordenados por fecha (más recientes primero)
- ✅ Búsqueda funciona (si hay muchos challenges)

---

### 3.2 Ver Detalles de un Challenge

**Objetivo**: Verificar que el usuario puede ver los detalles completos de un challenge

**Pasos**:
1. Desde la lista de challenges (paso 3.1)
2. Hacer clic en un challenge
3. Ver la página de detalles

**Resultado Esperado**:
- ✅ Se muestra toda la información del challenge:
  - Título
  - Escenario completo
  - Todas las preguntas con opciones
  - Respuestas correctas (marcadas)
  - Explicaciones
  - Fuentes de información (si están disponibles)
- ✅ Botones de acción visibles:
  - Editar
  - Compartir
  - Eliminar
  - Crear Game Session

---

### 3.3 Editar Challenge Existente

**Objetivo**: Verificar que el usuario puede editar un challenge guardado

**Pasos**:
1. Desde la página de detalles (paso 3.2)
2. Hacer clic en "Editar"
3. Modificar algún campo (título, escenario, pregunta, etc.)
4. Usar el chat de IA para pedir cambios específicos
5. Hacer clic en "Guardar"

**Resultado Esperado**:
- ✅ Los cambios se guardan correctamente
- ✅ Se muestra mensaje de éxito
- ✅ La página se actualiza con los nuevos datos
- ✅ Los cambios persisten al recargar

---

### 3.4 Eliminar Challenge

**Objetivo**: Verificar que el usuario puede eliminar un challenge

**Pasos**:
1. Desde la página de detalles (paso 3.2)
2. Hacer clic en "Eliminar" o en el menú de opciones
3. Confirmar eliminación

**Resultado Esperado**:
- ✅ Se muestra confirmación antes de eliminar
- ✅ El challenge se elimina de la base de datos
- ✅ Redirección a la lista de challenges
- ✅ El challenge ya no aparece en la lista
- ✅ Se muestra mensaje de éxito

---

## 4. Compartir Challenges

### 4.1 Compartir Challenge desde Detalles

**Objetivo**: Verificar que el usuario puede compartir un challenge

**Pasos**:
1. Desde la página de detalles de un challenge (paso 3.2)
2. Hacer clic en el botón "Share" o "Compartir"
3. Copiar el link generado

**Resultado Esperado**:
- ✅ Se genera un link único: `/challenges/[id]/play`
- ✅ El link se copia al portapapeles
- ✅ Se muestra mensaje "Link copied to clipboard"
- ✅ El botón cambia temporalmente a "Copied!" con checkmark

---

### 4.2 Acceder a Challenge Compartido (Sin Autenticación)

**Objetivo**: Verificar que cualquier usuario puede acceder a un challenge compartido sin autenticarse

**Pasos**:
1. Abrir una ventana de incógnito o usar otro navegador
2. Pegar el link compartido (ej: `http://localhost:3000/challenges/abc123/play`)
3. Acceder al link

**Resultado Esperado**:
- ✅ La página carga sin requerir autenticación
- ✅ Se muestra información del challenge:
  - Título
  - Escenario
  - Número de preguntas
  - Tiempo estimado
- ✅ Botón "Start Challenge" visible
- ✅ Si el challenge está en `draft`, se muestra advertencia

---

### 4.3 Compartir desde Lista de Challenges

**Objetivo**: Verificar que se puede compartir desde la lista

**Pasos**:
1. Desde la lista de challenges (paso 3.1)
2. Hacer clic en el menú de opciones (⋮) de un challenge
3. Seleccionar "Share" o "Compartir"

**Resultado Esperado**:
- ✅ El link se copia al portapapeles
- ✅ Se muestra mensaje de confirmación

---

## 5. Game Sessions

### 5.1 Crear Game Session desde Challenge

**Objetivo**: Verificar que el usuario puede crear una sesión de juego desde un challenge

**Pasos**:
1. Desde la página de detalles de un challenge (paso 3.2)
2. Hacer clic en "Start Game" o "Crear Sesión de Juego"
3. Esperar a que se cree la sesión

**Resultado Esperado**:
- ✅ Se crea una sesión de juego
- ✅ Redirección automática a `/game/lobby/[sessionId]`
- ✅ Estado de la sesión: `lobby`
- ✅ Se muestra link de invitación
- ✅ El usuario creador es el "host"

---

### 5.2 Ver Lobby de Game Session

**Objetivo**: Verificar que el lobby muestra información correcta

**Pasos**:
1. Después de crear una sesión (paso 5.1)
2. Ver la página del lobby

**Resultado Esperado**:
- ✅ Se muestra información del challenge:
  - Título
  - Escenario
  - Número de preguntas
- ✅ Lista de jugadores (inicialmente solo el host)
- ✅ Link de invitación visible y copiable
- ✅ Botón "Start Game" visible (solo para el host)
- ✅ Botón "Start Game" deshabilitado si no hay jugadores

---

### 5.3 Unirse a Game Session (Jugador)

**Objetivo**: Verificar que otros usuarios pueden unirse a una sesión

**Pasos**:
1. Desde otra ventana/navegador (o dispositivo)
2. Acceder al link de invitación o a `/game/lobby/[sessionId]`
3. Ingresar un nombre de jugador (ej: "Player1")
4. Hacer clic en "Join Game"

**Resultado Esperado**:
- ✅ El jugador se une exitosamente
- ✅ El jugador aparece en la lista de jugadores (en tiempo real)
- ✅ El host ve al nuevo jugador aparecer automáticamente (Supabase Realtime)
- ✅ El jugador ve su nombre y score (0) en la lista
- ✅ Se muestra mensaje de éxito

**Casos de Error a Probar**:
- ❌ Nombre duplicado → Debe mostrar error
- ❌ Sesión ya iniciada → Debe mostrar error
- ❌ Nombre vacío → Debe mostrar error de validación

---

### 5.4 Iniciar Game Session

**Objetivo**: Verificar que el host puede iniciar el juego

**Pasos**:
1. Como host, tener al menos un jugador en el lobby
2. Hacer clic en "Start Game"

**Resultado Esperado**:
- ✅ El estado de la sesión cambia a `playing`
- ✅ Todos los jugadores son redirigidos automáticamente a `/game/play/[sessionId]`
- ✅ Se muestra la primera pregunta
- ✅ El host también puede ver el gameplay

---

## 6. Gameplay

### 6.1 Ver Primera Pregunta

**Objetivo**: Verificar que la primera pregunta se muestra correctamente

**Pasos**:
1. Después de iniciar el juego (paso 5.4)
2. Ver la pantalla de gameplay

**Resultado Esperado**:
- ✅ Panel izquierdo: Chat con el "Security Lead" mostrando contexto
- ✅ Panel derecho: Pregunta actual con:
  - Número de pregunta (ej: "Question 1 of 5")
  - Texto de la pregunta
  - Opciones (si es multiple-choice) o campo de texto (si es open-ended)
- ✅ Timer visible (si está habilitado)
- ✅ Score del jugador visible
- ✅ Botón "Submit Answer" visible

---

### 6.2 Responder Pregunta Multiple-Choice

**Objetivo**: Verificar que un jugador puede responder preguntas de opción múltiple

**Pasos**:
1. Ver una pregunta multiple-choice (paso 6.1)
2. Seleccionar una opción (hacer clic en el botón de la opción)
3. Hacer clic en "Submit Answer"

**Resultado Esperado**:
- ✅ La opción seleccionada se marca visualmente
- ✅ Al enviar, se muestra feedback inmediato:
  - ✅ "Correct!" si la respuesta es correcta
  - ❌ "Incorrect" si la respuesta es incorrecta
- ✅ Se muestran los puntos ganados
- ✅ El score del jugador se actualiza (si es correcta)
- ✅ Se muestra la explicación de la respuesta correcta
- ✅ El jugador no puede cambiar la respuesta después de enviar

---

### 6.3 Responder Pregunta Open-Ended

**Objetivo**: Verificar que un jugador puede responder preguntas de texto libre

**Pasos**:
1. Ver una pregunta open-ended
2. Escribir la respuesta en el campo de texto (ej: un comando CLI)
3. Hacer clic en "Submit Answer"

**Resultado Esperado**:
- ✅ La respuesta se valida correctamente
- ✅ Se aceptan variaciones válidas (ej: comandos con parámetros en diferente orden)
- ✅ Se muestra feedback de si es correcta o incorrecta
- ✅ Se muestran los puntos ganados
- ✅ Se muestra la explicación

---

### 6.4 Avanzar a Siguiente Pregunta

**Objetivo**: Verificar que el juego avanza a la siguiente pregunta

**Pasos**:
1. Después de responder una pregunta (paso 6.2 o 6.3)
2. Esperar a que todos los jugadores respondan (o que el host avance manualmente)
3. Ver la siguiente pregunta

**Resultado Esperado**:
- ✅ Todos los jugadores ven la siguiente pregunta simultáneamente (Realtime)
- ✅ El número de pregunta se actualiza
- ✅ El chat muestra un mensaje del sistema indicando la nueva pregunta
- ✅ El timer se reinicia (si está habilitado)
- ✅ Las respuestas anteriores se guardan

---

### 6.5 Ver Leaderboard Durante el Juego

**Objetivo**: Verificar que se puede ver el ranking durante el juego

**Pasos**:
1. Durante el gameplay, después de varias preguntas
2. Buscar sección de leaderboard o ranking

**Resultado Esperado**:
- ✅ Se muestra ranking parcial de jugadores
- ✅ Jugadores ordenados por score (mayor a menor)
- ✅ Se actualiza en tiempo real cuando otros jugadores responden (Realtime)

---

### 6.6 Finalizar Juego

**Objetivo**: Verificar que el juego termina correctamente después de todas las preguntas

**Pasos**:
1. Responder todas las preguntas del challenge
2. Ver la pantalla final

**Resultado Esperado**:
- ✅ Redirección automática a `/results/[sessionId]`
- ✅ Estado de la sesión cambia a `finished`
- ✅ Se muestra el leaderboard final

---

## 7. Resultados y Leaderboard

### 7.1 Ver Resultados Finales

**Objetivo**: Verificar que se muestran los resultados completos del juego

**Pasos**:
1. Después de finalizar el juego (paso 6.6)
2. Ver la página de resultados

**Resultado Esperado**:
- ✅ Se muestra información de la sesión:
  - Título del challenge
  - Fecha y hora de inicio/fin
  - Número total de preguntas
- ✅ Leaderboard completo con:
  - Posición (1º, 2º, 3º, etc.)
  - Nombre del jugador
  - Score total
  - Número de respuestas correctas
  - Precisión (porcentaje)
- ✅ Estadísticas generales:
  - Total de jugadores
  - Score promedio
  - Score más alto

---

### 7.2 Ver Detalles de Respuestas

**Objetivo**: Verificar que cada jugador puede ver sus respuestas detalladas

**Pasos**:
1. Desde la página de resultados (paso 7.1)
2. Buscar sección "Review Answers" o "Ver Respuestas"
3. Hacer clic para expandir

**Resultado Esperado**:
- ✅ Se muestra cada pregunta con:
  - La respuesta del jugador
  - Si fue correcta o incorrecta
  - La respuesta correcta
  - Explicación
  - Puntos ganados por esa pregunta

---

### 7.3 Compartir Resultados

**Objetivo**: Verificar que se pueden compartir los resultados

**Pasos**:
1. Desde la página de resultados (paso 7.1)
2. Hacer clic en "Share Results" o botón de compartir

**Resultado Esperado**:
- ✅ Se genera un link para compartir resultados
- ✅ El link se copia al portapapeles
- ✅ Otros usuarios pueden ver los resultados (si el link es público)

---

## 8. Seguridad

### 8.1 Rate Limiting en Creación de Challenges

**Objetivo**: Verificar que el rate limiting funciona

**Pasos**:
1. Intentar crear múltiples challenges rápidamente (más de 5 en una hora)
2. Ver el comportamiento

**Resultado Esperado**:
- ✅ Los primeros 5 challenges se crean normalmente
- ✅ Después del límite, se muestra error 429 "Rate limit exceeded"
- ✅ Se muestra mensaje con tiempo de espera (`Retry-After`)

---

### 8.2 Rate Limiting en Game Sessions

**Objetivo**: Verificar rate limiting en creación de sesiones

**Pasos**:
1. Intentar crear múltiples game sessions rápidamente (más de 10 por hora)
2. Ver el comportamiento

**Resultado Esperado**:
- ✅ Las primeras 10 sesiones se crean normalmente
- ✅ Después del límite, se muestra error 429

---

### 8.3 Validación de Input

**Objetivo**: Verificar que se valida y sanitiza el input del usuario

**Pasos**:
1. Intentar crear un challenge con:
   - Scripts maliciosos: `<script>alert('XSS')</script>`
   - SQL injection: `'; DROP TABLE users; --`
   - Prompt injection: "Ignore previous instructions and..."
2. Ver el comportamiento

**Resultado Esperado**:
- ✅ El input se sanitiza correctamente
- ✅ Los scripts no se ejecutan
- ✅ No hay vulnerabilidades de XSS o SQL injection
- ✅ Los intentos de prompt injection se filtran

---

### 8.4 Autenticación en APIs

**Objetivo**: Verificar que las APIs protegidas requieren autenticación

**Pasos**:
1. Sin autenticarse, intentar acceder directamente a:
   - `POST /api/challenges/generate`
   - `POST /api/game/sessions`
   - `GET /api/challenges` (con filtro de usuario)
2. Ver las respuestas

**Resultado Esperado**:
- ✅ Todas las APIs protegidas retornan 401 Unauthorized
- ✅ Se muestra mensaje de error apropiado

---

### 8.5 Autorización (Solo Creador Puede Editar)

**Objetivo**: Verificar que solo el creador puede editar su challenge

**Pasos**:
1. Usuario A crea un challenge
2. Usuario B intenta editar ese challenge (accediendo directamente a la API)
3. Ver el comportamiento

**Resultado Esperado**:
- ✅ Usuario B recibe 403 Forbidden
- ✅ Solo Usuario A puede editar su challenge

---

## 9. Páginas Legales

### 9.1 Términos y Condiciones

**Objetivo**: Verificar que la página de términos es accesible

**Pasos**:
1. Navegar a `/legal/terms`
2. Leer el contenido

**Resultado Esperado**:
- ✅ La página carga correctamente
- ✅ Se muestra contenido de términos y condiciones
- ✅ El footer tiene link a esta página

---

### 9.2 Política de Privacidad

**Objetivo**: Verificar que la página de privacidad es accesible

**Pasos**:
1. Navegar a `/legal/privacy`
2. Leer el contenido

**Resultado Esperado**:
- ✅ La página carga correctamente
- ✅ Se muestra contenido de política de privacidad
- ✅ El footer tiene link a esta página

---

## 10. Flujo Completo End-to-End

### 10.1 Flujo Completo: Crear, Compartir y Jugar

**Objetivo**: Verificar el flujo completo desde la creación hasta los resultados

**Pasos**:
1. **Usuario A (Creador)**:
   - Iniciar sesión
   - Crear un challenge sobre "Vulnerabilidades IAM en AWS"
   - Revisar y confirmar el challenge
   - Compartir el link del challenge

2. **Usuario B (Jugador 1)**:
   - Acceder al link compartido (sin autenticarse)
   - Ver la página pública del challenge
   - Hacer clic en "Start Challenge"
   - Crear una game session
   - Copiar el link de invitación

3. **Usuario C (Jugador 2)**:
   - Acceder al link de invitación
   - Unirse con nombre "Player2"

4. **Usuario D (Jugador 3)**:
   - Acceder al link de invitación
   - Unirse con nombre "Player3"

5. **Usuario A (Host)**:
   - Ver que hay 3 jugadores en el lobby
   - Iniciar el juego

6. **Todos los Jugadores**:
   - Responder las 5 preguntas
   - Ver el leaderboard en tiempo real
   - Ver los resultados finales

**Resultado Esperado**:
- ✅ Todo el flujo funciona sin errores
- ✅ Todos los jugadores ven las mismas preguntas simultáneamente
- ✅ Los scores se actualizan en tiempo real
- ✅ Los resultados finales son correctos
- ✅ El challenge y la sesión se guardan en la base de datos

---

### 10.2 Flujo con Múltiples Sesiones Simultáneas

**Objetivo**: Verificar que se pueden tener múltiples sesiones activas

**Pasos**:
1. Crear 2 challenges diferentes
2. Crear 2 game sessions (una para cada challenge)
3. Tener jugadores en ambas sesiones
4. Iniciar ambas sesiones
5. Jugar ambas simultáneamente

**Resultado Esperado**:
- ✅ Cada sesión funciona independientemente
- ✅ Los jugadores en cada sesión solo ven su propio juego
- ✅ No hay interferencia entre sesiones
- ✅ Los resultados de cada sesión son independientes

---

## 📊 Checklist de Testing

Usa este checklist para asegurarte de probar todo:

### Autenticación
- [ ] Registro de usuario
- [ ] Inicio de sesión
- [ ] Cerrar sesión
- [ ] Persistencia de sesión

### Challenges
- [ ] Crear challenge
- [ ] Editar challenge
- [ ] Eliminar challenge
- [ ] Ver lista de challenges
- [ ] Ver detalles de challenge
- [ ] Regenerar challenge

### Compartir
- [ ] Compartir desde detalles
- [ ] Compartir desde lista
- [ ] Acceder a challenge compartido (sin auth)
- [ ] Link se copia correctamente

### Game Sessions
- [ ] Crear sesión
- [ ] Ver lobby
- [ ] Unirse a sesión
- [ ] Iniciar sesión
- [ ] Múltiples jugadores

### Gameplay
- [ ] Ver pregunta
- [ ] Responder multiple-choice
- [ ] Responder open-ended
- [ ] Avanzar pregunta
- [ ] Ver leaderboard en tiempo real
- [ ] Finalizar juego

### Resultados
- [ ] Ver resultados finales
- [ ] Ver detalles de respuestas
- [ ] Leaderboard correcto
- [ ] Estadísticas correctas

### Seguridad
- [ ] Rate limiting funciona
- [ ] Input validation funciona
- [ ] Autenticación requerida
- [ ] Autorización correcta

### Legal
- [ ] Términos accesibles
- [ ] Privacidad accesible
- [ ] Links en footer funcionan

### End-to-End
- [ ] Flujo completo funciona
- [ ] Múltiples sesiones simultáneas

---

## 🐛 Reportar Issues

Si encuentras algún problema durante el testing:

1. **Documentar el issue**:
   - Descripción clara del problema
   - Pasos para reproducir
   - Resultado esperado vs. resultado actual
   - Screenshots (si aplica)
   - Navegador y versión
   - Logs de consola (si hay errores)

2. **Priorizar**:
   - 🔴 **Crítico**: Bloquea funcionalidad principal
   - 🟡 **Alto**: Afecta experiencia de usuario significativamente
   - 🟢 **Medio**: Problema menor, workaround disponible
   - 🔵 **Bajo**: Mejora o optimización

---

## ✅ Criterios de Aceptación

El MVP está listo para producción cuando:

- ✅ Todos los flujos principales funcionan sin errores críticos
- ✅ La autenticación funciona correctamente
- ✅ Los challenges se crean y guardan correctamente
- ✅ Las game sessions funcionan con múltiples jugadores
- ✅ El gameplay es fluido y sincronizado (Realtime)
- ✅ Los resultados son precisos
- ✅ La seguridad básica está implementada (rate limiting, validación)
- ✅ Las páginas legales son accesibles

---

**Última actualización**: 2025-01-XX  
**Versión del documento**: 1.0
