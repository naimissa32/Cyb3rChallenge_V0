// ─── Node Types ───────────────────────────────────────────────────────────────

export type NodeKind =
  | "attacker"
  | "identity"
  | "compute"
  | "role"
  | "data"
  | "unknown"

export type NodeState =
  | "hidden"
  | "unknown"
  | "suspicious"
  | "compromised"
  | "analyzing"    // command running against this node — cyan border, scanner
  | "contained"
  | "safe"

export interface SimNode {
  id: string
  kind: NodeKind
  label: string
  sublabel?: string
  state: NodeState
  icon: string
  metadata?: Record<string, string>
}

// ─── Edge Types ───────────────────────────────────────────────────────────────

export type EdgeKind =
  | "credential-leak"
  | "assume-role"
  | "lateral-movement"
  | "trust-exploit"
  | "api-call"

export type EdgeState = "hidden" | "discovered" | "active" | "blocked"

export interface SimEdge {
  id: string
  source: string
  target: string
  kind: EdgeKind
  label?: string
  state: EdgeState
}

// ─── Terminal ───────────────────────────────────────────────────────────────

export interface TerminalEntry {
  kind: "command" | "output" | "warn" | "error" | "system" | "blank" | "highlight"
  text: string
}

// ─── Actions ─────────────────────────────────────────────────────────────────

/**
 * Generic IR-phase ActionIds — universal across any challenge type.
 * The AI generates role-specific labels, commands, and terminal output for each.
 */
export type ActionId =
  | "assess-alert"
  | "collect-evidence"
  | "analyze-indicators"
  | "map-attack"
  | "assess-impact"
  | "contain-primary"
  | "contain-secondary"
  | "eradicate-root"
  | "verify-recover"
  | "document-findings"
  | "status"

export type ActionState = "available" | "recommended" | "locked" | "executed"

export interface GameAction {
  id: ActionId
  label: string
  description: string
  command: string
  terminalOutput: TerminalEntry[]
  targetNodeId?: string
  state: ActionState
}

// ─── Chat ────────────────────────────────────────────────────────────────────

export type ChatRole = "security-lead" | "iam-team" | "cloud-ops" | "threat-intel"

export interface ChatMessage {
  id: string
  role: ChatRole
  roleLabel?: string
  text: string
  timestamp: string
  highlight?: string[]
}

// ─── Artifacts ───────────────────────────────────────────────────────────────

export type ArtifactKind = "cloudtrail" | "trust-policy" | "timeline" | "terminal-output"

export interface Artifact {
  id: string
  kind: ArtifactKind
  title: string
  content: string
  visibleOnStart: boolean
}

// ─── Stages ──────────────────────────────────────────────────────────────────

export type StageId =
  | "alert"
  | "investigation"
  | "discovery"
  | "containment"
  | "debrief"

export interface Stage {
  id: StageId
  label: string
  objective: string
  durationSeconds: number
}

// ─── Attacker Events ─────────────────────────────────────────────────────────

export interface AttackerEvent {
  id: string
  triggerAfterSeconds: number
  triggerIfStageIs?: StageId
  effects: Effect[]
}

// ─── Effects ─────────────────────────────────────────────────────────────────

export type Effect =
  | { type: "node-state"; nodeId: string; state: NodeState }
  | { type: "edge-state"; edgeId: string; state: EdgeState }
  | { type: "score"; delta: number }
  | { type: "threat"; delta: number }
  | { type: "chat"; message: Omit<ChatMessage, "id"> }
  | { type: "unlock-action"; actionId: ActionId }
  | { type: "lock-action"; actionId: ActionId }
  | { type: "recommend-action"; actionId: ActionId }
  | { type: "unlock-artifact"; artifactId: string }
  | { type: "advance-stage" }
  | { type: "game-over"; reason: string }

// ─── Scenario ────────────────────────────────────────────────────────────────

export interface Scenario {
  id: string
  title: string
  subtitle: string
  narrative: string
  difficulty: "easy" | "medium" | "hard"
  category: string
  estimatedMinutes: string
  objectives: string[]
  stages: Stage[]
  nodes: SimNode[]
  edges: SimEdge[]
  actions: GameAction[]
  artifacts: Artifact[]
  attackerEvents: AttackerEvent[]
  initialChat: Omit<ChatMessage, "id">[]
  actionEffects: Partial<Record<ActionId, Effect[]>>
  criticalNodeId?: string
  scope?: string
  // Gameplay enhancement fields (optional, backwards-compatible)
  optimalSequence?: ActionId[]
  actionFeedback?: Partial<Record<ActionId, ActionFeedbackEntry>>
  prematureActionPenalties?: Partial<Record<ActionId, { requiredFirst: ActionId[]; penalty: number; warningMessage: string }>>
}

export interface ScenarioGenerationInput {
  topic: string
  role?: "ciso" | "security-engineer" | "soc-analyst" | "student"
  sector?: string
  difficulty?: "easy" | "medium" | "hard"
  focus?: string[]
  context?: string
}

// ─── Decision Tracking ──────────────────────────────────────────────────────

export type DecisionQuality = "optimal" | "acceptable" | "premature"

export interface ActionExecutionLog {
  actionId: ActionId
  executedAtSeconds: number          // elapsedSeconds when executed
  responseTimeMs: number             // time since action was unlocked
  quality: DecisionQuality           // optimal / acceptable / premature
  wasPremature: boolean              // executed without prerequisites?
  penaltyApplied: number             // penalty points (0 if none)
  availableAlternatives: ActionId[]  // other actions available at the moment
  executedViaTerminal: boolean       // true if executed by typing command, false if panel click
}

// Terminal command classification for technicalDepth measurement
export type TerminalCommandType = "action" | "status" | "help" | "exploratory"

export interface TerminalCommandLog {
  input: string
  type: TerminalCommandType
  timestamp: number                  // elapsedSeconds
}

export interface SkillProfile {
  speed: number            // 0-100: decision speed
  methodology: number      // 0-100: adherence to optimal process
  riskAssessment: number   // 0-100: avoided premature actions
  technicalDepth: number   // 0-100: terminal usage + artifact review
  communication: number    // 0-100: status checks + artifact views
}

export interface DebriefData {
  actionLog: ActionExecutionLog[]
  skillProfile: SkillProfile
  optimalSequence: ActionId[]
  actualSequence: ActionId[]
  totalTimeSeconds: number
  threatEscalations: number
  terminalCommandCount: number
  terminalCommandLog: TerminalCommandLog[]
}

// ─── Action Feedback (generated by LLM per scenario) ────────────────────────

export interface ActionFeedbackEntry {
  correctFeedback: string      // "Good: assessing first establishes context"
  prematureFeedback: string    // "Containing without mapping leaves vectors open"
  skillTested: string          // "Metodología" | "Evaluación de Riesgo" etc.
}

// ─── Session State ────────────────────────────────────────────────────────────

export type GameScreen = "brief" | "playing" | "debrief"
export type ThreatLevel = "low" | "medium" | "high" | "critical"

export interface ScoreEntry {
  label: string
  delta: number
  timestamp: number
  actionId?: ActionId
  category?: "action" | "penalty" | "bonus" | "time-decay"
}

export interface SimulationState {
  // Screen
  screen: GameScreen

  // Scenario
  scenario: Scenario | null

  // Runtime state
  currentStageIndex: number
  score: number
  scoreLog: ScoreEntry[]
  threatLevel: ThreatLevel
  elapsedSeconds: number
  isGameOver: boolean
  gameOverReason: string | null

  // Graph state (overrides scenario defaults)
  nodeStates: Record<string, NodeState>
  edgeStates: Record<string, EdgeState>

  // Actions
  actions: GameAction[]

  // Chat
  chatMessages: ChatMessage[]

  // Artifacts
  visibleArtifactIds: Set<string>

  // Terminal
  terminalHistory: TerminalEntry[]

  // Terminal focus signal — increments when action panel sends a hint
  // WorkspaceTabs subscribes to auto-switch to the terminal tab
  terminalFocusTick: number

  // Decision tracking
  actionLog: ActionExecutionLog[]
  actionUnlockedAt: Record<string, number>
  debriefData: DebriefData | null
  terminalCommandCount: number
  terminalCommandLog: TerminalCommandLog[]
  pendingTerminalAction: ActionId | null  // set when action triggered via terminal, consumed by executeAction
  artifactsViewedIds: string[]
  criticalSinceSeconds: number | null
  idleWarningFired: boolean

  // Actions store methods
  setScenario: (scenario: Scenario) => void
  startScenario: (scenario: Scenario) => void
  executeAction: (actionId: ActionId) => void
  executeCommand: (command: string) => void
  hintAction: (actionId: ActionId) => void
  applyEffects: (effects: Effect[], source?: string) => void
  tick: () => void
  resetSimulation: () => void
  trackArtifactView: (artifactId: string) => void
}
