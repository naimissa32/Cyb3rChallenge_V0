# CLAUDE.md - Cyb3rChallenge

> Este archivo configura el contexto para Claude Code y otros asistentes de IA trabajando en este proyecto.

---

## 🎯 Proyecto

**Cyb3rChallenge** es una plataforma SaaS de entrenamiento en ciberseguridad gamificada.

### Tagline
> "El Duolingo de Incident Response" — Challenges de ciberseguridad generados por IA con experiencia multijugador competitiva en tiempo real.

### Problema que resolvemos
- **Skills gap**: 4.8M profesionales faltantes en ciberseguridad globalmente
- **Training inefectivo**: 70% sigue con comportamientos riesgosos post-training
- **Tabletop exercises**: Funcionan pero no escalan (requieren facilitador, son caros)

### Nuestra solución
Automatizar y gamificar tabletop exercises con:
- Challenges generados por IA basados en CVEs y amenazas recientes
- Multiplayer competitivo sincronizado (estilo Kahoot)
- Dos moods: 😎 Chill Mode (relajado) y 🔥 War Room Mode (presión real)
- Sin infraestructura compleja (no VMs, no labs)

### Mercado objetivo
- **Geografía**: LATAM first (Argentina, luego Brasil, México)
- **Usuarios**: Analistas de seguridad, equipos de SOC, estudiantes
- **Compradores**: CISOs, Security Managers, universidades, bootcamps

---

## 🛠 Stack Tecnológico

```yaml
frontend:
  framework: Next.js 14 (App Router)
  language: TypeScript
  styling: Tailwind CSS
  ui_components: shadcn/ui
  state: React hooks + Context

backend:
  api: Next.js API Routes (Route Handlers)
  database: Supabase (PostgreSQL)
  auth: Supabase Auth
  realtime: Supabase Realtime
  file_storage: Supabase Storage

ai:
  primary: OpenAI (gpt-4o-mini, gpt-4o)
  secondary: Anthropic Claude (claude-3-5-sonnet, claude-3-5-haiku)
  sdk: Vercel AI SDK (@ai-sdk/openai, @ai-sdk/anthropic)
  search: Tavily (para research de CVEs)

infrastructure:
  hosting: Vercel
  database: Supabase (free tier → Pro)
  analytics: Posthog (opcional)
  payments: Mercado Pago (LATAM) + Stripe (global)
```

---

## 📁 Estructura del Proyecto

```
cyb3rchallenge/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Rutas de autenticación
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/              # Rutas protegidas
│   │   ├── challenges/           # CRUD de challenges
│   │   ├── history/              # Historial de partidas
│   │   └── settings/
│   ├── game/                     # Flujo de juego
│   │   ├── create/               # Crear challenge con IA
│   │   └── play/[sessionId]/     # Jugar en tiempo real
│   ├── api/                      # API Routes
│   │   ├── challenges/
│   │   ├── game/
│   │   └── ai/
│   └── layout.tsx
│
├── components/
│   ├── ui/                       # shadcn/ui components
│   ├── game/                     # Componentes del gameplay
│   │   ├── GamePlayView.tsx
│   │   ├── LobbyView.tsx
│   │   ├── QuestionView.tsx
│   │   ├── WaitingView.tsx
│   │   ├── RevealView.tsx
│   │   ├── ResultsView.tsx
│   │   ├── Timer.tsx
│   │   └── Leaderboard.tsx
│   └── challenge/                # Componentes de challenges
│       ├── ChallengeCard.tsx
│       ├── ChallengeCreator.tsx
│       └── SecurityLeadChat.tsx
│
├── hooks/
│   ├── useGameSync.ts            # Sincronización real-time
│   ├── useGameTimer.ts           # Timer del juego
│   ├── useGameActions.ts         # Acciones del juego
│   └── useChallenge.ts           # CRUD de challenges
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Cliente browser
│   │   ├── server.ts             # Cliente server
│   │   └── types.ts              # Tipos generados
│   ├── ai/
│   │   ├── generate-challenge.ts # Generación de challenges
│   │   ├── generate-questions.ts # Generación de preguntas
│   │   ├── research.ts           # Búsqueda de CVEs
│   │   └── prompts/              # System prompts
│   └── game/
│       ├── scoring.ts            # Cálculo de puntos
│       ├── validation.ts         # Validación de respuestas
│       └── constants.ts          # Timers, puntos, config
│
├── types/
│   ├── database.ts               # Tipos de Supabase
│   ├── game.ts                   # Tipos del juego
│   └── challenge.ts              # Tipos de challenges
│
└── prompts/                      # Prompts para agentes
    └── agents/
```

---

## 🗄 Modelo de Datos

### Tablas principales (Supabase)

```sql
-- Challenges creados por usuarios
CREATE TABLE challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  scenario TEXT NOT NULL,              -- Contexto narrativo
  difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  mood TEXT CHECK (mood IN ('chill', 'warroom')) DEFAULT 'warroom',
  category TEXT,                       -- ransomware, phishing, etc.
  questions JSONB NOT NULL,            -- Array de preguntas
  metadata JSONB,                      -- CVEs, fuentes, etc.
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Sesiones de juego
CREATE TABLE game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id UUID REFERENCES challenges(id) NOT NULL,
  host_id UUID REFERENCES auth.users(id) NOT NULL,
  host_participates BOOLEAN DEFAULT true,
  status TEXT CHECK (status IN ('lobby', 'playing', 'reveal', 'finished')) DEFAULT 'lobby',
  current_question INTEGER DEFAULT 0,
  question_started_at TIMESTAMPTZ,
  code TEXT UNIQUE,                    -- Código para unirse (ABC123)
  created_at TIMESTAMPTZ DEFAULT now(),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ
);

-- Jugadores en una sesión
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES game_sessions(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id),  -- NULL si es anónimo
  name TEXT NOT NULL,
  score INTEGER DEFAULT 0,
  is_host BOOLEAN DEFAULT false,
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(session_id, name)
);

-- Respuestas de jugadores
CREATE TABLE responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES game_sessions(id) ON DELETE CASCADE NOT NULL,
  player_id UUID REFERENCES players(id) ON DELETE CASCADE NOT NULL,
  question_index INTEGER NOT NULL,
  answer JSONB NOT NULL,
  is_correct BOOLEAN NOT NULL,
  points_earned INTEGER NOT NULL,
  time_taken_ms INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(session_id, player_id, question_index)
);
```

---

## 🎮 Gameplay

### Estados del juego
```
lobby → playing → reveal → playing → reveal → ... → finished
```

### Sistema de puntuación (Speed Bonus)

| % del timer usado | Puntos |
|-------------------|--------|
| 0-20% (ultra rápido) | 150 ⚡ |
| 20-50% (rápido) | 120 🔥 |
| 50-80% (normal) | 100 ✓ |
| 80-100% (lento) | 80 ⏰ |
| Timer expirado | 0 ❌ |

**Decisión crítica**: Puntos × 2, timer reducido

### Timers por dificultad

| Tipo | Easy | Medium | Hard |
|------|------|--------|------|
| Multiple choice | 40s | 30s | 20s |
| Open-ended | 75s | 60s | 45s |

### Moods

**😎 Chill Mode**: Tono relajado, feedback amigable
```
"Hey team! We've got a little situation..."
"Nice one! That's exactly what I was thinking."
```

**🔥 War Room Mode**: Presión alta, urgencia real
```
"ATTENTION. We have a confirmed breach. Clock is ticking."
"Negative! That just compromised our position."
```

---

## 💰 Modelo de Negocio

### Tiers de pricing

| Tier | LATAM | Global | Challenges/mes | Players/sesión |
|------|-------|--------|----------------|----------------|
| Free | $0 | $0 | 5 | 5 |
| Pro | $9 | $19 | 30 | 20 |
| Team | $29 | $49 | 100 | 50 |
| Enterprise | Custom | Custom | Unlimited | Unlimited |

### Unit Economics

| Métrica | Valor |
|---------|-------|
| Costo por challenge | $0.005 - $0.02 |
| Gross margin objetivo | 85%+ |
| Free user cost/mes | ~$0.05 |
| Pro user revenue | $9 LATAM |

---

## 🤖 AI/LLM Guidelines

### Modelos a usar

| Tarea | Modelo | Por qué |
|-------|--------|---------|
| Generación de challenges | gpt-4o-mini | Balance costo/calidad |
| Research de CVEs | gpt-4o | Necesita razonamiento complejo |
| Validación simple | gpt-4o-mini | Barato y rápido |
| Fallback premium | claude-3-5-sonnet | Calidad superior si falla OpenAI |

### Optimización de costos

1. **Model routing**: Usar gpt-4o-mini por defecto, gpt-4o solo cuando necesario
2. **Prompt caching**: Cachear system prompts repetidos
3. **Batch API**: Para pre-generación de challenges (50% descuento)
4. **Semantic caching**: Cachear challenges similares

### Estructura de prompts

```typescript
// Siempre usar este patrón
const systemPrompt = `You are a Security Lead...`;
const userPrompt = `Create a challenge about: ${topic}`;

// Usar JSON mode para outputs estructurados
const response = await generateObject({
  model: openai('gpt-4o-mini'),
  schema: challengeSchema,
  prompt: userPrompt,
  system: systemPrompt,
});
```

---

## 📝 Convenciones de Código

### TypeScript
```typescript
// ✅ Usar tipos explícitos
function calculateScore(timeTakenMs: number, timerMs: number): number

// ✅ Usar interfaces para objetos complejos
interface Challenge {
  id: string;
  title: string;
  questions: Question[];
}

// ❌ Evitar any
function process(data: any) // NO

// ✅ Usar satisfies para type checking
const config = {
  timer: 30000,
} satisfies GameConfig;
```

### Componentes React
```typescript
// ✅ Usar function components con tipos
interface Props {
  challenge: Challenge;
  onComplete: (score: number) => void;
}

export function ChallengeCard({ challenge, onComplete }: Props) {
  // ...
}

// ✅ Usar hooks personalizados para lógica compleja
const { gameState, submitAnswer } = useGameSync(sessionId);

// ❌ No usar useEffect para todo
// ✅ Preferir server components cuando sea posible
```

### Supabase
```typescript
// ✅ Usar el cliente correcto
// Browser: createBrowserClient()
// Server: createServerClient()
// API Route: createRouteHandlerClient()

// ✅ Siempre tipar las queries
const { data } = await supabase
  .from('challenges')
  .select('*')
  .returns<Challenge[]>();

// ✅ Habilitar RLS en todas las tablas
// ✅ Usar políticas específicas, no permisivas
```

### Naming
```typescript
// Archivos: kebab-case
// generate-challenge.ts, game-session.ts

// Componentes: PascalCase
// ChallengeCard.tsx, GamePlayView.tsx

// Hooks: camelCase con prefijo use
// useGameSync.ts, useChallenge.ts

// Tipos: PascalCase
// interface Challenge, type GameStatus

// Constantes: SCREAMING_SNAKE_CASE
// const MAX_PLAYERS = 50;
```

---

## 🚨 Reglas Críticas

### Siempre hacer
- ✅ Validar inputs en API routes (usar zod)
- ✅ Usar Row Level Security (RLS) en Supabase
- ✅ Manejar errores con try/catch y mensajes claros
- ✅ Loggear errores de LLM para debugging
- ✅ Testear con múltiples jugadores antes de deploy

### Nunca hacer
- ❌ Exponer API keys en el cliente
- ❌ Confiar en inputs del usuario sin validar
- ❌ Hacer llamadas LLM sin límites de tokens
- ❌ Dejar console.log en producción
- ❌ Commitear .env files

---

## 🔗 Enlaces Útiles

- **Supabase Dashboard**: https://supabase.com/dashboard
- **Vercel Dashboard**: https://vercel.com/dashboard
- **OpenAI Playground**: https://platform.openai.com/playground
- **Tailwind Docs**: https://tailwindcss.com/docs
- **shadcn/ui**: https://ui.shadcn.com

---

## 📋 Comandos Frecuentes

```bash
# Desarrollo
npm run dev

# Build
npm run build

# Lint
npm run lint

# Tipos de Supabase
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > lib/supabase/types.ts

# Deploy
git push origin main  # Auto-deploy en Vercel
```

---

## 🎯 Prioridades Actuales

1. **MVP Core**: Challenge generation + single player funcional
2. **Multiplayer**: Sistema real-time sincronizado
3. **Polish**: Moods, animaciones, feedback del Security Lead
4. **Monetization**: Tiers, límites, pagos

---

*Última actualización: Febrero 2026*
