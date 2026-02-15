# Guía de Vistas - Cyb3rChallenge MVP

## 🚀 Iniciar el Servidor de Desarrollo

```bash
# Opción 1: Con npm
npm run dev

# Opción 2: Con pnpm (recomendado)
pnpm dev

# Opción 3: Con yarn
yarn dev
```

El servidor se iniciará en: **http://localhost:3000**

---

## 📄 Rutas y Vistas Disponibles

### 1. **Landing Page (Home)**
- **Ruta**: `/`
- **URL**: http://localhost:3000/
- **Descripción**: Página principal con hero, features, pricing, etc.

### 2. **Crear Challenge**
- **Ruta**: `/create-challenge`
- **URL**: http://localhost:3000/create-challenge
- **Descripción**: Página para crear un nuevo challenge con asistencia de IA
- **Componente**: `ChallengeCreator`

### 3. **Biblioteca de Challenges**
- **Ruta**: `/challenges`
- **URL**: http://localhost:3000/challenges
- **Descripción**: Lista de todos los challenges guardados
- **Componente**: `ChallengesLibrary`

### 4. **Detalle/Edición de Challenge**
- **Ruta**: `/challenges/[id]`
- **URL**: http://localhost:3000/challenges/1
- **Ejemplos**:
  - http://localhost:3000/challenges/1
  - http://localhost:3000/challenges/2
  - http://localhost:3000/challenges/abc123
- **Descripción**: Vista detallada de un challenge con opción de edición
- **Componente**: `ChallengeDetail`
- **Nota**: Reemplaza `[id]` con cualquier ID (actualmente usa datos mock)

### 5. **Lobby del Juego**
- **Ruta**: `/game/lobby/[sessionId]`
- **URL**: http://localhost:3000/game/lobby/abc123
- **Ejemplos**:
  - http://localhost:3000/game/lobby/session-1
  - http://localhost:3000/game/lobby/test-session
  - http://localhost:3000/game/lobby/xyz789
- **Descripción**: Sala de espera antes de iniciar el juego
- **Componente**: `GameLobby`
- **Nota**: Reemplaza `[sessionId]` con cualquier ID de sesión

### 6. **Vista de Juego (War Room)**
- **Ruta**: `/game/play/[sessionId]`
- **URL**: http://localhost:3000/game/play/abc123
- **Ejemplos**:
  - http://localhost:3000/game/play/session-1
  - http://localhost:3000/game/play/test-session
- **Descripción**: Experiencia principal de juego con chat y decisiones
- **Componente**: `GameplayView`
- **Características**:
  - Chat lateral tipo Slack
  - Panel de decisión con preguntas
  - Timer y puntuación

### 7. **Resultados/Leaderboard**
- **Ruta**: `/results/[sessionId]`
- **URL**: http://localhost:3000/results/abc123
- **Ejemplos**:
  - http://localhost:3000/results/session-1
  - http://localhost:3000/results/test-session
- **Descripción**: Resultados finales con leaderboard y podio
- **Componente**: `ResultsView`

---

## 🧪 Probar el Flujo Completo

### Flujo 1: Crear y Editar Challenge
```
1. http://localhost:3000/create-challenge
   → Crear un nuevo challenge

2. http://localhost:3000/challenges
   → Ver la lista de challenges

3. http://localhost:3000/challenges/1
   → Ver y editar el challenge creado
```

### Flujo 2: Jugar un Challenge
```
1. http://localhost:3000/challenges
   → Seleccionar un challenge

2. http://localhost:3000/challenges/1
   → Click en "Play" o ir directamente a:
   → http://localhost:3000/game/lobby/session-1

3. http://localhost:3000/game/lobby/session-1
   → Lobby: esperar jugadores, compartir link

4. http://localhost:3000/game/play/session-1
   → Jugar: responder preguntas (War Room)

5. http://localhost:3000/results/session-1
   → Ver resultados finales
```

---

## 🔗 Navegación Rápida

### Desde la Landing Page
- Click en "Get Started" → `/create-challenge`
- Click en "My Challenges" (si existe) → `/challenges`

### Desde Challenges Library
- Click en "Edit" → `/challenges/[id]`
- Click en "Play" → `/game/lobby/[id]`

### Desde Challenge Detail
- Click en "Play" → `/game/lobby/[id]`
- Click en "Back" → `/challenges`

### Desde Game Lobby
- Click en "Start Game" → `/game/play/[sessionId]`
- Click en "Back" → `/challenges`

### Desde Gameplay
- Al completar todas las preguntas → `/results/[sessionId]`

### Desde Results
- Click en "Play Again" → `/challenges`
- Click en "Back" → `/challenges`

---

## 📝 Notas Importantes

### Datos Mock
Actualmente todas las vistas usan datos mock (simulados). Para ver datos reales necesitarás:
- Conectar con el backend API
- Implementar WebSocket para tiempo real
- Configurar autenticación (si es necesaria)

### IDs de Ejemplo
Puedes usar cualquier string como ID:
- `1`, `2`, `3` (números)
- `abc123`, `test-session` (strings)
- `challenge-1`, `session-xyz` (con prefijos)

### Desarrollo
- El servidor se recarga automáticamente al guardar cambios (Hot Reload)
- Abre la consola del navegador (F12) para ver logs y errores
- Usa React DevTools para inspeccionar componentes

---

## 🐛 Troubleshooting

### El servidor no inicia
```bash
# Verificar que Node.js esté instalado
node --version

# Limpiar cache y reinstalar
rm -rf node_modules .next
npm install
npm run dev
```

### Error 404 en las rutas
- Verifica que los archivos estén en `app/` con la estructura correcta
- Asegúrate de que el servidor esté corriendo
- Revisa la consola del navegador para errores

### Componentes no se renderizan
- Verifica que los imports sean correctos
- Revisa que los componentes UI de shadcn existan
- Mira la consola del navegador para errores de TypeScript

---

## ✅ Checklist de Vistas

- [x] `/` - Landing Page
- [x] `/create-challenge` - Crear Challenge
- [x] `/challenges` - Biblioteca de Challenges
- [x] `/challenges/[id]` - Detalle/Edición
- [x] `/game/lobby/[sessionId]` - Lobby
- [x] `/game/play/[sessionId]` - Juego (War Room)
- [x] `/results/[sessionId]` - Resultados

**Todas las vistas del MVP están implementadas y listas para probar! 🎉**
