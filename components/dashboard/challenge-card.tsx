"use client"

import Link from "next/link"
import { Clock, Users, ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import type { CatalogChallenge } from "@/types/catalog"
import { CATEGORY_MAP } from "@/lib/catalog/categories"

const DIFFICULTY_CONFIG = {
  easy:   { label: "Easy",   color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20" },
  medium: { label: "Medium", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  hard:   { label: "Hard",   color: "text-red-400",   bg: "bg-red-500/10",   border: "border-red-500/20"   },
} as const

const SEVERITY_DOT = {
  easy:   "bg-green-400",
  medium: "bg-amber-400",
  hard:   "bg-red-400",
} as const

interface ChallengeCardProps {
  challenge: CatalogChallenge
}

export function ChallengeCard({ challenge }: ChallengeCardProps) {
  const diff = DIFFICULTY_CONFIG[challenge.difficulty]
  const category = CATEGORY_MAP[challenge.category]

  return (
    <div className="group flex flex-col gap-3 rounded-lg border border-white/5 bg-[#0d0d0f] p-4 transition-all duration-200 hover:border-green-500/20 hover:bg-green-500/[0.02]">
      {/* Top row: severity dot + category + difficulty badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={cn("h-2 w-2 rounded-full", SEVERITY_DOT[challenge.difficulty])} />
          <span className={cn("text-xs font-mono", category?.color ?? "text-zinc-400")}>
            {category?.label ?? challenge.category}
          </span>
        </div>
        <span
          className={cn(
            "rounded px-1.5 py-0.5 font-mono text-[10px]",
            diff.bg,
            diff.color
          )}
        >
          {diff.label}
        </span>
      </div>

      {/* Title + subtitle */}
      <div className="flex flex-col gap-1 min-h-[52px]">
        <h3 className="font-mono text-sm font-medium text-white line-clamp-1 group-hover:text-green-400 transition-colors">
          {challenge.title}
        </h3>
        <p className="text-xs text-zinc-500 line-clamp-2">
          {challenge.subtitle}
        </p>
      </div>

      {/* Inspired by */}
      {challenge.inspiredBy.source && (
        <div className="flex items-center gap-1.5 rounded border border-white/5 bg-white/[0.02] px-2 py-1.5">
          <ExternalLink className="h-3 w-3 text-zinc-600 flex-shrink-0" />
          <span className="text-[10px] text-zinc-500 truncate">
            {challenge.inspiredBy.cve && (
              <span className="text-red-400 font-mono mr-1">{challenge.inspiredBy.cve}</span>
            )}
            {challenge.inspiredBy.source}
          </span>
        </div>
      )}

      {/* Footer: time + plays + CTA */}
      <div className="flex items-center justify-between mt-auto pt-1">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-zinc-600">
            <Clock className="h-3 w-3" />
            <span className="text-[10px] font-mono">{challenge.estimatedMinutes}min</span>
          </div>
          {challenge.playCount > 0 && (
            <div className="flex items-center gap-1 text-zinc-600">
              <Users className="h-3 w-3" />
              <span className="text-[10px] font-mono">{challenge.playCount}</span>
            </div>
          )}
        </div>

        <Link
          href={`/simulation/${challenge.id}/brief`}
          className="rounded-md border border-green-500/20 bg-green-500/10 px-3 py-1 font-mono text-[11px] text-green-400 transition-colors hover:bg-green-500/15"
        >
          Jugar
        </Link>
      </div>
    </div>
  )
}
