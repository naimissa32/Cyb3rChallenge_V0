# Diagramas de Flujo: Generación de Challenges y Jugadores

## Objetivo

Este documento proporciona diagramas claros y detallados del flujo completo de:
1. **Generación de Challenges**: Desde la idea inicial hasta el challenge guardado
2. **Flujo de Jugadores**: Host jugando, Host facilitando, y Jugadores invitados
3. **Gameplay Completo**: Desde el lobby hasta los resultados finales

---

## 1. Flujo de Generación de Challenges

### 1.1 Flujo Principal de Creación

```mermaid
flowchart TD
    Start([Usuario inicia sesión]) --> Home[Página Principal]
    Home --> Chat[Chat de Generación]
    Chat --> Input[Usuario ingresa prompt]
    Input --> Orchestrator[Chat Orchestrator]
    
    Orchestrator --> CollectParams{¿Parámetros<br/>completos?}
    CollectParams -->|No| AskQuestions[Pregunta parámetros faltantes]
    AskQuestions --> Input
    CollectParams -->|Sí| StartGen[Iniciar Generación]
    
    StartGen --> Research[Research Agent]
    Research --> NVD[Consultar NVD API]
    Research --> CISA[Consultar CISA KEV]
    Research --> MITRE[Consultar MITRE ATT&CK]
    Research --> RSS[Consultar RSS Feeds]
    
    NVD --> BuildContext[Construir Contexto]
    CISA --> BuildContext
    MITRE --> BuildContext
    RSS --> BuildContext
    
    BuildContext --> LLM[AI/LLM Specialist]
    LLM --> Generate[Generar Challenge]
    Generate --> Parse[Parsear Respuesta]
    Parse --> Validate{¿Válido?}
    
    Validate -->|No| Regenerate[Regenerar]
    Regenerate --> LLM
    Validate -->|Sí| SaveDB[Guardar en BD]
    
    SaveDB --> Preview[Vista Previa]
    Preview --> Review{¿Usuario<br/>revisa?}
    Review -->|Editar| Edit[Editar Challenge]
    Edit --> Preview
    Review -->|Aprobar| Saved[Challenge Guardado]
    
    Saved --> Options{¿Qué hacer?}
    Options -->|Jugar Ahora| CreateSession[Crear Sesión de Juego]
    Options -->|Guardar| Library[Ir a Biblioteca]
    Options -->|Compartir| Share[Compartir Link]
    
    CreateSession --> Lobby[Redirigir a Lobby]
    Library --> End1([Fin])
    Share --> End2([Fin])
    Lobby --> GameFlow[Ver Flujo de Juego]
```

### 1.2 Flujo Detallado del Chat Orchestrator

```mermaid
flowchart LR
    Start([Inicio Chat]) --> Greeting[Saludo y Bienvenida]
    Greeting --> Topic[Preguntar Tema]
    Topic --> Focus[Preguntar Enfoque]
    Focus --> Audience[Preguntar Audiencia]
    Audience --> QuestionCount[Preguntar Cantidad de Preguntas]
    QuestionCount --> IncludeCommands{¿Incluir<br/>comandos?}
    IncludeCommands --> WarRoomMode{¿Modo<br/>War Room?}
    WarRoomMode --> Confirm[Confirmar Parámetros]
    Confirm --> Generate[Generar Challenge]
    Generate --> End([Challenge Generado])
```

---

## 2. Flujo de Jugadores: Host Jugando

### 2.1 Flujo Completo Host Jugando

```mermaid
flowchart TD
    Start([Host crea challenge]) --> Create[Crear Challenge]
    Create --> Preview[Vista Previa]
    Preview --> PlayNow[Click 'Play Now']
    PlayNow --> ChooseMode{¿Modo?}
    ChooseMode -->|Play with team| HostPlays[hostParticipates = true]
    ChooseMode -->|Facilitate only| HostFacilitates[hostParticipates = false]
    
    HostPlays --> CreateSession[Crear GameSession]
    CreateSession --> Lobby[Redirigir a Lobby]
    
    Lobby --> WaitPlayers[Esperar Jugadores]
    WaitPlayers --> RealtimeJoin[Realtime: Jugadores se unen]
    RealtimeJoin --> UpdateList[Actualizar Lista]
    UpdateList --> WaitPlayers
    
    WaitPlayers --> StartGame[Click 'Start Game']
    StartGame --> StartAPI[POST /api/game/sessions/[id]/start]
    StartAPI --> CreateHostPlayer[Crear Player para Host]
    CreateHostPlayer --> UpdateStatus[Status = 'playing']
    UpdateStatus --> RealtimeStart[Realtime: Notificar inicio]
    
    RealtimeStart --> Gameplay[Redirigir a Gameplay]
    Gameplay --> LoadQuestion[Cargar Pregunta 1]
    LoadQuestion --> ShowQuestion[Mostrar Pregunta]
    
    ShowQuestion --> Timer[Timer: 60s/90s]
    Timer --> HostAnswer[Host responde]
    HostAnswer --> SubmitAnswer[POST /api/game/sessions/[id]/answer]
    SubmitAnswer --> Validate[Validar Respuesta]
    Validate --> CalculateScore[Calcular Puntos]
    CalculateScore --> UpdateScore[Actualizar Score]
    UpdateScore --> WaitingState[Mostrar Waiting State]
    
    WaitingState --> CheckOthers{¿Todos<br/>respondieron?}
    CheckOthers -->|No| PollProgress[Polling: Verificar progreso]
    PollProgress --> RealtimeUpdate[Realtime: Actualizar progreso]
    RealtimeUpdate --> WaitingState
    CheckOthers -->|Sí| AutoAdvance[Auto-avanzar]
    
    Timer -->|Expira| TimerExpired{Timer<br/>expiró?}
    TimerExpired -->|Sí| AutoSubmit[Auto-submit respuestas faltantes]
    AutoSubmit --> AutoAdvance
    
    AutoAdvance --> NextQuestion[POST /api/game/sessions/[id]/next-question]
    NextQuestion --> CheckFinished{¿Última<br/>pregunta?}
    CheckFinished -->|No| LoadQuestion
    CheckFinished -->|Sí| FinishGame[Status = 'finished']
    FinishGame --> CloseAllSessions[Cerrar todas las sesiones del challenge]
    CloseAllSessions --> Results[Redirigir a Resultados]
    Results --> Leaderboard[Mostrar Leaderboard]
    Leaderboard --> End([Fin])
```

### 2.2 Flujo de Waiting State (Host Jugando)

```mermaid
flowchart LR
    AnswerSubmitted[Respuesta Enviada] --> SetAnswerResult[Set answerResult]
    SetAnswerResult --> ShowWaiting[Mostrar WaitingStateView]
    ShowWaiting --> RealtimeProgress[Realtime: Progreso]
    ShowWaiting --> RealtimeScores[Realtime: Scores]
    ShowWaiting --> RealtimeRanking[Realtime: Ranking]
    
    RealtimeProgress --> UpdateProgress[Actualizar Barra de Progreso]
    RealtimeScores --> UpdateRanking[Actualizar Ranking]
    RealtimeRanking --> UpdateRanking
    
    UpdateProgress --> CheckAll{¿Todos<br/>respondieron?}
    UpdateRanking --> CheckAll
    
    CheckAll -->|Sí| AutoAdvance[Auto-avanzar]
    CheckAll -->|No| CheckTimer{¿Timer<br/>expiró?}
    CheckTimer -->|Sí| AutoAdvance
    CheckTimer -->|No| ShowWaiting
    
    AutoAdvance --> NextQuestion[Siguiente Pregunta]
```

---

## 3. Flujo de Jugadores: Host Facilitando

### 3.1 Flujo Completo Host Facilitando

```mermaid
flowchart TD
    Start([Host crea challenge]) --> Create[Crear Challenge]
    Create --> Preview[Vista Previa]
    Preview --> PlayNow[Click 'Play Now']
    PlayNow --> ChooseMode{¿Modo?}
    ChooseMode -->|Facilitate only| HostFacilitates[hostParticipates = false]
    
    HostFacilitates --> CreateSession[Crear GameSession]
    CreateSession --> Lobby[Redirigir a Lobby]
    
    Lobby --> WaitPlayers[Esperar Jugadores]
    WaitPlayers --> RealtimeJoin[Realtime: Jugadores se unen]
    RealtimeJoin --> UpdateList[Actualizar Lista]
    UpdateList --> WaitPlayers
    
    WaitPlayers --> StartGame[Click 'Start Game']
    StartGame --> StartAPI[POST /api/game/sessions/[id]/start]
    StartAPI --> SkipHostPlayer[NO crear Player para Host]
    SkipHostPlayer --> UpdateStatus[Status = 'playing']
    UpdateStatus --> RealtimeStart[Realtime: Notificar inicio]
    
    RealtimeStart --> FacilitatorView[Mostrar FacilitatorView]
    FacilitatorView --> LoadQuestion[Cargar Pregunta 1]
    LoadQuestion --> ShowQuestion[Mostrar Pregunta]
    ShowQuestion --> ShowPlayers[Mostrar Lista de Jugadores]
    ShowPlayers --> ShowStatus[Mostrar Estado: Respondido/No Respondido]
    
    ShowStatus --> Timer[Timer: 60s/90s]
    Timer --> RealtimeAnswers[Realtime: Respuestas]
    RealtimeAnswers --> UpdateStatus[Actualizar Estado]
    UpdateStatus --> CheckAll{¿Todos<br/>respondieron?}
    
    CheckAll -->|Sí| AutoAdvance[Auto-avanzar]
    CheckAll -->|No| CheckTimer{¿Timer<br/>expiró?}
    CheckTimer -->|Sí| AutoAdvance
    CheckTimer -->|No| ManualAdvance[Botón 'Next Question']
    ManualAdvance --> NextQuestion
    
    AutoAdvance --> NextQuestion[POST /api/game/sessions/[id]/next-question]
    NextQuestion --> CheckFinished{¿Última<br/>pregunta?}
    CheckFinished -->|No| LoadQuestion
    CheckFinished -->|Sí| FinishGame[Status = 'finished']
    FinishGame --> CloseAllSessions[Cerrar todas las sesiones]
    CloseAllSessions --> Results[Redirigir a Resultados]
    Results --> Leaderboard[Mostrar Leaderboard]
    Leaderboard --> End([Fin])
```

---

## 4. Flujo de Jugadores: Jugador Invitado

### 4.1 Flujo Completo Jugador Invitado

```mermaid
flowchart TD
    Start([Jugador recibe link]) --> OpenLink[Abrir Link]
    OpenLink --> PlayPage[Página /challenges/[id]/play]
    PlayPage --> JoinGame[Click 'Join Game']
    JoinGame --> CreateSession[Crear GameSession]
    CreateSession --> Lobby[Redirigir a Lobby]
    
    Lobby --> EnterName[Ingresar Nombre]
    EnterName --> ValidateName[Validar Nombre]
    ValidateName -->|Inválido| ShowError[Mostrar Error]
    ShowError --> EnterName
    ValidateName -->|Válido| JoinAPI[POST /api/game/sessions/[id]/join]
    
    JoinAPI --> CreatePlayer[Crear Player]
    CreatePlayer --> SaveLocalStorage[Guardar playerId en localStorage]
    SaveLocalStorage --> RealtimeJoin[Realtime: Notificar join]
    RealtimeJoin --> UpdateLobby[Actualizar Lobby]
    
    UpdateLobby --> WaitHost[Esperar Host]
    WaitHost --> RealtimeStart[Realtime: Status = 'playing']
    RealtimeStart --> AutoRedirect[Redirigir a Gameplay]
    
    AutoRedirect --> Gameplay[GameplayView]
    Gameplay --> LoadQuestion[Cargar Pregunta Actual]
    LoadQuestion --> ShowQuestion[Mostrar Pregunta]
    
    ShowQuestion --> Timer[Timer: 60s/90s]
    Timer --> PlayerAnswer[Player responde]
    PlayerAnswer --> SubmitAnswer[POST /api/game/sessions/[id]/answer]
    SubmitAnswer --> Validate[Validar Respuesta]
    Validate --> CalculateScore[Calcular Puntos]
    CalculateScore --> UpdateScore[Actualizar Score]
    UpdateScore --> WaitingState[Mostrar Waiting State]
    
    WaitingState --> RealtimeProgress[Realtime: Progreso]
    WaitingState --> RealtimeScores[Realtime: Scores]
    WaitingState --> RealtimeRanking[Realtime: Ranking]
    
    RealtimeProgress --> WaitOthers[Esperar otros jugadores]
    WaitOthers --> RealtimeAdvance[Realtime: currentQuestion cambia]
    RealtimeAdvance --> NextQuestion[Cargar Siguiente Pregunta]
    
    NextQuestion --> CheckFinished{¿Última<br/>pregunta?}
    CheckFinished -->|No| ShowQuestion
    CheckFinished -->|Sí| FinishGame[Status = 'finished']
    FinishGame --> Results[Redirigir a Resultados]
    Results --> Leaderboard[Mostrar Leaderboard]
    Leaderboard --> End([Fin])
```

---

## 5. Flujo de Sincronización en Tiempo Real

### 5.1 Sincronización Completa con Supabase Realtime

```mermaid
flowchart TD
    Start([Inicio de Sesión]) --> Subscribe[Suscribirse a Realtime]
    
    Subscribe --> Channel1[Channel: game_sessions]
    Subscribe --> Channel2[Channel: players]
    Subscribe --> Channel3[Channel: responses]
    
    Channel1 --> Event1{Evento}
    Event1 -->|UPDATE status| StatusChange[Status cambió]
    Event1 -->|UPDATE current_question| QuestionChange[Pregunta cambió]
    
    StatusChange --> CheckStatus{¿Nuevo<br/>status?}
    CheckStatus -->|playing| RedirectGameplay[Redirigir a Gameplay]
    CheckStatus -->|finished| RedirectResults[Redirigir a Resultados]
    
    QuestionChange --> FetchSession[fetchSession]
    FetchSession --> ResetStates[Resetear Estados]
    ResetStates --> LoadNewQuestion[Cargar Nueva Pregunta]
    
    Channel2 --> Event2{Evento}
    Event2 -->|INSERT| PlayerJoined[Jugador se unió]
    Event2 -->|DELETE| PlayerLeft[Jugador se fue]
    Event2 -->|UPDATE score| ScoreUpdated[Score actualizado]
    
    PlayerJoined --> UpdatePlayerList[Actualizar Lista de Jugadores]
    PlayerLeft --> UpdatePlayerList
    ScoreUpdated --> UpdateRanking[Actualizar Ranking]
    
    Channel3 --> Event3{Evento}
    Event3 -->|INSERT| ResponseAdded[Respuesta agregada]
    ResponseAdded --> UpdateProgress[Actualizar Progreso]
    UpdateProgress --> CheckAllAnswered{¿Todos<br/>respondieron?}
    CheckAllAnswered -->|Sí| TriggerAdvance[Trigger Auto-advance]
    
    RedirectGameplay --> End1([Gameplay])
    RedirectResults --> End2([Resultados])
    LoadNewQuestion --> End3([Nueva Pregunta])
    UpdatePlayerList --> End4([Lobby Actualizado])
    UpdateRanking --> End5([Ranking Actualizado])
    TriggerAdvance --> End6([Auto-avance])
```

---

## 6. Estados y Transiciones del Sistema

### 6.1 Estados de GameSession

```mermaid
stateDiagram-v2
    [*] --> lobby: Crear Sesión
    lobby --> playing: Host inicia juego
    playing --> playing: Avanzar pregunta
    playing --> finished: Última pregunta completada
    finished --> [*]: Cerrar sesión
    
    note right of lobby
        - Jugadores pueden unirse
        - Host puede iniciar
        - Status: 'lobby'
    end note
    
    note right of playing
        - Jugadores responden
        - Timer activo
        - Status: 'playing'
    end note
    
    note right of finished
        - Todas las sesiones se cierran
        - Resultados disponibles
        - Status: 'finished'
    end note
```

### 6.2 Estados del Jugador

```mermaid
stateDiagram-v2
    [*] --> NotJoined: Recibe link
    NotJoined --> Joining: Ingresa nombre
    Joining --> Joined: Join exitoso
    Joined --> Waiting: En lobby
    Waiting --> Playing: Juego inicia
    Playing --> Answering: Viendo pregunta
    Answering --> Answered: Envió respuesta
    Answered --> WaitingNext: Esperando otros
    WaitingNext --> Answering: Nueva pregunta
    Answering --> Finished: Última pregunta
    Finished --> ViewingResults: Viendo resultados
    ViewingResults --> [*]
    
    note right of Answered
        - Waiting State activo
        - Progreso en tiempo real
        - Ranking actualizado
    end note
```

---

## 7. Flujo de Datos: API y Base de Datos

### 7.1 Flujo de Creación de Challenge

```mermaid
sequenceDiagram
    participant U as Usuario
    participant C as Chat UI
    participant O as Chat Orchestrator
    participant R as Research Agent
    participant L as LLM Specialist
    participant DB as Database
    
    U->>C: Ingresa prompt
    C->>O: POST /api/conversation
    O->>O: Recolectar parámetros
    O->>C: Pregunta parámetros faltantes
    C->>U: Muestra pregunta
    U->>C: Responde
    C->>O: Envía respuesta
    
    O->>O: Parámetros completos
    O->>R: Iniciar investigación
    R->>R: Consultar APIs (NVD, CISA, MITRE, RSS)
    R->>O: Retorna contexto
    
    O->>L: Generar challenge
    L->>L: Construir prompt
    L->>L: Llamar LLM API
    L->>O: Retorna challenge generado
    
    O->>DB: Guardar challenge
    DB->>O: Retorna challenge ID
    O->>C: Retorna challenge
    C->>U: Muestra vista previa
    
    U->>C: Aprobar challenge
    C->>U: Challenge guardado
```

### 7.2 Flujo de Creación de Sesión de Juego

```mermaid
sequenceDiagram
    participant H as Host
    participant UI as Challenge Preview
    participant API as /api/game/sessions
    participant DB as Database
    participant R as Realtime
    
    H->>UI: Click 'Play Now'
    UI->>UI: Validar challenge guardado
    UI->>API: POST /api/game/sessions
    Note over API: challengeId, hostParticipates
    
    API->>DB: Verificar challenge existe
    DB->>API: Challenge válido
    API->>DB: Crear GameSession
    DB->>API: Retorna sessionId
    
    API->>R: Notificar creación (opcional)
    API->>UI: Retorna sessionId
    UI->>H: Redirigir a /game/lobby/[sessionId]
```

### 7.3 Flujo de Unión de Jugador

```mermaid
sequenceDiagram
    participant P as Player
    participant UI as Game Lobby
    participant API as /api/game/sessions/[id]/join
    participant DB as Database
    participant R as Realtime
    
    P->>UI: Ingresa nombre
    UI->>UI: Validar nombre
    UI->>API: POST /api/game/sessions/[id]/join
    Note over API: name
    
    API->>DB: Verificar sesión existe
    DB->>API: Sesión válida
    API->>DB: Verificar nombre único
    API->>DB: Crear Player
    DB->>API: Retorna playerId
    
    API->>R: INSERT en players table
    R->>UI: Realtime: Player joined
    UI->>UI: Actualizar lista
    
    API->>UI: Retorna playerId
    UI->>P: Guardar playerId en localStorage
```

### 7.4 Flujo de Inicio de Juego

```mermaid
sequenceDiagram
    participant H as Host
    participant UI as Game Lobby
    participant API as /api/game/sessions/[id]/start
    participant DB as Database
    participant R as Realtime
    participant P as Players
    
    H->>UI: Click 'Start Game'
    UI->>API: POST /api/game/sessions/[id]/start
    
    API->>DB: Verificar host
    API->>DB: Verificar status = 'lobby'
    API->>DB: Verificar jugadores presentes
    
    alt hostParticipates = true
        API->>DB: Crear Player para Host
    else hostParticipates = false
        API->>DB: NO crear Player
    end
    
    API->>DB: UPDATE status = 'playing'
    API->>DB: UPDATE startedAt = now()
    API->>DB: UPDATE currentQuestion = 0
    
    DB->>R: UPDATE en game_sessions
    R->>UI: Realtime: Status changed
    R->>P: Realtime: Status changed
    
    UI->>H: Redirigir a /game/play/[sessionId]
    P->>P: Redirigir a /game/play/[sessionId]
```

### 7.5 Flujo de Respuesta y Avance

```mermaid
sequenceDiagram
    participant P as Player
    participant UI as GameplayView
    participant API as /api/game/sessions/[id]/answer
    participant DB as Database
    participant R as Realtime
    participant H as Host
    
    P->>UI: Selecciona respuesta
    P->>UI: Click 'Submit Answer'
    UI->>API: POST /api/game/sessions/[id]/answer
    
    API->>DB: Verificar pregunta actual
    API->>DB: Verificar no respondida
    API->>DB: Validar respuesta
    API->>DB: Calcular puntos
    API->>DB: Crear Response
    API->>DB: UPDATE Player.score
    
    DB->>R: INSERT en responses
    DB->>R: UPDATE en players
    R->>UI: Realtime: Response added
    R->>UI: Realtime: Score updated
    
    API->>UI: Retorna validación y puntos
    UI->>P: Mostrar Waiting State
    
    UI->>UI: Polling: Verificar allPlayersAnswered
    UI->>API: GET /api/game/sessions/[id]
    API->>UI: Retorna allPlayersAnswered = true
    
    alt Host
        UI->>API: POST /api/game/sessions/[id]/next-question
        API->>DB: UPDATE currentQuestion++
        DB->>R: UPDATE en game_sessions
        R->>UI: Realtime: Question changed
        R->>P: Realtime: Question changed
        UI->>UI: Resetear estados
        UI->>P: Cargar nueva pregunta
    end
```

---

## 8. Diagrama de Componentes y Vistas

### 8.1 Vistas y Rutas

```mermaid
graph TD
    Home[/] --> Chat[ChallengeChat]
    Home --> Library[ChallengesLibrary]
    
    Chat --> Preview[ChallengePreview]
    Preview --> Detail[ChallengeDetail]
    Preview --> Play[ChallengePlayView]
    
    Detail --> Edit[Editar Challenge]
    Detail --> Delete[Eliminar Challenge]
    Detail --> Play
    
    Play --> CreateSession[POST /api/game/sessions]
    CreateSession --> Lobby[/game/lobby/[sessionId]]
    
    Lobby --> GameLobby[GameLobby Component]
    GameLobby --> StartGame[POST /api/game/sessions/[id]/start]
    StartGame --> Gameplay[/game/play/[sessionId]]
    
    Gameplay --> GameplayView[GameplayView]
    Gameplay --> FacilitatorView[FacilitatorView]
    
    GameplayView --> WaitingState[WaitingStateView]
    WaitingState --> TeamProgress[TeamProgressBar]
    WaitingState --> PartialRanking[PartialRanking]
    
    GameplayView --> NextQuestion[POST /api/game/sessions/[id]/next-question]
    NextQuestion --> CheckFinished{¿Última?}
    CheckFinished -->|Sí| Results[/results/[sessionId]]
    CheckFinished -->|No| Gameplay
    
    Results --> ResultsView[ResultsView]
    ResultsView --> Leaderboard[Mostrar Leaderboard]
```

---

## 9. Flujo de Validaciones y Seguridad

### 9.1 Validaciones en el Flujo

```mermaid
flowchart TD
    Start([Acción del Usuario]) --> Auth{¿Autenticado?}
    Auth -->|No| RedirectLogin[Redirigir a Login]
    Auth -->|Sí| CheckAction{¿Acción?}
    
    CheckAction -->|Crear Sesión| ValidateChallenge{¿Challenge<br/>existe?}
    ValidateChallenge -->|No| Error1[Error: Challenge not found]
    ValidateChallenge -->|Sí| CheckArchived{¿Archivado?}
    CheckArchived -->|Sí| Error2[Error: Cannot create session]
    CheckArchived -->|No| CreateSession[Crear Sesión]
    
    CheckAction -->|Unirse| ValidateSession{¿Sesión<br/>existe?}
    ValidateSession -->|No| Error3[Error: Session not found]
    ValidateSession -->|Sí| CheckStatus{¿Status?}
    CheckStatus -->|playing/finished| Error4[Error: Cannot join]
    CheckStatus -->|lobby| ValidateName{¿Nombre<br/>válido?}
    ValidateName -->|No| Error5[Error: Invalid name]
    ValidateName -->|Sí| CheckUnique{¿Nombre<br/>único?}
    CheckUnique -->|No| Error6[Error: Name exists]
    CheckUnique -->|Sí| JoinSession[Unirse a Sesión]
    
    CheckAction -->|Iniciar| CheckHost{¿Es Host?}
    CheckHost -->|No| Error7[Error: Only host can start]
    CheckHost -->|Sí| CheckLobby{¿Status = lobby?}
    CheckLobby -->|No| Error8[Error: Cannot start]
    CheckLobby -->|Sí| CheckPlayers{¿Hay jugadores?}
    CheckPlayers -->|No| Error9[Error: Need players]
    CheckPlayers -->|Sí| StartGame[Iniciar Juego]
    
    CheckAction -->|Responder| CheckPlaying{¿Status = playing?}
    CheckPlaying -->|No| Error10[Error: Not playing]
    CheckPlaying -->|Sí| CheckCurrent{¿Pregunta actual?}
    CheckCurrent -->|No| Error11[Error: Wrong question]
    CheckCurrent -->|Sí| CheckAnswered{¿Ya respondió?}
    CheckAnswered -->|Sí| Error12[Error: Already answered]
    CheckAnswered -->|No| SubmitAnswer[Enviar Respuesta]
    
    CheckAction -->|Avanzar| CheckHost2{¿Es Host?}
    CheckHost2 -->|No| Error13[Error: Only host can advance]
    CheckHost2 -->|Sí| CheckPlaying2{¿Status = playing?}
    CheckPlaying2 -->|No| Error14[Error: Not playing]
    CheckPlaying2 -->|Sí| AdvanceQuestion[Avanzar Pregunta]
```

---

## 10. Resumen de Flujos Principales

### 10.1 Flujo Host Jugando (Resumen)

```
1. Crear Challenge → 2. Preview → 3. Play Now (hostParticipates=true)
   → 4. Lobby → 5. Start Game → 6. GameplayView
   → 7. Responder → 8. Waiting State → 9. Auto-advance
   → 10. Siguiente Pregunta → 11. Repetir 7-10
   → 12. Última Pregunta → 13. Resultados
```

### 10.2 Flujo Host Facilitando (Resumen)

```
1. Crear Challenge → 2. Preview → 3. Play Now (hostParticipates=false)
   → 4. Lobby → 5. Start Game → 6. FacilitatorView
   → 7. Observar Jugadores → 8. Ver Progreso → 9. Auto/Manual Advance
   → 10. Siguiente Pregunta → 11. Repetir 7-10
   → 12. Última Pregunta → 13. Resultados
```

### 10.3 Flujo Jugador Invitado (Resumen)

```
1. Recibir Link → 2. /challenges/[id]/play → 3. Join Game
   → 4. Lobby → 5. Ingresar Nombre → 6. Unirse
   → 7. Esperar Host → 8. Auto-redirect a Gameplay
   → 9. Responder → 10. Waiting State → 11. Esperar Avance
   → 12. Siguiente Pregunta → 13. Repetir 9-12
   → 14. Última Pregunta → 15. Resultados
```

---

## 11. Puntos Clave de Sincronización

### 11.1 Eventos Realtime Críticos

1. **Jugador se une**: `INSERT` en `players` table
   - Todos los clientes actualizan lista

2. **Juego inicia**: `UPDATE` en `game_sessions` (status = 'playing')
   - Todos los clientes redirigen a gameplay

3. **Pregunta avanza**: `UPDATE` en `game_sessions` (current_question++)
   - Todos los clientes cargan nueva pregunta

4. **Respuesta enviada**: `INSERT` en `responses` table
   - Actualiza progreso en waiting state

5. **Score actualizado**: `UPDATE` en `players` (score++)
   - Actualiza ranking en tiempo real

6. **Juego termina**: `UPDATE` en `game_sessions` (status = 'finished')
   - Todos los clientes redirigen a resultados

---

## 12. Casos de Uso Específicos

### 12.1 Host Crea y Juega Inmediatamente

```
Usuario → Chat → Genera Challenge → Preview → Play Now (hostParticipates=true)
→ Sesión creada → Lobby → Start Game → GameplayView
→ Host responde → Waiting State → Auto-advance → Resultados
```

### 12.2 Host Crea y Comparte

```
Usuario → Chat → Genera Challenge → Preview → Guardar
→ Compartir Link → Otros usuarios → /challenges/[id]/play
→ Join Game → Lobby → Start Game → Gameplay
```

### 12.3 Host Facilita sin Jugar

```
Usuario → Chat → Genera Challenge → Preview → Play Now (hostParticipates=false)
→ Sesión creada → Lobby → Start Game → FacilitatorView
→ Observa jugadores → Controla avance → Resultados
```

---

## Notas Técnicas

### Tecnologías de Sincronización

- **Supabase Realtime**: Para sincronización en tiempo real
  - Canales: `game_sessions`, `players`, `responses`
  - Eventos: `INSERT`, `UPDATE`, `DELETE`

- **Polling**: Para verificar estado cuando Realtime no es suficiente
  - Intervalo: 2 segundos
  - Uso: Verificar `allPlayersAnswered`

### Validaciones Críticas

1. **SessionId**: Siempre validar antes de redirigir
2. **Status**: Verificar estado antes de acciones
3. **Host**: Solo host puede iniciar/avanzar
4. **Pregunta Actual**: Solo se puede responder pregunta actual
5. **Ya Respondido**: Prevenir doble respuesta

### Manejo de Errores

- **404 Session Not Found**: Redirigir a challenges
- **403 Forbidden**: Mostrar error y prevenir acción
- **400 Validation Error**: Mostrar mensaje específico
- **500 Internal Error**: Loggear y mostrar mensaje genérico

---

## Conclusión

Este documento proporciona una visión completa de todos los flujos del sistema, desde la generación de challenges hasta el gameplay completo. Los diagramas muestran claramente:

- ✅ Flujo de generación de challenges
- ✅ Flujo de host jugando
- ✅ Flujo de host facilitando
- ✅ Flujo de jugadores invitados
- ✅ Sincronización en tiempo real
- ✅ Validaciones y seguridad
- ✅ Estados y transiciones

Todos los flujos están implementados y funcionando en tiempo real con Supabase Realtime.

---

## 13. Diagrama de Resumen Visual

### 13.1 Vista General del Sistema Completo

```mermaid
graph TB
    subgraph "Fase 1: Generación"
        A[Usuario] --> B[Chat de Generación]
        B --> C[Research Agent]
        C --> D[LLM Specialist]
        D --> E[Challenge Generado]
        E --> F[Vista Previa]
    end
    
    subgraph "Fase 2: Creación de Sesión"
        F --> G{¿Modo?}
        G -->|Play| H[hostParticipates=true]
        G -->|Facilitate| I[hostParticipates=false]
        H --> J[Crear GameSession]
        I --> J
    end
    
    subgraph "Fase 3: Lobby"
        J --> K[Game Lobby]
        K --> L[Jugadores se unen]
        L --> M[Realtime: Actualizar lista]
        M --> N[Host inicia juego]
    end
    
    subgraph "Fase 4: Gameplay"
        N --> O{¿Host juega?}
        O -->|Sí| P[GameplayView]
        O -->|No| Q[FacilitatorView]
        P --> R[Responder Preguntas]
        Q --> S[Observar y Controlar]
        R --> T[Waiting State]
        T --> U[Auto-advance]
        U --> V{¿Última?}
        V -->|No| R
        V -->|Sí| W[Resultados]
        S --> U
    end
    
    subgraph "Fase 5: Resultados"
        W --> X[Leaderboard]
        X --> Y[Cerrar todas las sesiones]
        Y --> Z[Fin]
    end
```

### 13.2 Flujo de Datos en Tiempo Real

```mermaid
graph LR
    subgraph "Backend"
        DB[(Database)]
        API[API Routes]
        RT[Supabase Realtime]
    end
    
    subgraph "Frontend Host"
        HL[Game Lobby]
        GV[GameplayView]
        FV[FacilitatorView]
    end
    
    subgraph "Frontend Player"
        PL[Game Lobby]
        PV[GameplayView]
    end
    
    DB -->|Query| API
    API -->|Response| HL
    API -->|Response| PL
    API -->|Response| GV
    API -->|Response| PV
    
    DB -->|Changes| RT
    RT -->|Broadcast| HL
    RT -->|Broadcast| PL
    RT -->|Broadcast| GV
    RT -->|Broadcast| PV
    RT -->|Broadcast| FV
    
    HL -->|Actions| API
    PL -->|Actions| API
    GV -->|Actions| API
    PV -->|Actions| API
    FV -->|Actions| API
```

### 13.3 Comparación: Host Jugando vs Facilitando

```mermaid
graph TD
    Start([Host crea sesión]) --> Choose{¿Modo?}
    
    Choose -->|Play with team| HostPlays[hostParticipates = true]
    Choose -->|Facilitate only| HostFacilitates[hostParticipates = false]
    
    HostPlays --> CreatePlayer1[Crear Player para Host]
    HostFacilitates --> SkipPlayer[NO crear Player]
    
    CreatePlayer1 --> Gameplay1[GameplayView]
    SkipPlayer --> Facilitator1[FacilitatorView]
    
    Gameplay1 --> Answer1[Host responde preguntas]
    Facilitator1 --> Observe1[Host observa jugadores]
    
    Answer1 --> Waiting1[Waiting State]
    Observe1 --> Control1[Controla avance]
    
    Waiting1 --> AutoAdvance1[Auto-advance cuando todos responden]
    Control1 --> ManualAdvance1[Manual o Auto-advance]
    
    AutoAdvance1 --> Next1[Siguiente Pregunta]
    ManualAdvance1 --> Next1
    
    Next1 --> Check1{¿Última?}
    Check1 -->|No| Gameplay1
    Check1 -->|Sí| Results1[Resultados]
    
    Results1 --> End([Fin])
```

---

## 14. Tabla de Comparación de Flujos

| Aspecto | Host Jugando | Host Facilitando | Jugador Invitado |
|---------|--------------|------------------|------------------|
| **Crear Sesión** | ✅ Sí | ✅ Sí | ❌ No |
| **Iniciar Juego** | ✅ Sí | ✅ Sí | ❌ No |
| **Crear Player** | ✅ Sí (automático) | ❌ No | ✅ Sí (al unirse) |
| **Responder Preguntas** | ✅ Sí | ❌ No | ✅ Sí |
| **Ver Waiting State** | ✅ Sí | ❌ No | ✅ Sí |
| **Controlar Avance** | ✅ Sí (auto/manual) | ✅ Sí (auto/manual) | ❌ No |
| **Ver FacilitatorView** | ❌ No | ✅ Sí | ❌ No |
| **Ver Progreso Jugadores** | ✅ Sí (en waiting) | ✅ Sí (siempre) | ✅ Sí (en waiting) |
| **Ver Ranking** | ✅ Sí (en waiting) | ✅ Sí (siempre) | ✅ Sí (en waiting) |

---

## 15. Puntos de Entrada y Salida

### 15.1 Puntos de Entrada al Sistema

1. **Home Page** (`/`)
   - Chat de generación
   - Biblioteca de challenges

2. **Challenge Play Page** (`/challenges/[id]/play`)
   - Vista pública del challenge
   - Botón "Join Game"

3. **Game Lobby** (`/game/lobby/[sessionId]`)
   - Link compartido
   - Código de juego (futuro)

### 15.2 Puntos de Salida del Sistema

1. **Resultados** (`/results/[sessionId]`)
   - Leaderboard final
   - Resumen de respuestas

2. **Biblioteca de Challenges** (`/challenges`)
   - Después de crear challenge
   - Después de error en sesión

3. **Home Page** (`/`)
   - Después de cerrar sesión
   - Navegación manual

---

## 16. Flujo de Errores y Recuperación

### 16.1 Manejo de Errores en el Flujo

```mermaid
flowchart TD
    Error([Error Detectado]) --> Type{¿Tipo?}
    
    Type -->|404 Session Not Found| Redirect1[Redirigir a /challenges]
    Type -->|403 Forbidden| ShowError1[Mostrar Error]
    Type -->|400 Validation| ShowError2[Mostrar Error Específico]
    Type -->|500 Internal| ShowError3[Mostrar Error Genérico]
    
    Redirect1 --> End1([Fin])
    ShowError1 --> Retry1{¿Reintentar?}
    ShowError2 --> Retry2{¿Reintentar?}
    ShowError3 --> Retry3{¿Reintentar?}
    
    Retry1 -->|Sí| Action1[Reintentar Acción]
    Retry2 -->|Sí| Action2[Reintentar Acción]
    Retry3 -->|Sí| Action3[Reintentar Acción]
    
    Retry1 -->|No| End2([Fin])
    Retry2 -->|No| End3([Fin])
    Retry3 -->|No| End4([Fin])
    
    Action1 --> Error
    Action2 --> Error
    Action3 --> Error
```

---

## 17. Checklist de Verificación de Flujos

### 17.1 Flujo de Generación

- [ ] Usuario puede iniciar chat
- [ ] Chat Orchestrator pregunta parámetros
- [ ] Research Agent consulta APIs
- [ ] LLM genera challenge
- [ ] Challenge se guarda en BD
- [ ] Vista previa se muestra
- [ ] Usuario puede editar
- [ ] Usuario puede aprobar

### 17.2 Flujo Host Jugando

- [ ] Host puede crear sesión
- [ ] hostParticipates = true se guarda
- [ ] Host puede iniciar juego
- [ ] Player se crea para host
- [ ] Host puede responder
- [ ] Waiting state se muestra
- [ ] Auto-advance funciona
- [ ] Resultados se muestran

### 17.3 Flujo Host Facilitando

- [ ] Host puede crear sesión
- [ ] hostParticipates = false se guarda
- [ ] Host puede iniciar juego
- [ ] NO se crea Player para host
- [ ] FacilitatorView se muestra
- [ ] Host puede ver progreso
- [ ] Host puede avanzar manualmente
- [ ] Auto-advance funciona
- [ ] Resultados se muestran

### 17.4 Flujo Jugador Invitado

- [ ] Jugador puede abrir link
- [ ] Jugador puede ingresar nombre
- [ ] Validación de nombre funciona
- [ ] Player se crea correctamente
- [ ] Realtime actualiza lobby
- [ ] Auto-redirect a gameplay funciona
- [ ] Jugador puede responder
- [ ] Waiting state se muestra
- [ ] Realtime actualiza progreso
- [ ] Auto-avance funciona
- [ ] Resultados se muestran

### 17.5 Sincronización en Tiempo Real

- [ ] Jugadores aparecen en tiempo real
- [ ] Inicio de juego se sincroniza
- [ ] Cambio de pregunta se sincroniza
- [ ] Progreso se actualiza en tiempo real
- [ ] Scores se actualizan en tiempo real
- [ ] Ranking se actualiza en tiempo real
- [ ] Cierre de sesión se sincroniza

---

## Conclusión Final

Este documento proporciona una visión completa y clara de todos los flujos del sistema Cyb3rChallenge. Los diagramas muestran:

✅ **Generación de Challenges**: Flujo completo desde el prompt hasta el challenge guardado
✅ **Host Jugando**: Flujo completo con el host como participante
✅ **Host Facilitando**: Flujo completo con el host como observador/controlador
✅ **Jugador Invitado**: Flujo completo desde el link hasta los resultados
✅ **Sincronización en Tiempo Real**: Cómo funciona la sincronización con Supabase Realtime
✅ **Validaciones y Seguridad**: Todas las validaciones críticas en el flujo
✅ **Manejo de Errores**: Cómo se manejan los errores en cada punto

Todos los flujos están implementados y funcionando correctamente en tiempo real.
