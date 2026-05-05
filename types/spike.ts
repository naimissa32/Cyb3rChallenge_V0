// Spike-only types for the Phase B prototype.
// Isolated from the main simulation engine — these intentionally do NOT
// extend types/simulation.ts. When the spike is validated we'll fold the
// useful pieces into the main model and migrate.

export type SpikeNodeType =
  | "attacker"
  | "identity"
  | "compute"
  | "role"
  | "data"
  | "network"

export type SpikeNodeVisibility =
  | "hidden"
  | "discovered"
  | "analyzed"
  | "monitored"

export type SpikeEdgeType =
  | "credential-leak"
  | "lateral-movement"
  | "privilege-escalation"
  | "assume-role"
  | "trust-exploit"
  | "api-call"
  | "exfiltration"

export type SpikeEdgeVisibility =
  | "unknown"
  | "inferred"
  | "confirmed"
  | "traversed"

export interface SpikeNode {
  id: string
  type: SpikeNodeType
  label: string
  sublabel?: string
  targetValue: number          // 0-100, only meaningful on data nodes
  position: { x: number; y: number }
  visibility: SpikeNodeVisibility
  compromised: boolean
  contained: boolean
}

export interface SpikeEdge {
  id: string
  from: string
  to: string
  type: SpikeEdgeType
  ttp: string                  // MITRE ID, e.g. "T1078.004"
  traversalCost: number        // seconds the attacker spends crossing
  blockDifficulty: number      // charges of Containment needed
  visibility: SpikeEdgeVisibility
  blocked: boolean
}

// ─── Cards ───────────────────────────────────────────────────────────────────

export type SpikeCardFamily = "investigation" | "containment" | "override" | "closing"

export type SpikeCardId =
  | "analyze-alert"
  | "collect-evidence"
  | "analyze-indicators"
  | "query-threat-intel"
  | "block-edge"
  | "contain-primary"
  | "revoke-credentials"
  | "eradicate-root"
  | "document-findings"

export type CardTargetKind = "node" | "edge" | "global"

export interface SpikeCard {
  id: SpikeCardId
  label: string
  family: SpikeCardFamily
  description: string
  charges: number              // remaining; -1 = infinite
  initialCharges: number
  targetKind: CardTargetKind
  validNodeTypes?: SpikeNodeType[]
  validEdgeTypes?: SpikeEdgeType[]
  cooldownSeconds: number
  cooldownUntil: number        // game-time seconds; 0 = ready
  ttp?: string                 // MITRE technique this card relates to
}

// ─── Artifact corpus ─────────────────────────────────────────────────────────

export type ArtifactSource =
  | "gws.admin.audit"
  | "gws.gmail.api"
  | "gws.drive.api"
  | "gws.calendar.api"
  | "threat-intel"
  | "internal.iam"

export type AttackerActionId =
  | "consent-grant"
  | "lateral-move"
  | "collection"
  | "exfiltration"
  | "discovery"
  | "evasion"

export interface ArtifactUnlock {
  cardId: SpikeCardId
  paramKey: string             // e.g. "ip", "client_id"
  paramValue: string
  hint: string                 // human-readable label for the chip
}

export interface SpikeArtifact {
  id: string
  source: ArtifactSource
  eventName: string            // short label, e.g. "token_authorize"
  timestamp: string            // ISO
  isSignal: boolean            // signal vs noise
  generatedByAttackerAction: AttackerActionId | null  // null = baseline noise
  relevantNodeId: string | null
  relevantEdgeId: string | null
  payload: Record<string, unknown>
  // Discovery rules — which cards (and on what target) surface this artifact
  surfacedBy: Array<{
    cardId: SpikeCardId
    onNodeId?: string
    onEdgeId?: string
  }>
  // Feedback rules
  revealsNodeId?: string
  revealsEdgeId?: string
  unlocks?: ArtifactUnlock[]
  flags?: string[]             // e.g. "collection-in-progress"
  ttpReference?: string
  explanation: string          // shown in debrief — why this artifact mattered
}

// ─── FSM del atacante ────────────────────────────────────────────────────────

export type AttackerState =
  | "recon"
  | "decide"
  | "execute"
  | "pivot"
  | "escalate"
  | "abort"
  | "aborted"
  | "gameOver"

export interface AttackerResources {
  stealth: number              // 0-100; at 0 → all discovered nodes become monitored
  initiative: number           // seconds left until forced action
  threatLevel: number          // 0-100; at 70+ → escalate enabled
}

export interface AttackerSeedConfig {
  initialNodeId: string        // where the attacker sits at t=0
  initialResources: AttackerResources
  preferredPath: string[]      // ordered node ids
  alternativePaths: string[][]
  escalateActions: AttackerActionId[]
  motivation: "financial" | "espionage" | "hacktivist" | "nation-state"
  knownTtps: string[]
}

// ─── Trampas ─────────────────────────────────────────────────────────────────

export type TrapId = "T1" | "T2" | "T3" | "T4" | "T5" | "T6"
export type TrapDeliveryMode = "A" | "B" | "C"

export interface TrapDefinition {
  id: TrapId
  name: string
  cognitiveBias: string
  mode: TrapDeliveryMode
  triggerWhen: {
    cardId: SpikeCardId
    beforeCardIds?: SpikeCardId[]    // executing cardId before any of these = trap fired
  }
  socialPressureMessage?: string     // mode B
  attackerEventTrigger?: string      // mode C
  penaltyPoints: number
  penaltyDimension: "speed" | "methodology" | "riskAssessment" | "technicalDepth" | "communication"
  debriefExplanation: string
}

// ─── Real-world anchor ───────────────────────────────────────────────────────

export interface RealWorldAnchor {
  initialVector: {
    cveId: string | null
    ttpId: string
    description: string
  }
  threatActor: {
    name: string
    motivation: AttackerSeedConfig["motivation"]
    knownTtps: string[]
  }
  victimArchetype: {
    industry: string
    sizeRange: string
    region: string
  }
  realIncident: {
    referenceUrl: string
    summary: string
    timeToDetect: string
    finalImpact: string
  }
  lesson: {
    primaryControl: string
    keyDecisionPoint: string
    commonMistake: string
  }
}

// ─── Outcomes ────────────────────────────────────────────────────────────────

export type SpikeOutcome =
  | "perfect"
  | "standard"
  | "forensic-win"
  | "collateral"
  | "breach"
  | "in-progress"

// ─── Chat ────────────────────────────────────────────────────────────────────

export type SpikeChatRole = "security-lead" | "threat-intel" | "system"

export interface SpikeChatMessage {
  id: string
  role: SpikeChatRole
  text: string
  timestamp: number            // game-time seconds
  isPressure?: boolean         // true when this is a trap delivery (mode B)
  trapId?: TrapId
}

// ─── Decision log ────────────────────────────────────────────────────────────

export type ActionQuality = "optimal" | "acceptable" | "premature" | "trap"

export interface SpikeDecisionLog {
  id: string
  timestamp: number
  cardId: SpikeCardId
  targetId: string | null
  artifactsSurfacedIds: string[]
  quality: ActionQuality
  trapTriggered: TrapId | null
  fsmStateAtDecision: AttackerState
  scoreDelta: number
}

// ─── Scenario container ──────────────────────────────────────────────────────

export interface SpikeScenario {
  id: string
  title: string
  subtitle: string
  difficulty: "easy" | "medium" | "hard"
  estimatedMinutes: number
  briefNarrative: string
  objectives: string[]
  nodes: SpikeNode[]
  edges: SpikeEdge[]
  cards: SpikeCard[]
  attackerSeed: AttackerSeedConfig
  artifacts: SpikeArtifact[]
  traps: TrapDefinition[]
  realWorldAnchor: RealWorldAnchor
  optimalSequence: SpikeCardId[]   // for debrief comparison
}

// ─── Director Bar (phase + suggestion + toasts) ──────────────────────────────

export type DirectorPhaseId = "detection" | "investigation" | "containment" | "closure"

export interface DirectorPhase {
  id: DirectorPhaseId
  index: number
  label: string
  objective: string
  tip: string
}

export interface DirectorSuggestion {
  cardId: SpikeCardId | null
  targetNodeId: string | null
  targetEdgeId: string | null
  reason: string
}

export type DirectorToastTone = "success" | "info" | "warning" | "danger"

export interface DirectorToast {
  id: string
  tone: DirectorToastTone
  title: string
  detail?: string
  expiresAt: number              // game-time seconds
}

export interface MentorInboxItem {
  id: string
  trigger: string
  text: string
  cta: string
  timestamp: number              // game-time seconds
}

// ─── Runtime game state (Zustand) ────────────────────────────────────────────

export interface SpikeGameState {
  scenario: SpikeScenario | null
  screen: "brief" | "playing" | "debrief"
  startedAt: number              // wall-clock ms; 0 = not started
  elapsedSeconds: number
  paused: boolean

  // Cards (mutable copy of scenario.cards)
  cards: SpikeCard[]

  // Graph state (mutable copy)
  nodes: SpikeNode[]
  edges: SpikeEdge[]

  // Attacker
  attackerState: AttackerState
  attackerResources: AttackerResources
  attackerCurrentNodeId: string
  attackerActionsTaken: number
  attackerCurrentExecution: { edgeId: string; etaSeconds: number } | null

  // Corpus / fog of war
  unlockedArtifactIds: string[]      // ever surfaced
  artifactsByCard: Record<string, string[]>  // last surface result per card-target key
  flags: string[]

  // Cards unlocked with pre-filled params (from artifacts)
  cardUnlocks: Array<{ cardId: SpikeCardId; paramKey: string; paramValue: string; hint: string; consumed: boolean }>

  // Decision log + score
  log: SpikeDecisionLog[]
  score: number
  outcome: SpikeOutcome

  // Chat
  chat: SpikeChatMessage[]
  pendingPressure: TrapId | null

  // UI
  selectedCardId: SpikeCardId | null
  selectedArtifactKey: string | null  // for the viewer
  artifactFilter: "all" | "signal" | "noise"
  artifactSearch: string

  // Director Bar
  phase: DirectorPhase
  suggestion: DirectorSuggestion
  toasts: DirectorToast[]
  mentorInbox: MentorInboxItem[]
  triggersFired: string[]            // dedupe — never spawn the same mentor twice
  lastActionAt: number               // game-time seconds; for stall detection
}
