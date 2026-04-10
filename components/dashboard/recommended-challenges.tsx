"use client"

import Link from "next/link"
import { ChallengeCard } from "@/components/dashboard/challenge-card"
import type { CatalogChallenge } from "@/types/catalog"

interface RecommendedChallengesProps {
  challenges: CatalogChallenge[]
  profileLabel?: string
}

export function RecommendedChallenges({ challenges, profileLabel }: RecommendedChallengesProps) {
  if (challenges.length === 0) {
    return (
      <div className="rounded-lg border border-white/5 bg-[#0d0d0f] px-4 py-8 text-center">
        <p className="font-mono text-sm text-zinc-600">
          No hay challenges disponibles aún.
        </p>
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
            {profileLabel ? "Recomendados para vos" : "Populares"}
          </p>
          {profileLabel && (
            <span className="rounded border border-white/5 bg-white/[0.02] px-2 py-0.5 font-mono text-[10px] text-zinc-600">
              {profileLabel}
            </span>
          )}
        </div>
        <Link
          href="/simulation/library"
          className="font-mono text-[11px] text-zinc-600 transition-colors hover:text-zinc-400"
        >
          ver todos &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {challenges.map((challenge) => (
          <ChallengeCard key={challenge.id} challenge={challenge} />
        ))}
      </div>
    </section>
  )
}
