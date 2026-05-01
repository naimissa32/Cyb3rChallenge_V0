/**
 * Challenge recommendation engine.
 *
 * Simple filter + sort algorithm based on the user's onboarding profile.
 * No ML needed — just smart matching on stack, role, and difficulty.
 */

import type { OnboardingProfile } from "@/types/onboarding"
import type { CatalogChallenge } from "@/types/catalog"

interface RecommendationOptions {
  profile: OnboardingProfile
  playedSlugs?: string[] // Challenges already played by this user
  limit?: number
}

/**
 * Score a challenge based on how well it matches the user's profile.
 * Higher score = more relevant.
 */
function scoreChallenge(
  challenge: CatalogChallenge,
  profile: OnboardingProfile
): number {
  let score = 0

  // Stack match: +3 per matching stack
  const stackOverlap = challenge.relevantStacks.filter((s) =>
    profile.stack.includes(s as OnboardingProfile["stack"][number])
  ).length
  score += stackOverlap * 3

  // Role match: +5 if user's role is in relevantRoles
  if (challenge.relevantRoles.includes(profile.roleId)) {
    score += 5
  }

  // Difficulty preference: +4 if matches default, +2 if adjacent
  if (challenge.difficulty === profile.defaultDifficulty) {
    score += 4
  } else {
    const difficultyOrder = ["easy", "medium", "hard"]
    const userIdx = difficultyOrder.indexOf(profile.defaultDifficulty)
    const challengeIdx = difficultyOrder.indexOf(challenge.difficulty)
    if (Math.abs(userIdx - challengeIdx) === 1) {
      score += 2
    }
  }

  // Bonus for higher play count (social proof)
  if (challenge.playCount > 10) score += 1
  if (challenge.playCount > 50) score += 1

  return score
}

/**
 * Recommend challenges from the catalog based on user profile.
 *
 * Algorithm:
 * 1. Filter out already-played challenges
 * 2. Score each challenge against the profile
 * 3. Sort by score (desc), then by recency
 * 4. Return top N
 */
export function recommendChallenges(
  catalog: CatalogChallenge[],
  options: RecommendationOptions
): CatalogChallenge[] {
  const { profile, playedSlugs = [], limit = 6 } = options

  // Filter out played challenges
  const unplayed = catalog.filter((c) => !playedSlugs.includes(c.slug))

  // Score and sort
  const scored = unplayed
    .map((challenge) => ({
      challenge,
      score: scoreChallenge(challenge, profile),
    }))
    .sort((a, b) => {
      // Primary: score descending
      if (b.score !== a.score) return b.score - a.score
      // Secondary: category variety (prefer different categories)
      return 0
    })

  // Ensure category variety in top results
  const result: CatalogChallenge[] = []
  const seenCategories = new Set<string>()

  // First pass: pick one from each matching category
  for (const { challenge } of scored) {
    if (result.length >= limit) break
    if (!seenCategories.has(challenge.category)) {
      result.push(challenge)
      seenCategories.add(challenge.category)
    }
  }

  // Second pass: fill remaining slots
  for (const { challenge } of scored) {
    if (result.length >= limit) break
    if (!result.includes(challenge)) {
      result.push(challenge)
    }
  }

  return result
}

/**
 * Get challenges for users who skipped onboarding (no profile).
 * Returns a diverse mix across categories and difficulties.
 */
export function getDefaultRecommendations(
  catalog: CatalogChallenge[],
  limit: number = 6
): CatalogChallenge[] {
  const result: CatalogChallenge[] = []
  const seenCategories = new Set<string>()

  // Pick one medium-difficulty challenge from each category
  const sorted = [...catalog].sort((a, b) => b.playCount - a.playCount)

  for (const challenge of sorted) {
    if (result.length >= limit) break
    if (!seenCategories.has(challenge.category) && challenge.difficulty === "medium") {
      result.push(challenge)
      seenCategories.add(challenge.category)
    }
  }

  // Fill remaining with popular challenges
  for (const challenge of sorted) {
    if (result.length >= limit) break
    if (!result.includes(challenge)) {
      result.push(challenge)
    }
  }

  return result
}
