/**
 * Game Constants
 *
 * Single source of truth for all gameplay timing, scoring, and configuration.
 */

// ---------------------------------------------------------------------------
// Timer durations (milliseconds)
// ---------------------------------------------------------------------------

export const TIMER_MS = {
  /** Multiple-choice question */
  MULTIPLE_CHOICE: 30_000,
  /** Open-ended / CLI question */
  OPEN_ENDED: 60_000,
  /** Critical decision divider (timer = normal / CRITICAL_DIVIDER) */
  CRITICAL_DIVIDER: 2,
} as const

/** Duration of the reveal phase in milliseconds */
export const REVEAL_DURATION_MS = 4_000

/** Delay before host auto-advances to reveal after all answered (ms) */
export const AUTO_ADVANCE_DELAY_MS = 1_000

/** Fallback polling interval for reconnection recovery (ms) */
export const FALLBACK_POLL_INTERVAL_MS = 10_000

// ---------------------------------------------------------------------------
// Scoring – tier-based speed bonus
// ---------------------------------------------------------------------------

export interface ScoreResult {
  points: number
  tier: 'ultra_fast' | 'fast' | 'normal' | 'slow' | 'expired'
  isCorrect: boolean
}

/**
 * Calculate points for an answer using the tier-based speed bonus system.
 *
 * | % of timer used | Points |
 * |-----------------|--------|
 * | 0–20 %          | 150    |
 * | 20–50 %         | 120    |
 * | 50–80 %         | 100    |
 * | 80–100 %        | 80     |
 * | Timer expired   | 0      |
 */
export function calculatePoints(
  isCorrect: boolean,
  timeTakenMs: number,
  timerDurationMs: number,
  isCriticalDecision = false,
): ScoreResult {
  if (!isCorrect) {
    return { points: 0, tier: 'expired', isCorrect: false }
  }

  if (timeTakenMs >= timerDurationMs) {
    return { points: 0, tier: 'expired', isCorrect: true }
  }

  const pct = (timeTakenMs / timerDurationMs) * 100

  let basePoints: number
  let tier: ScoreResult['tier']

  if (pct <= 20) {
    basePoints = 150
    tier = 'ultra_fast'
  } else if (pct <= 50) {
    basePoints = 120
    tier = 'fast'
  } else if (pct <= 80) {
    basePoints = 100
    tier = 'normal'
  } else {
    basePoints = 80
    tier = 'slow'
  }

  if (isCriticalDecision) {
    basePoints *= 2
  }

  return { points: basePoints, tier, isCorrect: true }
}

// ---------------------------------------------------------------------------
// Game-status helpers
// ---------------------------------------------------------------------------

export type GameStatus = 'lobby' | 'playing' | 'reveal' | 'finished'

export type AdvanceAction = 'start' | 'to_reveal' | 'to_next_question' | 'to_finished'

/** Valid state transitions (from → allowed actions) */
export const VALID_TRANSITIONS: Record<GameStatus, AdvanceAction[]> = {
  lobby: ['start'],
  playing: ['to_reveal'],
  reveal: ['to_next_question', 'to_finished'],
  finished: [],
}

/** Get the target status for an action */
export function targetStatus(action: AdvanceAction): GameStatus {
  switch (action) {
    case 'start':
      return 'playing'
    case 'to_reveal':
      return 'reveal'
    case 'to_next_question':
      return 'playing'
    case 'to_finished':
      return 'finished'
  }
}

/**
 * Returns the timer duration for a question type.
 */
export function getTimerDuration(
  questionType: 'multiple-choice' | 'open-ended',
  isCritical = false,
): number {
  const base =
    questionType === 'open-ended'
      ? TIMER_MS.OPEN_ENDED
      : TIMER_MS.MULTIPLE_CHOICE

  return isCritical ? Math.round(base / TIMER_MS.CRITICAL_DIVIDER) : base
}
