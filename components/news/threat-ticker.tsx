"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowRight, ExternalLink, Shield, Flame, AlertTriangle, Activity } from "lucide-react"
import { formatDistanceToNow } from "date-fns"

import { cn } from "@/lib/utils"
import { useScrollReveal } from "@/hooks/use-scroll-reveal"
import type { NewsItem, NewsFeedResponse, NewsSeverity, NewsCategory } from "@/types/news"
import type { ApiResponse } from "@/types/api"

// ─── Severity visual config ─────────────────────────────────────────────────

interface SeverityConfig {
  gradient: string
  border: string
  icon: typeof Shield
  glow: string
  badge: string
  ctaText: string
}

const SEVERITY_CONFIG: Record<NewsSeverity, SeverityConfig> = {
  CRITICAL: {
    gradient: "from-red-500/15 via-red-500/5 to-transparent",
    border: "border-red-500/30 hover:border-red-500/50",
    icon: Flame,
    glow: "shadow-red-500/10",
    badge: "bg-red-500/20 text-red-400",
    ctaText: "Train on this threat",
  },
  HIGH: {
    gradient: "from-orange-500/12 via-orange-500/4 to-transparent",
    border: "border-orange-500/25 hover:border-orange-500/40",
    icon: AlertTriangle,
    glow: "shadow-orange-500/10",
    badge: "bg-orange-500/15 text-orange-400",
    ctaText: "Practice response",
  },
  MEDIUM: {
    gradient: "from-yellow-500/10 via-yellow-500/3 to-transparent",
    border: "border-yellow-500/20 hover:border-yellow-500/35",
    icon: Shield,
    glow: "shadow-yellow-500/5",
    badge: "bg-yellow-500/15 text-yellow-400",
    ctaText: "Create challenge",
  },
  LOW: {
    gradient: "from-white/5 via-white/2 to-transparent",
    border: "border-border/60 hover:border-border",
    icon: Activity,
    glow: "shadow-none",
    badge: "bg-white/10 text-white/50",
    ctaText: "Create challenge",
  },
}

// ─── Category visual patterns ────────────────────────────────────────────────

const CATEGORY_PATTERN: Record<string, string> = {
  Ransomware: "🔒",
  Phishing: "🎣",
  Cloud: "☁️",
  APT: "🎯",
  "Zero-Day": "💥",
  "Data Breach": "📊",
  Malware: "🦠",
  All: "⚡",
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

// ─── Skeleton card ───────────────────────────────────────────────────────────

function SkeletonCard(): React.ReactElement {
  return (
    <div className="min-w-[340px] max-w-[380px] flex-shrink-0 snap-start rounded-xl border border-border/40 bg-background/50 p-6 flex flex-col gap-4 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-border/50" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-16 rounded bg-border/50" />
          <div className="h-2.5 w-24 rounded bg-border/30" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-4 w-full rounded bg-border/40" />
        <div className="h-4 w-4/5 rounded bg-border/30" />
      </div>
      <div className="h-3 w-full rounded bg-border/20" />
      <div className="h-10 w-full rounded-lg border border-border/40 mt-auto" />
    </div>
  )
}

// ─── Threat card — visually impactful ────────────────────────────────────────

interface ThreatCardProps {
  item: NewsItem
  onCreateChallenge: (item: NewsItem) => void
}

function ThreatCard({ item, onCreateChallenge }: ThreatCardProps): React.ReactElement {
  const config = SEVERITY_CONFIG[item.severity]
  const SeverityIcon = config.icon
  const relativeTime = formatRelativeTime(item.publishedAt)
  const emoji = CATEGORY_PATTERN[item.category] ?? "⚡"

  return (
    <article
      className={cn(
        "group min-w-[340px] max-w-[380px] flex-shrink-0 snap-start",
        "rounded-xl border bg-background/50 backdrop-blur-sm",
        "transition-all duration-300",
        "hover:-translate-y-1 hover:shadow-xl",
        config.border,
        config.glow
      )}
    >
      {/* Severity gradient overlay */}
      <div className={cn(
        "rounded-t-xl bg-gradient-to-b p-6 pb-4",
        config.gradient
      )}>
        {/* Top row: category emoji + severity badge */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl leading-none" role="img" aria-label={item.category}>
              {emoji}
            </span>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-white/30 block">
                {item.category}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <SeverityIcon className="h-3.5 w-3.5" />
            <span className={cn(
              "font-mono text-[10px] uppercase tracking-widest font-semibold px-2 py-0.5 rounded-full",
              config.badge
            )}>
              {item.severity}
            </span>
          </div>
        </div>

        {/* Title */}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group/title flex items-start gap-2"
        >
          <h3 className="font-mono text-sm font-semibold leading-snug text-foreground group-hover/title:text-green-400 transition-colors duration-200 line-clamp-2 flex-1">
            {item.title}
          </h3>
          <ExternalLink className="h-3 w-3 flex-shrink-0 mt-1 opacity-0 group-hover/title:opacity-60 transition-opacity duration-200 text-white/40" />
        </a>
      </div>

      {/* Body */}
      <div className="px-6 pb-6 pt-3 flex flex-col gap-4">
        {/* Summary — truncated */}
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
          {item.summary}
        </p>

        {/* CVE chips + time */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {item.cves.slice(0, 2).map((cve) => (
              <span
                key={cve}
                className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border/80 text-muted-foreground bg-white/[0.02]"
              >
                {cve}
              </span>
            ))}
            {item.cves.length > 2 && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border/60 text-muted-foreground">
                +{item.cves.length - 2}
              </span>
            )}
          </div>
          <span className="text-[10px] text-muted-foreground/50 font-mono whitespace-nowrap">
            {relativeTime}
          </span>
        </div>

        {/* CTA — urgency-driven */}
        <button
          type="button"
          onClick={() => onCreateChallenge(item)}
          className={cn(
            "w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg",
            "text-xs font-mono font-semibold",
            "bg-green-500/10 text-green-500 border border-green-500/20",
            "hover:bg-green-500 hover:text-black hover:border-green-500",
            "transition-all duration-200"
          )}
          aria-label={`Create challenge based on: ${item.title}`}
        >
          <span>{config.ctaText}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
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

  // Error: silent — don't break the landing
  if (hasError) return null

  // Empty state: don't render the section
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
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-green-500 opacity-50" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-500" />
              </span>
              <span className="font-mono text-xs uppercase tracking-widest text-green-500/70">
                Live Threat Intelligence
              </span>
            </div>

            <h2 className="font-mono text-2xl sm:text-3xl font-bold text-foreground">
              Train with today&apos;s threats
            </h2>

            <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
              Real vulnerabilities. Real attack patterns. Turn the latest threats into hands-on practice.
            </p>
          </div>

          <Link
            href="/news"
            className="font-mono text-sm text-green-400 hover:text-green-300 transition-colors duration-200 flex-shrink-0 self-start sm:self-auto flex items-center gap-1.5"
          >
            View full Threat Feed
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Horizontal scroll */}
        <div className="relative">
          {/* Left fade */}
          <div className="absolute left-0 top-0 bottom-4 w-8 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
          {/* Right fade */}
          <div className="absolute right-0 top-0 bottom-4 w-8 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

          <div
            className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
              : items.map((item) => (
                  <ThreatCard
                    key={item.id}
                    item={item}
                    onCreateChallenge={handleCreateChallenge}
                  />
                ))}
          </div>
        </div>
      </div>
    </section>
  )
}
