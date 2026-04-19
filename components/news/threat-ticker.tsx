"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowRight, ExternalLink } from "lucide-react"
import { formatDistanceToNow } from "date-fns"

import { cn } from "@/lib/utils"
import { useScrollReveal } from "@/hooks/use-scroll-reveal"
import type { NewsItem, NewsFeedResponse, NewsSeverity } from "@/types/news"
import type { ApiResponse } from "@/types/api"

// ─── Severity — minimal, typographic ────────────────────────────────────────

interface SeverityStyle {
  bar: string        // Left accent bar color
  dot: string        // Pulse dot color
  label: string      // Text color for severity label
}

const SEVERITY_STYLE: Record<NewsSeverity, SeverityStyle> = {
  CRITICAL: {
    bar: "bg-red-500",
    dot: "bg-red-500",
    label: "text-red-400/80",
  },
  HIGH: {
    bar: "bg-orange-500",
    dot: "bg-orange-500",
    label: "text-orange-400/80",
  },
  MEDIUM: {
    bar: "bg-yellow-500/70",
    dot: "bg-yellow-500/70",
    label: "text-yellow-500/70",
  },
  LOW: {
    bar: "bg-white/15",
    dot: "bg-white/30",
    label: "text-white/40",
  },
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatRelativeTime(publishedAt: string): string {
  if (publishedAt === "unknown") return "unknown"
  try {
    return formatDistanceToNow(new Date(publishedAt), { addSuffix: true })
  } catch {
    return "unknown"
  }
}

// ─── Skeleton ────────────────────────────────────────────────────────────────

function SkeletonCard(): React.ReactElement {
  return (
    <div className="relative min-w-[360px] max-w-[400px] flex-shrink-0 snap-start rounded-xl border border-white/[0.06] bg-[#0a0a0c] p-7 animate-pulse">
      <div className="absolute left-0 top-5 bottom-5 w-[2px] rounded-full bg-white/5" />
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="h-2.5 w-24 rounded bg-white/5" />
          <div className="h-2.5 w-16 rounded bg-white/5" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-full rounded bg-white/5" />
          <div className="h-4 w-4/5 rounded bg-white/5" />
        </div>
        <div className="space-y-2">
          <div className="h-3 w-full rounded bg-white/[0.04]" />
          <div className="h-3 w-3/4 rounded bg-white/[0.04]" />
        </div>
        <div className="flex gap-2">
          <div className="h-5 w-20 rounded-full bg-white/5" />
          <div className="h-5 w-20 rounded-full bg-white/5" />
        </div>
        <div className="h-px bg-white/5" />
        <div className="h-4 w-32 rounded bg-white/5" />
      </div>
    </div>
  )
}

// ─── Threat card — refined, minimal, premium ────────────────────────────────

interface ThreatCardProps {
  item: NewsItem
  onCreateChallenge: (item: NewsItem) => void
}

function ThreatCard({ item, onCreateChallenge }: ThreatCardProps): React.ReactElement {
  const style = SEVERITY_STYLE[item.severity]
  const relativeTime = formatRelativeTime(item.publishedAt)

  return (
    <article
      className={cn(
        "group relative min-w-[360px] max-w-[400px] flex-shrink-0 snap-start",
        "rounded-xl border border-white/[0.06] bg-[#0a0a0c]",
        "transition-all duration-300 ease-out",
        "hover:border-white/[0.12] hover:bg-[#0c0c0e] hover:-translate-y-0.5",
        "hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.8)]"
      )}
    >
      {/* Severity left accent bar */}
      <div
        className={cn(
          "absolute left-0 top-5 bottom-5 w-[2px] rounded-full transition-all duration-300",
          style.bar,
          "group-hover:top-4 group-hover:bottom-4"
        )}
      />

      <div className="p-7 flex flex-col h-full">
        {/* Meta row — severity + category + time */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-1.5 w-1.5 items-center justify-center">
              {(item.severity === "CRITICAL" || item.severity === "HIGH") && (
                <span
                  className={cn(
                    "absolute inline-flex h-full w-full animate-ping rounded-full opacity-60",
                    style.dot
                  )}
                />
              )}
              <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", style.dot)} />
            </div>
            <span className={cn("font-mono text-[10px] font-semibold uppercase tracking-[0.18em]", style.label)}>
              {item.severity}
            </span>
            <span className="text-white/15">/</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/35">
              {item.category}
            </span>
          </div>
          <span className="font-mono text-[10px] text-white/25 tabular-nums">
            {relativeTime}
          </span>
        </div>

        {/* Title */}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group/title block mb-3"
        >
          <h3 className="font-mono text-[15px] font-semibold leading-[1.45] text-white/90 transition-colors duration-200 group-hover/title:text-white line-clamp-2">
            {item.title}
            <ExternalLink className="inline-block ml-1.5 h-3 w-3 opacity-0 -translate-y-px transition-all duration-200 group-hover/title:opacity-40" />
          </h3>
        </a>

        {/* Summary */}
        <p className="text-[13px] text-white/45 leading-relaxed line-clamp-2 mb-5">
          {item.summary}
        </p>

        {/* CVE chips */}
        {item.cves.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-6">
            {item.cves.slice(0, 2).map((cve) => (
              <span
                key={cve}
                className="font-mono text-[10px] font-medium px-2 py-0.5 rounded-full border border-white/10 bg-white/[0.02] text-white/55 tracking-wide"
              >
                {cve}
              </span>
            ))}
            {item.cves.length > 2 && (
              <span className="font-mono text-[10px] font-medium px-2 py-0.5 rounded-full border border-white/[0.08] text-white/40 tracking-wide">
                +{item.cves.length - 2}
              </span>
            )}
          </div>
        )}

        {/* Spacer to push CTA to bottom */}
        <div className="flex-1" />

        {/* Divider + CTA — typographic, no button chrome */}
        <div className="pt-5 border-t border-white/[0.05]">
          <button
            type="button"
            onClick={() => onCreateChallenge(item)}
            className="w-full flex items-center justify-between font-mono text-[12px] tracking-wide text-white/55 transition-colors duration-200 group-hover:text-green-400"
            aria-label={`Create challenge based on: ${item.title}`}
          >
            <span>Create challenge</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </article>
  )
}

// ─── ThreatTicker ────────────────────────────────────────────────────────────

export function ThreatTicker(): React.ReactElement | null {
  const router = useRouter()
  const { ref, isVisible } = useScrollReveal()
  const [items, setItems] = useState<NewsItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  // Fetch news
  useEffect(() => {
    let cancelled = false

    async function loadNews(): Promise<void> {
      try {
        const res = await fetch("/api/news?category=All")
        if (!res.ok) {
          setHasError(true)
          return
        }

        const json = (await res.json()) as ApiResponse<NewsFeedResponse>

        if (!json.success) {
          setHasError(true)
          return
        }

        if (!cancelled) {
          setItems(json.data.items.slice(0, 6))
        }
      } catch {
        if (!cancelled) setHasError(true)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void loadNews()
    return () => { cancelled = true }
  }, [])

  function handleCreateChallenge(item: NewsItem): void {
    const context = {
      items: [
        {
          title: item.title,
          category: item.category,
          cves: item.cves,
          summary: item.summary,
        },
      ],
      generatedAt: new Date().toISOString(),
    }

    sessionStorage.setItem("news_challenge_context", JSON.stringify(context))
    router.push("/simulation/create")
  }

  if (hasError) return null
  if (!isLoading && items.length === 0) return null

  return (
    <section
      ref={ref}
      id="threat-ticker"
      className={cn(
        "py-24 sm:py-32 border-t border-white/5",
        isVisible ? "reveal-visible" : "reveal-hidden"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-12">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-green-500 opacity-50" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-500" />
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-green-500/70">
                Live Threat Intelligence
              </span>
            </div>

            <h2 className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Stay on top of the latest threats
            </h2>

            <p className="text-sm text-white/45 max-w-lg leading-relaxed">
              Read the latest attacks, understand the patterns, and launch a challenge inspired by them. Learn how they happened — and get ready.
            </p>
          </div>

          <Link
            href="/news"
            className="group font-mono text-sm text-white/50 hover:text-green-400 transition-colors duration-200 flex-shrink-0 self-start sm:self-auto flex items-center gap-1.5"
          >
            View full Threat Feed
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Infinite marquee */}
        <div className="relative overflow-hidden">
          {/* Fade edges */}
          <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

          {isLoading ? (
            <div className="flex gap-5 pb-4">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : (
            <div
              className={cn(
                "flex gap-5 w-max pb-4 animate-marquee",
                isPaused && "animate-marquee-paused"
              )}
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
              {/* Original set */}
              {items.map((item) => (
                <ThreatCard
                  key={`a-${item.id}`}
                  item={item}
                  onCreateChallenge={handleCreateChallenge}
                />
              ))}
              {/* Duplicate set for seamless loop */}
              {items.map((item) => (
                <ThreatCard
                  key={`b-${item.id}`}
                  item={item}
                  onCreateChallenge={handleCreateChallenge}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
