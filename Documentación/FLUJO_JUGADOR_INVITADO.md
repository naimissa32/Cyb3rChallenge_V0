# Diagrama de Flujo: Jugador Invitado

## Objetivo

Este documento proporciona un diagrama de flujo detallado y visual del proceso completo que sigue un **jugador invitado** desde que recibe el link del challenge hasta que ve los resultados finales.

---

## 1. Flujo Principal del Jugador Invitado

### 1.1 Diagrama de Flujo Completo

```mermaid
flowchart TD
    Start([Jugador recibe link compartido]) --> OpenLink[Abrir link en navegador]
    OpenLink --> PlayPage[Página: /challenges/[id]/play]
    
    PlayPage --> ShowChallenge[Mostrar información del challenge]
    ShowChallenge --> ShowTitle[Título del challenge]
    ShowChallenge --> ShowScenario[Escenario del challenge]
    ShowChallenge --> ShowQuestions[Información de preguntas]
    
    ShowChallenge --> JoinButton[Botón: 'Join Game']
    JoinButton --> ClickJoin[Click en 'Join Game']
    
    ClickJoin --> CreateSession[POST /api/game/sessions]
    CreateSession --> ValidateChallenge{¿Challenge<br/>existe?}
    
    ValidateChallenge -->|No| Error1[Error: Challenge not found]
    Error1 --> ShowError1[Mostrar error al usuario]
    ShowError1 --> End1([Fin])
    
    ValidateChallenge -->|Sí| CheckArchived{¿Challenge<br/>archivado?}
    CheckArchived -->|Sí| Error2[Error: Challenge archived]
    Error2 --> ShowError2[Mostrar error]
    ShowError2 --> End2([Fin])
    
    CheckArchived -->|No| CreateGameSession[Crear GameSession]
    CreateGameSession --> GetSessionId[Obtener sessionId]
    GetSessionId --> RedirectLobby[Redirigir a /game/lobby/[sessionId]]
    
    RedirectLobby --> LobbyPage[Página: Game Lobby]
    LobbyPage --> ShowLobbyInfo[Mostrar información del lobby]
    ShowLobbyInfo --> ShowChallengeTitle[Título del challenge]
    ShowLobbyInfo --> ShowPlayersList[Lista de jugadores]
    ShowLobbyInfo --> ShowWaiting[Esperando a que el host inicie...]
    
    ShowLobbyInfo --> JoinForm[Formulario: Ingresar nombre]
    JoinForm --> EnterName[Campo: Nombre del jugador]
    EnterName --> ValidateName{¿Nombre<br/>válido?}
    
    ValidateName -->|No| ShowNameError[Mostrar error de validación]
    ShowNameError --> EnterName
    
    ValidateName -->|Sí| SubmitJoin[Click: 'Join Game']
    SubmitJoin --> JoinAPI[POST /api/game/sessions/[id]/join]
    
    JoinAPI --> CheckSession{¿Sesión<br/>existe?}
    CheckSession -->|No| Error3[Error: Session not found]
    Error3 --> ShowError3[Mostrar error]
    ShowError3 --> RedirectChallenges[Redirigir a /challenges]
    RedirectChallenges --> End3([Fin])
    
    CheckSession -->|Sí| CheckStatus{¿Status?}
    CheckStatus -->|playing/finished| Error4[Error: Cannot join]
    Error4 --> ShowError4[Mostrar error]
    ShowError4 --> End4([Fin])
    
    CheckStatus -->|lobby| CheckNameUnique{¿Nombre<br/>único?}
    CheckNameUnique -->|No| Error5[Error: Name already exists]
    Error5 --> ShowError5[Mostrar error]
    ShowError5 --> EnterName
    
    CheckNameUnique -->|Sí| CreatePlayer[Crear Player en BD]
    CreatePlayer --> SavePlayerId[Guardar playerId en localStorage]
    SavePlayerId --> RealtimeJoin[Realtime: INSERT en players table]
    
    RealtimeJoin --> UpdateLobby[Actualizar lista de jugadores]
    UpdateLobby --> ShowInList[Mostrar jugador en lista]
    ShowInList --> WaitHost[Esperar a que host inicie]
    
    WaitHost --> RealtimeStatus[Realtime: Escuchar cambios en game_sessions]
    RealtimeStatus --> CheckStatusChange{¿Status<br/>cambió?}
    
    CheckStatusChange -->|No| WaitHost
    CheckStatusChange -->|playing| AutoRedirect[Redirigir automáticamente]
    CheckStatusChange -->|finished| RedirectResults[Redirigir a resultados]
    RedirectResults --> ResultsPage[Página: /results/[sessionId]]
    ResultsPage --> End5([Fin])
    
    AutoRedirect --> GameplayPage[Página: /game/play/[sessionId]]
    GameplayPage --> GameplayView[Componente: GameplayView]
    
    GameplayView --> FetchSession[GET /api/game/sessions/[id]]
    FetchSession --> LoadSession[Cargar datos de sesión]
    LoadSession --> GetCurrentQuestion[Obtener pregunta actual]
    GetCurrentQuestion --> ShowQuestion[Mostrar pregunta en UI]
    
    ShowQuestion --> SetupRealtime[Suscribirse a Realtime]
    SetupRealtime --> Channel1[Channel: game_sessions]
    SetupRealtime --> Channel2[Channel: players]
    SetupRealtime --> Channel3[Channel: responses]
    
    ShowQuestion --> DisplayQuestion[Mostrar pregunta]
    DisplayQuestion --> ShowQuestionText[Texto de la pregunta]
    DisplayQuestion --> ShowOptions[Opciones de respuesta]
    DisplayQuestion --> ShowTimer[Timer: 60s o 90s]
    
    ShowOptions --> SelectAnswer[Seleccionar respuesta]
    SelectAnswer --> MultipleChoice{¿Tipo de<br/>pregunta?}
    
    MultipleChoice -->|multiple-choice| SelectOption[Seleccionar opción]
    MultipleChoice -->|open-ended| EnterText[Ingresar texto/comando]
    
    SelectOption --> SubmitButton[Botón: 'Submit Answer']
    EnterText --> SubmitButton
    
    SubmitButton --> ValidateAnswer{¿Respuesta<br/>válida?}
    ValidateAnswer -->|No| ShowValidationError[Mostrar error]
    ShowValidationError --> SelectAnswer
    
    ValidateAnswer -->|Sí| ClickSubmit[Click: 'Submit Answer']
    ClickSubmit --> SetAnswered[Set isAnswered = true]
    SetAnswered --> SubmitAPI[POST /api/game/sessions/[id]/answer]
    
    SubmitAPI --> CheckCurrentQuestion{¿Pregunta<br/>actual?}
    CheckCurrentQuestion -->|No| Error6[Error: Wrong question]
    Error6 --> ShowError6[Mostrar error]
    ShowError6 --> End6([Fin])
    
    CheckCurrentQuestion -->|Sí| CheckAlreadyAnswered{¿Ya<br/>respondió?}
    CheckAlreadyAnswered -->|Sí| Error7[Error: Already answered]
    Error7 --> ShowError7[Mostrar error]
    ShowError7 --> End7([Fin])
    
    CheckAlreadyAnswered -->|No| ValidateResponse[Validar respuesta]
    ValidateResponse --> CalculateScore[Calcular puntos]
    CalculateScore --> SaveResponse[Guardar Response en BD]
    SaveResponse --> UpdatePlayerScore[Actualizar score del Player]
    
    UpdatePlayerScore --> RealtimeResponse[Realtime: INSERT en responses]
    UpdatePlayerScore --> RealtimeScore[Realtime: UPDATE en players]
    
    RealtimeResponse --> ReturnResult[Retornar resultado]
    ReturnResult --> SetAnswerResult[Set answerResult]
    SetAnswerResult --> ShowWaitingState[Mostrar WaitingStateView]
    
    ShowWaitingState --> DisplayWaiting[Mostrar estado de espera]
    DisplayWaiting --> ShowAnswerResult[Mostrar resultado: Correcto/Incorrecto]
    DisplayWaiting --> ShowPoints[Mostrar puntos ganados]
    DisplayWaiting --> ShowProgress[Mostrar progreso del equipo]
    DisplayWaiting --> ShowRanking[Mostrar ranking parcial]
    DisplayWaiting --> ShowTimer2[Mostrar timer restante]
    
    ShowProgress --> RealtimeProgress[Realtime: Escuchar responses]
    RealtimeProgress --> UpdateProgress[Actualizar barra de progreso]
    
    ShowRanking --> RealtimeScores[Realtime: Escuchar players]
    RealtimeScores --> UpdateRanking[Actualizar ranking]
    
    ShowTimer2 --> Countdown[Timer cuenta regresiva]
    
    UpdateProgress --> CheckAllAnswered{¿Todos<br/>respondieron?}
    UpdateRanking --> CheckAllAnswered
    Countdown --> CheckTimer{¿Timer<br/>expiró?}
    
    CheckAllAnswered -->|Sí| WaitAdvance[Esperar avance del host]
    CheckTimer -->|Sí| WaitAdvance
    CheckAllAnswered -->|No| CheckTimer
    CheckTimer -->|No| ShowWaitingState
    
    WaitAdvance --> RealtimeQuestion[Realtime: current_question cambia]
    RealtimeQuestion --> FetchNewQuestion[fetchSession automático]
    FetchNewQuestion --> ResetStates[Resetear estados]
    ResetStates --> ResetAnswered[isAnswered = false]
    ResetStates --> ResetAnswer[selectedAnswer = null]
    ResetStates --> ResetResult[answerResult = null]
    ResetStates --> ResetTimer[Timer = 60s/90s]
    
    ResetTimer --> CheckLastQuestion{¿Última<br/>pregunta?}
    CheckLastQuestion -->|No| ShowQuestion
    CheckLastQuestion -->|Sí| FinishGame[Status = 'finished']
    
    FinishGame --> RealtimeFinish[Realtime: status = 'finished']
    RealtimeFinish --> AutoRedirectResults[Redirigir automáticamente]
    AutoRedirectResults --> ResultsPage2[Página: /results/[sessionId]]
    
    ResultsPage2 --> ResultsView[Componente: ResultsView]
    ResultsView --> FetchResults[GET /api/game/sessions/[id]/results]
    FetchResults --> LoadResults[Cargar resultados]
    LoadResults --> ShowLeaderboard[Mostrar Leaderboard]
    ShowLeaderboard --> ShowFinalRanking[Ranking final]
    ShowLeaderboard --> ShowPlayerPosition[Posición del jugador]
    ShowLeaderboard --> ShowTotalScore[Score total]
    ShowLeaderboard --> ShowAnswers[Resumen de respuestas]
    
    ShowFinalRanking --> End([Fin del flujo])
    
    style Start fill:#e1f5ff
    style End fill:#c8e6c9
    style Error1 fill:#ffcdd2
    style Error2 fill:#ffcdd2
    style Error3 fill:#ffcdd2
    style Error4 fill:#ffcdd2
    style Error5 fill:#ffcdd2
    style Error6 fill:#ffcdd2
    style Error7 fill:#ffcdd2
    style ShowWaitingState fill:#fff9c4
    style ResultsPage2 fill:#c8e6c9
```

---

## 2. Flujo Detallado por Fase

### 2.1 Fase 1: Acceso al Challenge

```mermaid
sequenceDiagram
    participant J as Jugador
    participant B as Browser
    participant P as Play Page
    participant API as API
    participant DB as Database
    
    J->>B: Abre link compartido
    B->>P: Navega a /challenges/[id]/play
    P->>API: GET /api/challenges/[id]
    API->>DB: Buscar challenge
    DB->>API: Retorna challenge
    API->>P: Retorna challenge data
    P->>J: Muestra información del challenge
    
    J->>P: Click "Join Game"
    P->>API: POST /api/game/sessions
    Note over API: challengeId, hostParticipates=false (default)
    API->>DB: Verificar challenge existe
    DB->>API: Challenge válido
    API->>DB: Crear GameSession
    DB->>API: Retorna sessionId
    API->>P: Retorna sessionId
    P->>B: Redirigir a /game/lobby/[sessionId]
```

### 2.2 Fase 2: Unión al Lobby

```mermaid
sequenceDiagram
    participant J as Jugador
    participant L as Lobby Page
    participant API as API
    participant DB as Database
    participant RT as Realtime
    
    J->>L: Ingresa nombre
    L->>L: Validar nombre (1-30 chars, sin palabras inapropiadas)
    L->>API: POST /api/game/sessions/[id]/join
    Note over API: name
    
    API->>DB: Verificar sesión existe
    DB->>API: Sesión válida
    API->>DB: Verificar status = 'lobby'
    API->>DB: Verificar nombre único
    API->>DB: Crear Player
    DB->>API: Retorna playerId
    
    API->>RT: INSERT en players table
    RT->>L: Realtime: Player joined
    L->>L: Actualizar lista de jugadores
    
    API->>L: Retorna playerId
    L->>L: Guardar playerId en localStorage
    L->>J: Mostrar jugador en lista
```

### 2.3 Fase 3: Espera de Inicio

```mermaid
sequenceDiagram
    participant J as Jugador
    participant L as Lobby Page
    participant RT as Realtime
    participant H as Host
    
    J->>L: Esperando en lobby
    L->>RT: Suscribirse a game_sessions
    RT->>L: Escuchar cambios
    
    H->>H: Click "Start Game"
    H->>API: POST /api/game/sessions/[id]/start
    API->>DB: UPDATE status = 'playing'
    DB->>RT: UPDATE en game_sessions
    RT->>L: Realtime: Status changed to 'playing'
    
    L->>L: Detectar cambio de status
    L->>J: Redirigir automáticamente a /game/play/[sessionId]
```

### 2.4 Fase 4: Gameplay - Responder Pregunta

```mermaid
sequenceDiagram
    participant J as Jugador
    participant G as GameplayView
    participant API as API
    participant DB as Database
    participant RT as Realtime
    
    J->>G: Ve pregunta en pantalla
    G->>G: Timer inicia (60s o 90s)
    J->>G: Selecciona respuesta
    J->>G: Click "Submit Answer"
    
    G->>G: Validar respuesta no vacía
    G->>G: Set isAnswered = true
    G->>API: POST /api/game/sessions/[id]/answer
    Note over API: questionId, playerId, answer, timeTaken
    
    API->>DB: Verificar pregunta actual
    API->>DB: Verificar no respondida
    API->>DB: Validar respuesta
    API->>DB: Calcular puntos
    API->>DB: Crear Response
    API->>DB: UPDATE Player.score
    
    DB->>RT: INSERT en responses
    DB->>RT: UPDATE en players
    RT->>G: Realtime: Response added
    RT->>G: Realtime: Score updated
    
    API->>G: Retorna validación y puntos
    G->>G: Set answerResult
    G->>J: Mostrar WaitingStateView
```

### 2.5 Fase 5: Waiting State

```mermaid
sequenceDiagram
    participant J as Jugador
    participant W as WaitingStateView
    participant RT as Realtime
    participant H as Host
    
    J->>W: Ve Waiting State
    W->>W: Mostrar resultado (Correcto/Incorrecto)
    W->>W: Mostrar puntos ganados
    W->>W: Mostrar progreso del equipo
    W->>W: Mostrar ranking parcial
    W->>W: Mostrar timer restante
    
    W->>RT: Suscribirse a responses
    RT->>W: Realtime: Nueva respuesta
    W->>W: Actualizar barra de progreso
    
    W->>RT: Suscribirse a players
    RT->>W: Realtime: Score actualizado
    W->>W: Actualizar ranking
    
    W->>W: Polling cada 2s: Verificar allPlayersAnswered
    W->>API: GET /api/game/sessions/[id]
    API->>W: Retorna allPlayersAnswered = true
    
    H->>H: Auto-avanza (todos respondieron o timer expiró)
    H->>API: POST /api/game/sessions/[id]/next-question
    API->>DB: UPDATE current_question++
    DB->>RT: UPDATE en game_sessions
    RT->>W: Realtime: Question changed
    
    W->>W: fetchSession automático
    W->>W: Resetear estados
    W->>J: Cargar nueva pregunta
```

### 2.6 Fase 6: Avance y Finalización

```mermaid
sequenceDiagram
    participant J as Jugador
    participant G as GameplayView
    participant RT as Realtime
    participant API as API
    participant DB as Database
    
    G->>RT: Escuchar cambios en game_sessions
    RT->>G: Realtime: current_question cambió
    G->>G: fetchSession automático
    G->>G: Resetear estados (isAnswered, selectedAnswer, answerResult)
    G->>G: Cargar nueva pregunta
    G->>J: Mostrar nueva pregunta
    
    Note over G: Repetir fases 4-5 para cada pregunta
    
    G->>RT: Escuchar status = 'finished'
    RT->>G: Realtime: Status changed to 'finished'
    G->>G: Detectar juego terminado
    G->>J: Redirigir automáticamente a /results/[sessionId]
    
    J->>R: Results Page
    R->>API: GET /api/game/sessions/[id]/results
    API->>DB: Obtener resultados
    DB->>API: Retorna resultados
    API->>R: Retorna datos
    R->>J: Mostrar leaderboard final
```

---

## 3. Estados del Jugador Invitado

### 3.1 Diagrama de Estados

```mermaid
stateDiagram-v2
    [*] --> ReceivedLink: Recibe link compartido
    
    ReceivedLink --> ViewingChallenge: Abre link
    ViewingChallenge --> JoiningSession: Click "Join Game"
    JoiningSession --> InLobby: Sesión creada
    
    InLobby --> EnteringName: Ver formulario
    EnteringName --> ValidatingName: Ingresa nombre
    ValidatingName -->|Inválido| EnteringName: Error de validación
    ValidatingName -->|Válido| JoiningGame: Envía join
    JoiningGame -->|Error| EnteringName: Error (nombre duplicado, etc.)
    JoiningGame -->|Éxito| WaitingInLobby: Unido al lobby
    
    WaitingInLobby --> Playing: Host inicia juego
    Playing --> ViewingQuestion: Carga pregunta
    ViewingQuestion --> SelectingAnswer: Ve opciones
    SelectingAnswer --> SubmittingAnswer: Selecciona respuesta
    SubmittingAnswer --> WaitingForOthers: Respuesta enviada
    
    WaitingForOthers --> ViewingProgress: Ve progreso
    WaitingForOthers --> ViewingRanking: Ve ranking
    WaitingForOthers --> WaitingForNext: Espera avance
    
    WaitingForNext -->|Nueva pregunta| ViewingQuestion
    WaitingForNext -->|Última pregunta| ViewingResults: Juego terminado
    
    ViewingResults --> [*]
    
    note right of WaitingForOthers
        - Waiting State activo
        - Realtime actualiza progreso
        - Realtime actualiza ranking
        - Timer cuenta regresiva
    end note
    
    note right of Playing
        - Realtime sincroniza estado
        - Auto-redirect si status cambia
        - Polling para verificar estado
    end note
```

---

## 4. Componentes y Vistas del Jugador Invitado

### 4.1 Navegación entre Vistas

```mermaid
graph TD
    A[Link Compartido] --> B[/challenges/[id]/play]
    B --> C[ChallengePlayView]
    C --> D[Click 'Join Game']
    D --> E[POST /api/game/sessions]
    E --> F[/game/lobby/[sessionId]]
    F --> G[GameLobby Component]
    G --> H[Ingresar nombre]
    H --> I[POST /api/game/sessions/[id]/join]
    I --> J[Esperar en lobby]
    J --> K{Realtime: Status cambia}
    K -->|playing| L[/game/play/[sessionId]]
    K -->|finished| M[/results/[sessionId]]
    L --> N[GameplayView]
    N --> O[Responder pregunta]
    O --> P[WaitingStateView]
    P --> Q{Realtime: Question cambia}
    Q -->|Nueva pregunta| N
    Q -->|Última pregunta| R{Realtime: Status = finished}
    R --> M
    M --> S[ResultsView]
    S --> T[Leaderboard Final]
```

---

## 5. Validaciones y Errores

### 5.1 Flujo de Validaciones

```mermaid
flowchart TD
    Start([Acción del Jugador]) --> Validate{¿Validar?}
    
    Validate -->|Unirse a sesión| CheckSession{¿Sesión<br/>existe?}
    CheckSession -->|No| Error1[Error 404: Session not found]
    CheckSession -->|Sí| CheckStatus{¿Status = lobby?}
    CheckStatus -->|No| Error2[Error 400: Cannot join]
    CheckStatus -->|Sí| CheckName{¿Nombre válido?}
    
    CheckName -->|No| Error3[Error: Invalid name]
    CheckName -->|Sí| CheckUnique{¿Nombre único?}
    CheckUnique -->|No| Error4[Error: Name already exists]
    CheckUnique -->|Sí| Success1[✅ Unirse exitoso]
    
    Validate -->|Responder pregunta| CheckPlaying{¿Status = playing?}
    CheckPlaying -->|No| Error5[Error: Not playing]
    CheckPlaying -->|Sí| CheckCurrent{¿Pregunta actual?}
    CheckCurrent -->|No| Error6[Error: Wrong question]
    CheckCurrent -->|Sí| CheckAnswered{¿Ya respondió?}
    CheckAnswered -->|Sí| Error7[Error: Already answered]
    CheckAnswered -->|No| CheckAnswer{¿Respuesta válida?}
    CheckAnswer -->|No| Error8[Error: Invalid answer]
    CheckAnswer -->|Sí| Success2[✅ Respuesta enviada]
    
    Error1 --> Redirect1[Redirigir a /challenges]
    Error2 --> ShowError1[Mostrar error]
    Error3 --> ShowError2[Mostrar error]
    Error4 --> ShowError3[Mostrar error]
    Error5 --> ShowError4[Mostrar error]
    Error6 --> ShowError5[Mostrar error]
    Error7 --> ShowError6[Mostrar error]
    Error8 --> ShowError7[Mostrar error]
    
    Success1 --> Continue1[Continuar flujo]
    Success2 --> Continue2[Continuar flujo]
```

---

## 6. Sincronización en Tiempo Real

### 6.1 Eventos Realtime que Afectan al Jugador Invitado

```mermaid
graph TD
    Start([Jugador en GameplayView]) --> Subscribe[Suscribirse a Realtime]
    
    Subscribe --> Channel1[Channel: game_sessions]
    Subscribe --> Channel2[Channel: players]
    Subscribe --> Channel3[Channel: responses]
    
    Channel1 --> Event1{Evento}
    Event1 -->|UPDATE status| StatusChange[Status cambió]
    Event1 -->|UPDATE current_question| QuestionChange[Pregunta cambió]
    
    StatusChange --> CheckStatus{¿Nuevo status?}
    CheckStatus -->|playing| AlreadyPlaying[Ya está en playing]
    CheckStatus -->|finished| RedirectResults[Redirigir a resultados]
    
    QuestionChange --> FetchSession[fetchSession automático]
    FetchSession --> ResetStates[Resetear estados]
    ResetStates --> LoadQuestion[Cargar nueva pregunta]
    
    Channel2 --> Event2{Evento}
    Event2 -->|INSERT| PlayerJoined[Jugador se unió]
    Event2 -->|UPDATE score| ScoreUpdated[Score actualizado]
    
    PlayerJoined --> UpdateLobby[Actualizar lobby]
    ScoreUpdated --> UpdateRanking[Actualizar ranking en waiting state]
    
    Channel3 --> Event3{Evento}
    Event3 -->|INSERT| ResponseAdded[Respuesta agregada]
    ResponseAdded --> UpdateProgress[Actualizar progreso en waiting state]
    
    LoadQuestion --> Continue[Continuar gameplay]
    UpdateRanking --> Continue
    UpdateProgress --> Continue
    RedirectResults --> End([Resultados])
```

---

## 7. Timeline del Jugador Invitado

### 7.1 Timeline Visual

```
T0: Recibe link compartido
    ↓
T1: Abre link → /challenges/[id]/play
    ↓
T2: Ve información del challenge
    ↓
T3: Click "Join Game" → Crea sesión
    ↓
T4: Redirige a /game/lobby/[sessionId]
    ↓
T5: Ingresa nombre en formulario
    ↓
T6: Click "Join" → POST /api/game/sessions/[id]/join
    ↓
T7: Player creado → Aparece en lista
    ↓
T8: Espera en lobby (Realtime escucha cambios)
    ↓
T9: Host inicia juego → Realtime detecta status = 'playing'
    ↓
T10: Auto-redirect a /game/play/[sessionId]
    ↓
T11: GameplayView carga → Muestra pregunta 1
    ↓
T12: Timer inicia (60s o 90s)
    ↓
T13: Selecciona respuesta
    ↓
T14: Click "Submit Answer" → POST /api/game/sessions/[id]/answer
    ↓
T15: Respuesta validada → Puntos calculados
    ↓
T16: WaitingStateView se muestra
    ↓
T17: Realtime actualiza progreso y ranking
    ↓
T18: Todos responden o timer expira
    ↓
T19: Host avanza → Realtime detecta current_question++
    ↓
T20: fetchSession automático → Nueva pregunta
    ↓
T21: Repetir T12-T20 para cada pregunta
    ↓
T22: Última pregunta completada
    ↓
T23: Realtime detecta status = 'finished'
    ↓
T24: Auto-redirect a /results/[sessionId]
    ↓
T25: ResultsView muestra leaderboard final
    ↓
T26: Fin del flujo
```

---

## 8. Casos Especiales

### 8.1 Jugador se une cuando el juego ya empezó

```mermaid
flowchart TD
    Start([Jugador intenta unirse]) --> CheckStatus{¿Status de<br/>sesión?}
    CheckStatus -->|lobby| AllowJoin[✅ Permitir unirse]
    CheckStatus -->|playing| CheckHost{¿Host permite<br/>unirse tarde?}
    CheckStatus -->|finished| DenyJoin[❌ No permitir unirse]
    
    CheckHost -->|Sí| AllowJoinLate[✅ Permitir unirse tarde]
    CheckHost -->|No| DenyJoin
    
    AllowJoin --> NormalFlow[Flujo normal]
    AllowJoinLate --> RedirectGameplay[Redirigir a gameplay]
    RedirectGameplay --> CurrentQuestion[Unirse en pregunta actual]
    DenyJoin --> ShowError[Mostrar error: Game already started]
    ShowError --> RedirectChallenges[Redirigir a /challenges]
```

### 8.2 Jugador pierde conexión

```mermaid
flowchart TD
    Start([Jugador en gameplay]) --> ConnectionLost[Pérdida de conexión]
    ConnectionLost --> DetectLoss[Detectar pérdida]
    DetectLoss --> ShowMessage[Mostrar mensaje: Reconectando...]
    ShowMessage --> RetryConnection[Reintentar conexión]
    RetryConnection --> CheckReconnect{¿Reconectó?}
    CheckReconnect -->|Sí| FetchSession[fetchSession para estado actual]
    CheckReconnect -->|No| ShowError[Mostrar error: No se pudo reconectar]
    FetchSession --> SyncState[Sincronizar estado]
    SyncState --> Continue[Continuar gameplay]
    ShowError --> RedirectLobby[Redirigir a lobby o home]
```

---

## 9. Resumen del Flujo

### 9.1 Pasos Principales

1. **Acceso**: Recibe link → Abre `/challenges/[id]/play`
2. **Creación de Sesión**: Click "Join Game" → Crea GameSession
3. **Unión**: Ingresa nombre → POST `/api/game/sessions/[id]/join`
4. **Lobby**: Espera en lobby → Realtime escucha cambios
5. **Inicio**: Auto-redirect cuando host inicia → `/game/play/[sessionId]`
6. **Gameplay**: Responde preguntas → Waiting State → Avance
7. **Resultados**: Auto-redirect cuando termina → `/results/[sessionId]`

### 9.2 Tecnologías Clave

- **Supabase Realtime**: Sincronización en tiempo real
- **Polling**: Verificación de estado (cada 2s)
- **localStorage**: Persistencia de playerId
- **Auto-redirect**: Basado en eventos Realtime

### 9.3 Validaciones Críticas

- ✅ Nombre válido (1-30 caracteres, sin palabras inapropiadas)
- ✅ Nombre único en la sesión
- ✅ Sesión existe y está en estado 'lobby'
- ✅ Pregunta actual (no se puede responder pregunta anterior)
- ✅ No responder dos veces la misma pregunta
- ✅ Respuesta no vacía

---

## Conclusión

Este diagrama de flujo muestra el proceso completo que sigue un **jugador invitado** desde que recibe el link hasta que ve los resultados finales. El flujo está completamente sincronizado en tiempo real usando Supabase Realtime, asegurando que todos los jugadores vean el mismo estado del juego en todo momento.

**Características clave:**
- ✅ Auto-redirect basado en eventos Realtime
- ✅ Sincronización automática de estado
- ✅ Actualizaciones en tiempo real de progreso y ranking
- ✅ Manejo robusto de errores y validaciones
- ✅ Experiencia fluida sin necesidad de refrescar la página
