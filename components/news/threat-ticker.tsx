"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, ExternalLink } from "lucide-react"
import { formatDistanceToNow } from "date-fns"

import { cn } from "@/lib/utils"
import type { NewsItem, NewsFeedResponse, NewsSeverity } from "@/types/news"
import type { ApiResponse } from "@/types/api"

// ─── Severity → left border color ───────────────────────────────────────────

const SEVERITY_BORDER: Record<NewsSeverity, string> = {
  CRITICAL: "border-l-red-400",
  HIGH: "border-l-orange-400",
  MEDIUM: "border-l-yellow-400",
  LOW: "border-l-border",
}

const SEVERITY_DOT: Record<NewsSeverity, string> = {
  CRITICAL: "bg-red-400",
  HIGH: "bg-orange-400",
  MEDIUM: "bg-yellow-400",
  LOW: "bg-muted-foreground",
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

function SkeletonCard() {
  return (
    <div className="min-w-[320px] max-w-[360px] flex-shrink-0 snap-start rounded-lg border border-border border-l-2 border-l-border bg-background/50 backdrop-blur-sm p-5 flex flex-col gap-3 animate-pulse">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div className="h-1.5 w-1.5 rounded-full bg-border" />
          <div className="h-4 w-16 rounded bg-border" />
        </div>
        <div className="h-3 w-28 rounded bg-border" />
      </div>
      <div className="space-y-2">
        <div className="h-3.5 w-full rounded bg-border" />
        <div className="h-3.5 w-4/5 rounded bg-border" />
      </div>
      <div className="flex gap-1.5">
        <div className="h-5 w-24 rounded bg-border" />
      </div>
      <div className="h-8 w-full rounded border border-border mt-auto" />
    </div>
  )
}

// ─── Compact news card ───────────────────────────────────────────────────────

interface CompactNewsCardProps {
  item: NewsItem
  onCreateChallenge: (item: NewsItem) => void
}

function CompactNewsCard({ item, onCreateChallenge }: CompactNewsCardProps) {
  const relativeTime = formatRelativeTime(item.publishedAt)

  return (
    <article
      className={cn(
        "group min-w-[320px] max-w-[360px] flex-shrink-0 snap-start",
        "rounded-lg border border-border border-l-2 bg-background/50 backdrop-blur-sm",
        "hover:border-green-500/20 hover:bg-muted/5 transition-colors duration-200",
        "p-5 flex flex-col gap-3",
        SEVERITY_BORDER[item.severity]
      )}
    >
      {/* Top row: severity dot + source/time */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", SEVERITY_DOT[item.severity])} />
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            {item.severity}
          </span>
        </div>
        <span className="text-[10px] text-muted-foreground/60 font-mono truncate">
          {item.source} · {relativeTime}
        </span>
      </div>

      {/* Title */}
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group/title flex items-start gap-1.5 font-mono text-sm font-semibold leading-snug text-foreground hover:text-green-400 transition-colors duration-200 line-clamp-2"
      >
        <span className="flex-1">{item.title}</span>
        <ExternalLink className="h-3 w-3 flex-shrink-0 mt-0.5 opacity-0 group-hover/title:opacity-60 transition-opacity duration-200" />
      </a>

      {/* CVE chips: max 2 visible */}
      {item.cves.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {item.cves.slice(0, 2).map((cve) => (
            <span
              key={cve}
              className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border text-muted-foreground"
            >
              {cve}
            </span>
          ))}
          {item.cves.length > 2 && (
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border text-muted-foreground">
              +{item.cves.length - 2}
            </span>
          )}
        </div>
      )}

      {/* CTA: always visible */}
      <button
        type="button"
        onClick={() => onCreateChallenge(item)}
        className="mt-auto w-full flex items-center justify-between gap-2 px-3 py-2 rounded border border-border text-xs font-mono text-muted-foreground hover:border-green-500/30 hover:text-green-500 transition-colors duration-200"
        aria-label={`Crear challenge basado en: ${item.title}`}
      >
        <span>Crear challenge</span>
        <ArrowRight className="h-3 w-3" />
      </button>
    </article>
  )
}

// ─── ThreatTicker ────────────────────────────────────────────────────────────

export function ThreatTicker(): React.ReactElement | null {
  const router = useRouter()
  const sectionRef = useRef<HTMLElement>(null)
  const [items, setItems] = useState<NewsItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  // Intersection Observer for fade-in
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsVisible(true)
      },
      { threshold: 0.1 }
    )

    observer.observe(el)
    return () => observer.unobserve(el)
  }, [])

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

  // Error: silent — don't break the home page
  if (hasError) return null

  // Empty state: don't render the section
  if (!isLoading && items.length === 0) return null

  return (
    <section
      ref={sectionRef}
      id="threat-ticker"
      className={cn(
        "pt-0 pb-16 sm:pb-24 transition-all duration-700",
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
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
              Entrena con las amenazas de hoy
            </h2>

            <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
              Challenges generados con IA basados en CVEs y ataques recientes.
              Elegí una amenaza y aprendé a responder como un experto.
            </p>
          </div>

          <Link
            href="/news"
            className="font-mono text-sm text-green-400 hover:text-green-300 transition-colors duration-200 flex-shrink-0 self-start sm:self-auto"
          >
            Ver Threat Feed completo →
          </Link>
        </div>

        {/* Horizontal scroll with gradient fades */}
        <div className="relative">
          {/* Left fade */}
          <div className="absolute left-0 top-0 bottom-4 w-8 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
          {/* Right fade */}
          <div className="absolute right-0 top-0 bottom-4 w-8 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

          <div
            className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
              : items.map((item) => (
                  <CompactNewsCard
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
