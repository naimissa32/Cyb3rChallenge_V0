# Diagrama Visual de Arquitectura - Cyb3rChallenge

## Objetivo

Este documento proporciona diagramas visuales completos de la arquitectura del sistema Cyb3rChallenge, mostrando todos los componentes, servicios, integraciones y flujos de datos.

---

## 1. Arquitectura General del Sistema

### 1.1 Vista de Alto Nivel

```mermaid
graph TB
    subgraph "Cliente (Browser)"
        UI[Next.js Frontend<br/>React 19 + TypeScript]
        UI --> Pages[Pages & Components]
        UI --> Hooks[React Hooks & Context]
    end
    
    subgraph "Plataforma (Vercel)"
        NextJS[Next.js 16 App Router]
        NextJS --> APIRoutes[API Routes]
        NextJS --> ServerComponents[Server Components]
    end
    
    subgraph "Backend Services"
        ChatOrch[Chat Orchestrator]
        Research[Research Agent]
        AILLM[AI/LLM Specialist]
        GameService[Game Session Service]
        Validator[Answer Validator]
        Scoring[Scoring Service]
    end
    
    subgraph "Base de Datos (Supabase)"
        PostgreSQL[(PostgreSQL Database)]
        Realtime[Supabase Realtime]
        Auth[Supabase Auth]
    end
    
    subgraph "APIs Externas"
        OpenAI[OpenAI API<br/>GPT-4o]
        Anthropic[Anthropic API<br/>Claude 3.5 Sonnet]
        NVD[NVD API<br/>CVE Database]
        CISA[CISA KEV<br/>Exploited Vulnerabilities]
        MITRE[MITRE ATT&CK<br/>Attack Techniques]
        RSS[RSS Feeds<br/>Security Blogs]
    end
    
    UI --> NextJS
    NextJS --> APIRoutes
    APIRoutes --> ChatOrch
    APIRoutes --> Research
    APIRoutes --> AILLM
    APIRoutes --> GameService
    APIRoutes --> Validator
    APIRoutes --> Scoring
    
    ChatOrch --> Research
    ChatOrch --> AILLM
    Research --> NVD
    Research --> CISA
    Research --> MITRE
    Research --> RSS
    AILLM --> OpenAI
    AILLM --> Anthropic
    
    APIRoutes --> PostgreSQL
    APIRoutes --> Auth
    UI --> Realtime
    Realtime --> PostgreSQL
    
    GameService --> PostgreSQL
    Validator --> PostgreSQL
    Scoring --> PostgreSQL
    
    style UI fill:#e1f5ff
    style NextJS fill:#c8e6c9
    style PostgreSQL fill:#fff9c4
    style Realtime fill:#ffccbc
    style OpenAI fill:#f3e5f5
    style Anthropic fill:#f3e5f5
```

---

## 2. Stack Tecnológico Completo

### 2.1 Stack por Capas

```mermaid
graph LR
    subgraph "Frontend Layer"
        A1[Next.js 16.1.6]
        A2[React 19.2.0]
        A3[TypeScript 5+]
        A4[Tailwind CSS 4.1.9]
        A5[shadcn/ui]
        A6[React Hooks]
        A7[Context API]
    end
    
    subgraph "Backend Layer"
        B1[Next.js API Routes]
        B2[Node.js 18+]
        B3[TypeScript]
        B4[Zod Validation]
        B5[Rate Limiting]
        B6[Input Sanitization]
    end
    
    subgraph "Database Layer"
        C1[Supabase PostgreSQL]
        C2[Prisma ORM]
        C3[Supabase Realtime]
        C4[Row Level Security]
    end
    
    subgraph "Auth Layer"
        D1[Supabase Auth]
        D2[JWT Tokens]
        D3[Session Management]
    end
    
    subgraph "External Services"
        E1[OpenAI API]
        E2[Anthropic API]
        E3[NVD API]
        E4[CISA KEV]
        E5[MITRE ATT&CK]
        E6[RSS Feeds]
    end
    
    subgraph "Infrastructure"
        F1[Vercel Hosting]
        F2[Vercel Edge Network]
        F3[Environment Variables]
        F4[Build Pipeline]
    end
    
    A1 --> B1
    A2 --> A1
    A3 --> A1
    A4 --> A1
    A5 --> A1
    A6 --> A2
    A7 --> A2
    
    B1 --> C1
    B2 --> B1
    B3 --> B1
    B4 --> B1
    B5 --> B1
    B6 --> B1
    
    C2 --> C1
    C3 --> C1
    C4 --> C1
    
    D1 --> C1
    D2 --> D1
    D3 --> D1
    
    B1 --> E1
    B1 --> E2
    B1 --> E3
    B1 --> E4
    B1 --> E5
    B1 --> E6
    
    B1 --> F1
    F1 --> F2
    F1 --> F3
    F1 --> F4
```

---

## 3. Arquitectura de Componentes Frontend

### 3.1 Estructura de Componentes

```mermaid
graph TD
    subgraph "App Router (Next.js)"
        Root[app/]
        Root --> Home[Home Page]
        Root --> Chat[Challenge Chat]
        Root --> Challenges[Challenges Library]
        Root --> Game[Game Pages]
        Root --> Results[Results Page]
        Root --> Auth[Auth Pages]
    end
    
    subgraph "Components"
        UI[UI Components<br/>shadcn/ui]
        Challenge[Challenge Components]
        Game[Game Components]
        Layout[Layout Components]
    end
    
    subgraph "Challenge Components"
        Challenge --> ChatUI[ChallengeChat]
        Challenge --> Preview[ChallengePreview]
        Challenge --> Detail[ChallengeDetail]
        Challenge --> Library[ChallengesLibrary]
        Challenge --> PlayView[ChallengePlayView]
    end
    
    subgraph "Game Components"
        Game --> Lobby[GameLobby]
        Game --> Gameplay[GameplayView]
        Game --> Facilitator[FacilitatorView]
        Game --> Waiting[WaitingStateView]
        Game --> Progress[TeamProgressBar]
        Game --> Ranking[PartialRanking]
        Game --> Results[ResultsView]
    end
    
    subgraph "Context & State"
        Context[React Context]
        Context --> AuthContext[AuthContext]
        Context --> GameContext[GameContext]
    end
    
    subgraph "Utilities"
        Utils[Utils & Helpers]
        Utils --> Logger[Logger]
        Utils --> Validator[Validators]
        Utils --> Sanitizer[Input Sanitizer]
    end
    
    Home --> ChatUI
    Chat --> ChatUI
    Challenges --> Library
    Game --> Lobby
    Game --> Gameplay
    Game --> Facilitator
    Results --> Results
    
    ChatUI --> Preview
    Preview --> Detail
    Detail --> PlayView
    
    Gameplay --> Waiting
    Waiting --> Progress
    Waiting --> Ranking
    
    ChatUI --> Context
    Gameplay --> Context
    Lobby --> Context
```

---

## 4. Arquitectura de Backend y Servicios

### 4.1 Estructura de Servicios

```mermaid
graph TB
    subgraph "API Routes (Next.js)"
        API[app/api/]
        API --> Conversation[/api/conversation]
        API --> Challenges[/api/challenges]
        API --> Generate[/api/challenges/generate]
        API --> GameSessions[/api/game/sessions]
        API --> Logs[/api/logs]
    end
    
    subgraph "Core Services"
        ChatOrch[Chat Orchestrator<br/>lib/services/chat-orchestrator.ts]
        Research[Research Agent<br/>lib/research/research-agent.ts]
        AILLM[AI/LLM Specialist<br/>lib/services/ai-llm-specialist.ts]
        GameService[Game Session Service<br/>lib/services/game-session-service.ts]
        Validator[Answer Validator<br/>lib/services/answer-validator.ts]
        Scoring[Scoring Service<br/>lib/services/scoring-service.ts]
    end
    
    subgraph "Research Sub-Agents"
        Research --> VExtractor[Vulnerability Extractor]
        Research --> AAnalyzer[Attack Structure Analyzer]
        Research --> RExtractor[Resolution Extractor]
        Research --> CEnricher[Context Enricher]
        Research --> IValidator[Information Validator]
    end
    
    subgraph "LLM Clients"
        AILLM --> OpenAI[OpenAI Client<br/>lib/llm/openai-client.ts]
        AILLM --> Anthropic[Anthropic Client<br/>lib/llm/anthropic-client.ts]
        AILLM --> PromptBuilder[Prompt Builder<br/>lib/llm/prompt-builder.ts]
        AILLM --> ResponseParser[Response Parser<br/>lib/llm/response-parser.ts]
    end
    
    subgraph "Research Clients"
        Research --> NVD[NVD API Client<br/>lib/research/nvd-api.ts]
        Research --> CISA[CISA KEV Client<br/>lib/research/cisa-kev.ts]
        Research --> MITRE[MITRE ATT&CK Client<br/>lib/research/mitre-attack.ts]
        Research --> RSS[RSS Feeds Client<br/>lib/research/rss-feeds.ts]
        Research --> GitHub[GitHub Advisories<br/>lib/research/github-advisories.ts]
    end
    
    subgraph "Middleware"
        AuthMW[Auth Middleware<br/>lib/middleware/auth.ts]
        RateLimit[Rate Limiting<br/>lib/middleware/rate-limit.ts]
        Sanitizer[Input Sanitizer<br/>lib/utils/input-sanitizer.ts]
    end
    
    Conversation --> ChatOrch
    Generate --> ChatOrch
    ChatOrch --> Research
    ChatOrch --> AILLM
    GameSessions --> GameService
    GameSessions --> Validator
    GameSessions --> Scoring
    
    API --> AuthMW
    API --> RateLimit
    API --> Sanitizer
```

---

## 5. Arquitectura de Base de Datos

### 5.1 Modelo de Datos (Prisma Schema)

```mermaid
erDiagram
    User ||--o{ Challenge : creates
    Challenge ||--|{ Question : contains
    Question ||--|{ Option : has
    Challenge ||--|{ GameSession : has
    GameSession ||--|{ Player : has
    GameSession ||--|{ Response : contains
    Player ||--|{ Response : submits
    Question ||--|{ Response : receives
    
    User {
        string id PK
        string email
        string name
        datetime createdAt
    }
    
    Challenge {
        string id PK
        string title
        string scenario
        string creatorId FK
        string status
        string researchSources
        string metadata
        datetime createdAt
        datetime updatedAt
    }
    
    Question {
        string id PK
        string challengeId FK
        string type
        string text
        string correctAnswer
        string explanation
        string sources
        int order
    }
    
    Option {
        string id PK
        string questionId FK
        string text
        int order
    }
    
    GameSession {
        string id PK
        string challengeId FK
        string hostId FK
        boolean hostParticipates
        string status
        int currentQuestion
        datetime startedAt
        datetime finishedAt
        datetime createdAt
        datetime updatedAt
    }
    
    Player {
        string id PK
        string sessionId FK
        string name
        int score
        datetime joinedAt
    }
    
    Response {
        string id PK
        string sessionId FK
        string questionId FK
        string playerId FK
        string answer
        boolean isCorrect
        int points
        datetime answeredAt
    }
    
    ConversationSession {
        string id PK
        string userId FK
        string stage
        string collectedParams
        string history
        int progress
        string progressMessage
        datetime createdAt
        datetime updatedAt
        datetime expiresAt
    }
    
    ResearchCache {
        string id PK
        string cacheKey UK
        string data
        datetime createdAt
        datetime expiresAt
    }
```

### 5.2 Relaciones y Flujos de Datos

```mermaid
graph LR
    subgraph "Challenge Creation Flow"
        A[User] -->|creates| B[Challenge]
        B -->|contains| C[Questions]
        C -->|has| D[Options]
    end
    
    subgraph "Game Flow"
        B -->|used in| E[GameSession]
        E -->|has| F[Players]
        E -->|tracks| G[Responses]
        C -->|answered in| G
        F -->|submits| G
    end
    
    subgraph "Research & Caching"
        H[Research Query] -->|cached in| I[ResearchCache]
        I -->|used by| B
    end
    
    subgraph "Conversation Flow"
        A -->|has| J[ConversationSession]
        J -->|generates| B
    end
```

---

## 6. Integraciones Externas

### 6.1 APIs y Servicios Externos

```mermaid
graph TB
    subgraph "Cyb3rChallenge Backend"
        Backend[API Routes & Services]
    end
    
    subgraph "LLM Providers"
        OpenAI[OpenAI API<br/>GPT-4o]
        Anthropic[Anthropic API<br/>Claude 3.5 Sonnet]
    end
    
    subgraph "Security Intelligence"
        NVD[NVD API<br/>National Vulnerability Database]
        CISA[CISA KEV<br/>Known Exploited Vulnerabilities]
        MITRE[MITRE ATT&CK<br/>Attack Framework]
        GitHub[GitHub Advisories<br/>Security Advisories]
    end
    
    subgraph "RSS Feeds"
        RSS1[OWASP Blog]
        RSS2[CISO Magazine]
        RSS3[Krebs on Security]
        RSS4[The Hacker News]
        RSS5[Security Week]
    end
    
    subgraph "Infrastructure"
        Supabase[Supabase<br/>PostgreSQL + Realtime + Auth]
        Vercel[Vercel<br/>Hosting + Edge Network]
    end
    
    Backend --> OpenAI
    Backend --> Anthropic
    Backend --> NVD
    Backend --> CISA
    Backend --> MITRE
    Backend --> GitHub
    Backend --> RSS1
    Backend --> RSS2
    Backend --> RSS3
    Backend --> RSS4
    Backend --> RSS5
    Backend --> Supabase
    Backend --> Vercel
    
    style OpenAI fill:#10a37f
    style Anthropic fill:#d4a574
    style NVD fill:#ff6b6b
    style CISA fill:#4ecdc4
    style MITRE fill:#45b7d1
    style Supabase fill:#3ecf8e
    style Vercel fill:#000000,color:#fff
```

---

## 7. Flujo de Generación de Challenges

### 7.1 Arquitectura del Flujo de Generación

```mermaid
sequenceDiagram
    participant U as Usuario
    participant UI as Frontend
    participant API as API Route
    participant CO as Chat Orchestrator
    participant RA as Research Agent
    participant AI as AI/LLM Specialist
    participant DB as Database
    participant Ext as External APIs
    
    U->>UI: Ingresa prompt
    UI->>API: POST /api/conversation
    API->>CO: Procesar mensaje
    CO->>CO: Recolectar parámetros
    CO->>UI: Pregunta parámetros faltantes
    UI->>U: Muestra pregunta
    U->>UI: Responde
    UI->>API: Envía respuesta
    
    CO->>CO: Parámetros completos
    CO->>API: POST /api/challenges/generate
    API->>CO: Iniciar generación
    CO->>RA: Iniciar investigación
    
    RA->>Ext: Consultar NVD API
    Ext->>RA: Retorna CVEs
    RA->>Ext: Consultar CISA KEV
    Ext->>RA: Retorna vulnerabilidades explotadas
    RA->>Ext: Consultar MITRE ATT&CK
    Ext->>RA: Retorna técnicas de ataque
    RA->>Ext: Consultar RSS Feeds
    Ext->>RA: Retorna artículos recientes
    
    RA->>RA: Procesar información
    RA->>RA: Extraer vulnerabilidades
    RA->>RA: Analizar estructura de ataque
    RA->>RA: Validar información
    RA->>CO: Retorna contexto enriquecido
    
    CO->>AI: Generar challenge
    AI->>AI: Construir prompt
    AI->>Ext: Llamar OpenAI/Anthropic
    Ext->>AI: Retorna challenge generado
    AI->>AI: Parsear respuesta
    AI->>CO: Retorna challenge estructurado
    
    CO->>DB: Guardar challenge
    DB->>CO: Retorna challenge ID
    CO->>UI: Retorna challenge
    UI->>U: Muestra vista previa
```

---

## 8. Arquitectura de Gameplay en Tiempo Real

### 8.1 Flujo de Sincronización en Tiempo Real

```mermaid
graph TB
    subgraph "Frontend Clients"
        Host[Host Browser]
        Player1[Player 1 Browser]
        Player2[Player 2 Browser]
        PlayerN[Player N Browser]
    end
    
    subgraph "Next.js API"
        API[API Routes]
        API --> GameAPI[/api/game/sessions]
    end
    
    subgraph "Supabase"
        DB[(PostgreSQL Database)]
        Realtime[Supabase Realtime]
        Auth[Supabase Auth]
    end
    
    subgraph "Realtime Channels"
        Channel1[game_sessions channel]
        Channel2[players channel]
        Channel3[responses channel]
    end
    
    Host --> API
    Player1 --> API
    Player2 --> API
    PlayerN --> API
    
    API --> DB
    API --> Auth
    
    Host --> Realtime
    Player1 --> Realtime
    Player2 --> Realtime
    PlayerN --> Realtime
    
    Realtime --> Channel1
    Realtime --> Channel2
    Realtime --> Channel3
    
    DB --> Channel1
    DB --> Channel2
    DB --> Channel3
    
    Channel1 -->|Broadcast| Host
    Channel1 -->|Broadcast| Player1
    Channel1 -->|Broadcast| Player2
    Channel1 -->|Broadcast| PlayerN
    
    Channel2 -->|Broadcast| Host
    Channel2 -->|Broadcast| Player1
    Channel2 -->|Broadcast| Player2
    Channel2 -->|Broadcast| PlayerN
    
    Channel3 -->|Broadcast| Host
    Channel3 -->|Broadcast| Player1
    Channel3 -->|Broadcast| Player2
    Channel3 -->|Broadcast| PlayerN
```

### 8.2 Eventos Realtime y Sincronización

```mermaid
sequenceDiagram
    participant H as Host
    participant P as Player
    participant API as API
    participant DB as Database
    participant RT as Realtime
    
    Note over H,P: Lobby Phase
    P->>API: POST /api/game/sessions/[id]/join
    API->>DB: INSERT player
    DB->>RT: Broadcast INSERT
    RT->>H: Player joined event
    RT->>P: Player joined event
    
    Note over H,P: Game Start
    H->>API: POST /api/game/sessions/[id]/start
    API->>DB: UPDATE status = 'playing'
    DB->>RT: Broadcast UPDATE
    RT->>H: Status changed event
    RT->>P: Status changed event
    RT->>P: Auto-redirect to gameplay
    
    Note over H,P: Answer Submission
    P->>API: POST /api/game/sessions/[id]/answer
    API->>DB: INSERT response
    API->>DB: UPDATE player score
    DB->>RT: Broadcast INSERT response
    DB->>RT: Broadcast UPDATE player
    RT->>H: Response added event
    RT->>P: Score updated event
    
    Note over H,P: Question Advance
    H->>API: POST /api/game/sessions/[id]/next-question
    API->>DB: UPDATE current_question++
    DB->>RT: Broadcast UPDATE
    RT->>H: Question changed event
    RT->>P: Question changed event
    RT->>P: Auto-load new question
```

---

## 9. Arquitectura de Seguridad

### 9.1 Capas de Seguridad

```mermaid
graph TB
    subgraph "Frontend Security"
        InputVal[Input Validation<br/>Zod Schemas]
        XSSProtect[XSS Protection<br/>Input Sanitization]
        CSRFProtect[CSRF Protection<br/>SameSite Cookies]
    end
    
    subgraph "API Security"
        AuthMW[Authentication Middleware<br/>JWT Verification]
        RateLimit[Rate Limiting<br/>Request Throttling]
        InputSanit[Input Sanitization<br/>XSS & Injection Prevention]
        Validation[Request Validation<br/>Zod Schemas]
    end
    
    subgraph "Database Security"
        RLS[Row Level Security<br/>Supabase RLS]
        SQLInjection[SQL Injection Prevention<br/>Prisma Parameterized Queries]
        Encryption[Data Encryption<br/>At Rest & In Transit]
    end
    
    subgraph "External API Security"
        APIKeys[API Key Management<br/>Environment Variables]
        Timeouts[Request Timeouts<br/>Prevent Hanging]
        ErrorHandling[Error Handling<br/>No Data Leakage]
    end
    
    InputVal --> AuthMW
    XSSProtect --> InputSanit
    CSRFProtect --> AuthMW
    AuthMW --> RateLimit
    RateLimit --> Validation
    Validation --> RLS
    InputSanit --> SQLInjection
    RLS --> Encryption
    APIKeys --> Timeouts
    Timeouts --> ErrorHandling
```

---

## 10. Arquitectura de Despliegue

### 10.1 Infraestructura y Despliegue

```mermaid
graph TB
    subgraph "Development"
        Local[Local Development<br/>Next.js Dev Server]
        Local --> LocalDB[Local Supabase]
    end
    
    subgraph "Version Control"
        Git[Git Repository<br/>GitHub]
        Git --> CI[GitHub Actions<br/>CI/CD]
    end
    
    subgraph "Build & Deploy"
        CI --> Build[Next.js Build<br/>TypeScript Compilation]
        Build --> Test[Run Tests<br/>Type Checking]
        Test --> Deploy[Deploy to Vercel]
    end
    
    subgraph "Production (Vercel)"
        Vercel[Vercel Platform]
        Vercel --> Edge[Edge Network<br/>Global CDN]
        Vercel --> Serverless[Serverless Functions<br/>API Routes]
        Vercel --> Env[Environment Variables<br/>Secrets Management]
    end
    
    subgraph "Database (Supabase)"
        Supabase[Supabase Cloud]
        Supabase --> Postgres[PostgreSQL Database]
        Supabase --> Realtime[Realtime Service]
        Supabase --> Auth[Auth Service]
        Supabase --> Storage[Storage Service]
    end
    
    subgraph "External Services"
        OpenAI[OpenAI API]
        Anthropic[Anthropic API]
        NVD[NVD API]
        CISA[CISA KEV]
        MITRE[MITRE ATT&CK]
    end
    
    Deploy --> Vercel
    Serverless --> Supabase
    Serverless --> OpenAI
    Serverless --> Anthropic
    Serverless --> NVD
    Serverless --> CISA
    Serverless --> MITRE
    
    Edge --> Users[End Users]
    
    style Vercel fill:#000000,color:#fff
    style Supabase fill:#3ecf8e
    style OpenAI fill:#10a37f
    style Anthropic fill:#d4a574
```

---

## 11. Arquitectura de Agentes (Cursor)

### 11.1 Estructura de Agentes

```mermaid
graph TD
    subgraph "Project Manager"
        PM[Project Manager<br/>Development Orchestrator]
    end
    
    subgraph "Frontend Team"
        FA[Frontend Architect]
        UI[UI Designer]
        GS[Gamification Specialist]
        VB[View Builder]
    end
    
    subgraph "Backend Team"
        BA[Backend Architect]
        CO[Chat Orchestrator]
        RA[Research Agent]
        AI[AI/LLM Specialist]
        DB[Database Specialist]
        WS[WebSocket Specialist]
        IS[Integration Specialist]
        CS[Cybersecurity Engineer]
        CR[Code Reviewer]
        GM[Git Manager]
    end
    
    subgraph "Business"
        BS[Business Strategy Specialist]
    end
    
    PM --> FA
    PM --> BA
    PM --> BS
    
    FA --> UI
    FA --> GS
    FA --> VB
    
    BA --> CO
    BA --> RA
    BA --> AI
    BA --> DB
    BA --> WS
    BA --> IS
    BA --> CS
    BA --> CR
    BA --> GM
    
    CO --> RA
    CO --> AI
    RA --> AI
```

---

## 12. Flujo de Datos Completo

### 12.1 Flujo End-to-End

```mermaid
flowchart LR
    subgraph "User Actions"
        U1[Usuario crea challenge]
        U2[Usuario juega challenge]
        U3[Usuario ve resultados]
    end
    
    subgraph "Frontend Processing"
        F1[React Components]
        F2[State Management]
        F3[Realtime Subscriptions]
    end
    
    subgraph "API Layer"
        A1[API Routes]
        A2[Middleware]
        A3[Validation]
    end
    
    subgraph "Business Logic"
        B1[Chat Orchestrator]
        B2[Research Agent]
        B3[AI/LLM Specialist]
        B4[Game Services]
    end
    
    subgraph "Data Layer"
        D1[Prisma ORM]
        D2[Database Queries]
        D3[Realtime Events]
    end
    
    subgraph "External Services"
        E1[LLM APIs]
        E2[Security APIs]
        E3[Supabase Services]
    end
    
    U1 --> F1
    U2 --> F1
    U3 --> F1
    
    F1 --> F2
    F2 --> F3
    F3 --> A1
    
    A1 --> A2
    A2 --> A3
    A3 --> B1
    A3 --> B4
    
    B1 --> B2
    B1 --> B3
    B2 --> E2
    B3 --> E1
    
    B1 --> D1
    B4 --> D1
    D1 --> D2
    D2 --> D3
    D3 --> E3
    
    D3 --> F3
    E3 --> F3
```

---

## 13. Resumen de Tecnologías

### 13.1 Stack Completo

| Capa | Tecnología | Versión | Propósito |
|------|-----------|---------|-----------|
| **Frontend Framework** | Next.js | 16.1.6 | Framework React con App Router |
| **UI Library** | React | 19.2.0 | Biblioteca de componentes UI |
| **Language** | TypeScript | 5+ | Tipado estático |
| **Styling** | Tailwind CSS | 4.1.9 | Framework CSS utility-first |
| **UI Components** | shadcn/ui | Latest | Componentes accesibles |
| **State Management** | React Hooks + Context | Built-in | Estado local y global |
| **Forms** | react-hook-form | 7.60.0 | Manejo de formularios |
| **Validation** | Zod | 3.25.76 | Schema validation |
| **Backend** | Next.js API Routes | 16.1.6 | Backend integrado |
| **Database** | Supabase PostgreSQL | Latest | Base de datos relacional |
| **ORM** | Prisma | Latest | Object-Relational Mapping |
| **Realtime** | Supabase Realtime | Latest | Sincronización en tiempo real |
| **Auth** | Supabase Auth | Latest | Autenticación y autorización |
| **LLM** | OpenAI API | GPT-4o | Generación de challenges |
| **LLM** | Anthropic API | Claude 3.5 Sonnet | Generación de challenges |
| **Security Intel** | NVD API | Latest | Base de datos de CVEs |
| **Security Intel** | CISA KEV | Latest | Vulnerabilidades explotadas |
| **Security Intel** | MITRE ATT&CK | Latest | Framework de técnicas de ataque |
| **Hosting** | Vercel | Latest | Hosting y CDN |
| **CI/CD** | GitHub Actions | Latest | Integración continua |

---

## 14. Patrones Arquitectónicos

### 14.1 Patrones Implementados

```mermaid
graph TB
    subgraph "Architectural Patterns"
        P1[Server-Side Rendering<br/>SSR]
        P2[Static Site Generation<br/>SSG]
        P3[API Routes<br/>RESTful]
        P4[Server Components<br/>React 19]
        P5[Client Components<br/>Interactivity]
    end
    
    subgraph "Design Patterns"
        D1[Repository Pattern<br/>Prisma ORM]
        D2[Service Layer<br/>Business Logic]
        D3[Middleware Pattern<br/>Auth & Rate Limiting]
        D4[Observer Pattern<br/>Realtime Subscriptions]
        D5[Factory Pattern<br/>LLM Client Creation]
    end
    
    subgraph "State Management Patterns"
        S1[Context API<br/>Global State]
        S2[React Hooks<br/>Local State]
        S3[Server State<br/>React Query / SWR]
        S4[Realtime State<br/>Supabase Realtime]
    end
    
    P1 --> D1
    P2 --> D1
    P3 --> D2
    P4 --> D2
    P5 --> S1
    
    D1 --> S1
    D2 --> S2
    D3 --> D2
    D4 --> S4
    D5 --> D2
```

---

## 15. Escalabilidad y Performance

### 15.1 Estrategias de Optimización

```mermaid
graph TB
    subgraph "Frontend Optimization"
        F1[Code Splitting<br/>Dynamic Imports]
        F2[Image Optimization<br/>Next.js Image]
        F3[Lazy Loading<br/>Components]
        F4[Memoization<br/>useMemo, useCallback]
    end
    
    subgraph "Backend Optimization"
        B1[Database Indexing<br/>Prisma Indexes]
        B2[Query Optimization<br/>Selective Fields]
        B3[Caching<br/>Research Cache]
        B4[Rate Limiting<br/>Request Throttling]
    end
    
    subgraph "Realtime Optimization"
        R1[Channel Filtering<br/>Specific Events]
        R2[Debouncing<br/>Update Batching]
        R3[Connection Pooling<br/>Supabase]
    end
    
    subgraph "API Optimization"
        A1[Request Timeouts<br/>Prevent Hanging]
        A2[Parallel Requests<br/>Promise.all]
        A3[Error Retry<br/>Exponential Backoff]
    end
    
    F1 --> B1
    F2 --> B2
    F3 --> B3
    F4 --> B4
    
    B1 --> R1
    B2 --> R2
    B3 --> R3
    
    R1 --> A1
    R2 --> A2
    R3 --> A3
```

---

## Conclusión

Esta arquitectura visual proporciona una visión completa del sistema Cyb3rChallenge, mostrando:

✅ **Arquitectura General**: Vista de alto nivel del sistema completo
✅ **Stack Tecnológico**: Todas las tecnologías utilizadas por capa
✅ **Componentes Frontend**: Estructura de componentes React
✅ **Servicios Backend**: Organización de servicios y lógica de negocio
✅ **Base de Datos**: Modelo de datos y relaciones
✅ **Integraciones Externas**: APIs y servicios externos
✅ **Flujos de Datos**: Secuencias de generación y gameplay
✅ **Sincronización Realtime**: Arquitectura de tiempo real
✅ **Seguridad**: Capas de seguridad implementadas
✅ **Despliegue**: Infraestructura y CI/CD
✅ **Agentes**: Estructura de agentes de desarrollo
✅ **Patrones**: Patrones arquitectónicos y de diseño
✅ **Optimización**: Estrategias de performance y escalabilidad

Todos los diagramas están basados en la implementación actual del sistema y reflejan la arquitectura real del proyecto.
