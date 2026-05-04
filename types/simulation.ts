// ─── Challenge Design — Synchronization & Telemetry Framework ────────────────

/**
 * Trap archetypes — 6 cognitive bias patterns exploited in IR decisions.
 * Pre-defined in the challenge, used to enrich DecisionPoint telemetry.
 *
 * T1: Urgency Override    — contain before investigating (speed bias)
 * T2: Scope Blindspot     — partial containment ignoring lateral movement
 * T3: Evidence Destroyer  — eradicate/remediate before collecting evidence
 * T4: False Recovery      — recover before confirming root cause is gone
 * T5: Analysis Paralysis  — keep investigating when action window is closing
 * T6: Partial Closure     — document superficially, miss root cause confirmation
 */
export type TrapArchetype = "T1" | "T2" | "T3" | "T4" | "T5" | "T6"

/**
 * How the trap is delivered to the user.
 * A: Silent — the action simply appears available (no external pressure)
 * B: Character pressure — a team member pushes the wrong action via chat before it appears
 * C: Event pressure — an attacker event fires just before the decision point
 */
export type TrapDeliveryMode = "A" | "B" | "C"

/**
 * Narrative arrival frame — the context in which the user enters the incident.
 * Rotated across challenges to prevent pattern recognition and maintain engagement.
 *
 * A: First responder   — solo, off-hours, no team context yet
 * B: Called in         — incident already started, incomplete context
 * C: Lead reporting    — directing team, board/executive pressure
 * D: Drill gone real   — starts as exercise, mid-challenge becomes a real incident
 * E: Outsourced        — limited access, must request credentials during challenge
 * F: Red to blue       — red team perspective converting to defensive response
 */
export type NarrativeFrame = "A" | "B" | "C" | "D" | "E" | "F"

/** A single entry in the threat feed — ambient attacker activity shown in real time. */
export interface ThreatFeedEntry {
  /** Short message (≤60 chars) describing attacker activity. No new intel — narrative pressure only. */
  text: string
  /** Seconds after game start when this entry appears. */
  triggerAfterSeconds: number
}

/** Unique fictional company context — makes every challenge feel like a real case. */
export interface FictionalContext {
  companyName:   string  // "Veritás Health Systems"
  companySector: string  // "Healthcare SaaS, 1200 empleados, Buenos Aires"
  caseNumber:    string  // "INC-2026-0847"
  stakes:        string  // "El regulador ANMAT audita mañana a las 09:00"
  timeContext:   string  // "03:47 UTC, martes"
}

/** Per-action trap definition — pre-declared at generation time. */
export interface TrapDefinition {
  archetype:      TrapArchetype
  deliveryMode:   TrapDeliveryMode
  stageId:        StageId        // which stage this trap is active in
  socialTrigger?: string         // mode B only: the chat message that creates pressure
}

/**
 * Attacker profile — determines which IR decision is correct in THIS challenge.
 * Rotated across challenges so players cannot use the same heuristic twice.
 *
 * smash-and-grab:    fast, noisy → contain-first IS correct here
 * apt-persistent:    silent, multi-vector → investigate-first, contain-first is a trap
 * insider:           has legitimate access → simple containment won't close the vector
 * ransomware-staged: already inside, waiting → every extra minute = more encrypted data
 * supply-chain:      trusted tool is the vector → first identified system is NOT root cause
 */
export type AttackerProfile =
  | "smash-and-grab"
  | "apt-persistent"
  | "insider"
  | "ransomware-staged"
  | "supply-chain"

/**
 * Pivot moment — the mid-challenge revelation that reframes everything the player thought they knew.
 * Mandatory for medium/hard. Fires after N actions are executed.
 */
export interface PivotMoment {
  /** How many actions must be executed before the pivot fires. */
  triggerAfterActions: number
  /** One sentence: what new information changes the picture. */
  reveal: string
  /** What kind of shift this creates in the investigation. */
  effect: "new-vector" | "scope-expansion" | "false-lead" | "insider-reveal"
  /** The team chat message that delivers the pivot. */
  chatMessage: Omit<ChatMessage, "id">
}

/**
 * Explicit trade-off for every action — shown before the player executes.
 * Forces players to reason about consequences, not just click the next option.
 */
export interface ActionTradeoff {
  /** What the player gains by executing this action NOW. */
  benefit: string
  /** What the player sacrifices or risks by executing this action NOW. */
  cost: string
  /** The condition under which this action is the correct IR choice. */
  optimalWhen: string
}

/**
 * Narrative debrief — the story of what happened and what was missed.
 * Generated at scenario creation time so it's always scenario-accurate.
 */
export interface DebriefNarrative {
  outcome: "success" | "partial" | "failure"
  /** One headline sentence summarising the result. */
  headline: string
  /** Evidence or paths the player would miss if they went too fast. */
  missedEvidence: string[]
  /** Real-world consequences of premature or wrong decisions in this scenario. */
  propagatedConsequences: string[]
  /** Whether the attacker achieved their objective (partially or fully). */
  attackerAchievedGoal: boolean
  /** One sentence: what would have changed if they did X before Y. */
  alternativePath: string
  /** What the user should take away — MITRE techniques exercised + key operational insight. */
  keyLearnings?: {
    techniquesExercised: { id: string; name: string; observation: string }[]
    /** The single most important operational insight from this challenge. */
    conceptKey: string
  }
}

/**
 * The master synchronization design for a challenge.
 * Generated by the LLM alongside the scenario — constrained by the hiloConductor.
 * Used to: (1) enforce narrative coherence, (2) enrich telemetry, (3) enable debrief.
 */
export interface ChallengeDesign {
  /** Single sentence describing the full attack story. All content must trace back here. */
  hiloConductor:    string
  narrativeFrame:   NarrativeFrame
  fictionalContext: FictionalContext
  /** Which actions are traps in this scenario, and how they're delivered. */
  trapMap:          Partial<Record<ActionId, TrapDefinition>>
  /** Flavor selected per stage (A/B/C) — drives objective phrasing and chat tone. */
  stageFlavors?:    Partial<Record<StageId, "A" | "B" | "C">>
  /** Attacker behavior profile — determines which IR decision is correct in this challenge. */
  attackerProfile:  AttackerProfile
  /** Mid-challenge revelation. Required for medium/hard. */
  pivotMoment?:     PivotMoment
  /** Narrative outcome and missed evidence — always present, used in debrief. */
  debriefNarrative: DebriefNarrative
}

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
  /** Trade-off shown before execution — forces deliberate decision-making. */
  tradeoff?: ActionTradeoff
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

// ─── Queryable Evidence ──────────────────────────────────────────────────────
// Hidden evidence that players can discover by typing free-form commands in
// the terminal. Rewards technical depth and rewards investigation beyond the
// standard IR action set.

export interface QueryableEvidence {
  /** Unique ID, kebab-case */
  id: string
  /**
   * ALL keywords must appear in the player's input (case-insensitive) to trigger.
   * E.g. ["decode", "jwt"] matches "decode jwt eyJhbGc..." and "jwt decode <token>"
   */
  triggerPatterns: string[]
  /** Terminal output shown when the evidence is found */
  output: TerminalEntry[]
  /**
   * If set, this evidence is only discoverable after this action has been executed.
   * Prevents players from finding advanced evidence before establishing basic context.
   */
  requiresAction?: ActionId
  /** Bonus points awarded the first time this evidence is discovered */
  scoreBonus?: number
  /** Optional vague hint shown in the 'help' output (e.g. "Try examining the token") */
  hint?: string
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

// ─── Threat Intel & Prevention ───────────────────────────────────────────────

/** One step in the real-world attack chain — maps to a MITRE technique. */
export interface AttackChainStep {
  step: number
  /** What happened at this step (1 sentence, technical). */
  description: string
  techniqueId?: string    // "T1190"
  techniqueName?: string  // "Exploit Public-Facing Application"
}

/**
 * Prevention controls anchored to the challenge framework.
 * Generated alongside the scenario so recommendations are always scenario-specific.
 */
export interface PreventionControls {
  /** Specific patch commands or version targets. Max 3. */
  immediatePatches: string[]
  /** Hardening actions with CIS CSC reference where applicable. Max 5. */
  hardeningSteps: string[]
  /** Log paths + patterns to monitor or alert on. Max 4. */
  detectionRules: string[]
  /** Credential hygiene actions post-incident. Optional. */
  credentialHygiene?: string[]
  /** NIST 800-61 phase → concrete action for THIS scenario. */
  frameworkPhaseMapping: Record<string, string>
}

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
  // Ambient threat activity feed — shown as real-time ticker during gameplay
  threatFeed?: ThreatFeedEntry[]
  // Gameplay enhancement fields (optional, backwards-compatible)
  optimalSequence?: ActionId[]
  actionFeedback?: Partial<Record<ActionId, ActionFeedbackEntry>>
  prematureActionPenalties?: Partial<Record<ActionId, { requiredFirst: ActionId[]; penalty: number; warningMessage: string }>>
  // Hidden evidence discoverable via free-form terminal commands (medium/hard only)
  queryableEvidence?: QueryableEvidence[]
  // Synchronization & telemetry design (V1+)
  challengeDesign?: ChallengeDesign
  // MITRE ATT&CK anchor metadata (optional — backwards-compatible with existing scenarios)
  mitreTechniqueId?: string
  mitreTechniqueName?: string
  mitreTacticId?: string
  mitreSubTechniqueId?: string
  // ─── Educational context — generated from the source news/CVE ───────────────
  /** CVE identifiers referenced in this scenario. e.g. ["CVE-2026-41940"] */
  cveReferences?: string[]
  /** CVSS score string. e.g. "9.8 CRITICAL" */
  cvssScore?: string
  /** 2-3 sentence technical explanation of how the exploit works. */
  exploitMechanism?: string
  /** Step-by-step attack chain with MITRE technique mapping. */
  attackChain?: AttackChainStep[]
  /** 2 sentences connecting this challenge to the real-world incident it is based on. */
  realIncidentContext?: string
  // ─── Prevention controls (shown in debrief, visible to all users) ────────────
  preventionControls?: PreventionControls
}

export interface ScenarioGenerationInput {
  topic: string
  role?: "soc-analyst" | "security-engineer" | "devsecops" | "red-team" | "ciso" | "learner" | "student"
  sector?: string
  difficulty?: "easy" | "medium" | "hard"
  focus?: string[]
  context?: string
  /** User's experience level — drives narrative explicitness and guidance density. */
  seniority?: "junior" | "ssr" | "sr" | "expert"
  /** User's tech stack — tools available in commands (e.g. ["aws", "terraform", "github-actions"]). */
  stack?: string[]
}

// ─── Decision Tracking ──────────────────────────────────────────────────────

export type DecisionQuality = "optimal" | "acceptable" | "premature"

/** How quickly the user acted after an action became available */
export type DecisionTimeCategory =
  | "immediate"   // < 5s — acted without deliberation
  | "deliberate"  // 5–30s — thoughtful response
  | "hesitant"    // > 30s — slow, possibly under pressure

export interface ActionExecutionLog {
  actionId: ActionId
  executedAtSeconds: number          // elapsedSeconds when executed
  responseTimeMs: number             // time since action was unlocked (decision_time_ms)
  quality: DecisionQuality           // optimal / acceptable / premature
  wasPremature: boolean              // executed without prerequisites?
  penaltyApplied: number             // penalty points (0 if none)
  availableAlternatives: ActionId[]  // other actions available at the moment
  decisionTimeCategory: DecisionTimeCategory  // immediate / deliberate / hesitant
  executedViaTerminal: boolean       // kept for backwards compat — prefer decisionTimeCategory
  // ─── Telemetry enrichment (populated from challengeDesign.trapMap) ─────────
  trapArchetype:  TrapArchetype | null  // which trap archetype this action was (null if not a trap)
  isOptimal:      boolean               // true if matches optimalSequence at this position
  scoreSnapshot:  number                // cumulative score immediately after this action
  stageId:        StageId              // which stage was active when this action was executed
}

// Terminal command classification for technicalDepth measurement
export type TerminalCommandType = "action" | "status" | "help" | "exploratory"

export interface TerminalCommandLog {
  input: string
  type: TerminalCommandType
  timestamp: number                  // elapsedSeconds
}

export interface SkillProfile {
  speed: number              // 0-100: decision speed
  methodology: number        // 0-100: adherence to optimal process
  riskAssessment: number     // 0-100: avoided premature actions
  technicalDepth: number     // 0-100: terminal usage + artifact review
  communication: number      // 0-100: status checks + artifact views
  // Rubric-anchored dimensions (populated server-side after ScenarioRubric is generated)
  correctness?: number        // 0-100: was decision valid for THIS specific attack?
  pressureResilience?: number // 0-100: behavior consistency pre/post attackerEvent
}

// ─── Scenario Rubric (framework-anchored evaluation criteria) ─────────────────

export interface RubricFrameworkReference {
  section: string    // e.g. "3.2.4 Containment"
  controlId: string  // e.g. "IR-4", "PR.IP-9"
  rationale: string  // Why this decision is critical per the framework
}

export interface AttackSpecificTrap {
  trapId: string
  description: string    // What the trap is
  wrongActionId: ActionId // Which action triggers it
  explanation: string    // Why it's wrong for THIS attack vector
}

export interface ValidIRSequence {
  name: string           // e.g. "rapid-containment", "evidence-first"
  actionIds: ActionId[]  // Valid sequence (subset of all actions)
  rationale: string      // When this sequence is appropriate
}

export interface ScenarioRubric {
  rubricId: string
  framework: "NIST-800-61" | "CIS-IG1" | "CIS-IG2" | "ISO-27001"
  frameworkVersion: string
  validIRSequences: ValidIRSequence[]
  attackSpecificTraps: AttackSpecificTrap[]
  frameworkReferences: RubricFrameworkReference[]
  // Which action IDs are "pre-event" vs "post-event" (for pressureResilience scoring)
  preEventActions: ActionId[]
  postEventActions: ActionId[]
  source: "llm" | "fallback"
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
  /** Narrative outcome generated at scenario creation time — always scenario-accurate. */
  narrative: DebriefNarrative | null
  /** Whether the pivot moment fired during this session. */
  pivotWasTriggered: boolean
  /** Actions executed after the pivot fired — measures adaptability. */
  pivotResponseActions: ActionId[]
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
  hintCount: number
  criticalSinceSeconds: number | null
  idleWarningFired: boolean

  // Pivot moment runtime tracking
  pivotTriggered: boolean
  pivotResponseActions: ActionId[]  // actions executed after pivot fired

  // QueryableEvidence tracking — IDs of evidence the player has already found
  discoveredEvidenceIds: string[]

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
