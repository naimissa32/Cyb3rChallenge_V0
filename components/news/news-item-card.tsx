"use client"

import { formatDistanceToNow } from "date-fns"
import { Bookmark, BookmarkCheck, ExternalLink } from "lucide-react"

import { cn } from "@/lib/utils"
import type { NewsItem, NewsSeverity } from "@/types/news"

const SEVERITY_CONFIG: Record<
  NewsSeverity,
  { dot: string; label: string; badge: string }
> = {
  CRITICAL: {
    dot: "bg-red-400",
    label: "text-red-400",
    badge: "border-red-400/30 bg-red-400/5 text-red-400",
  },
  HIGH: {
    dot: "bg-orange-400",
    label: "text-orange-400",
    badge: "border-orange-400/30 bg-orange-400/5 text-orange-400",
  },
  MEDIUM: {
    dot: "bg-yellow-400",
    label: "text-yellow-400",
    badge: "border-yellow-400/30 bg-yellow-400/5 text-yellow-400",
  },
  LOW: {
    dot: "bg-muted-foreground",
    label: "text-muted-foreground",
    badge: "border-border bg-background/30 text-muted-foreground",
  },
}

function formatRelativeTime(publishedAt: string): string {
  if (publishedAt === "unknown") return "unknown"
  try {
    return formatDistanceToNow(new Date(publishedAt), { addSuffix: true })
  } catch {
    return "unknown"
  }
}

interface NewsItemCardProps {
  item: NewsItem
  isTagged: boolean
  onToggleTag: () => void
}

export function NewsItemCard({ item, isTagged, onToggleTag }: NewsItemCardProps) {
  const severity = SEVERITY_CONFIG[item.severity]
  const relativeTime = formatRelativeTime(item.publishedAt)

  return (
    <article className="group rounded-lg border border-border bg-background/50 hover:border-green-500/20 transition-all duration-300 p-5 flex flex-col gap-3 backdrop-blur-sm">
      {/* Top row: severity + source/time */}
      <div className="flex items-center justify-between gap-2">
        <div
          className={cn(
            "flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-mono uppercase tracking-widest",
            severity.badge
          )}
        >
          <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", severity.dot)} />
          <span>{item.severity}</span>
        </div>

        <span className="text-xs text-muted-foreground font-mono truncate">
          {item.source} · {relativeTime}
        </span>
      </div>

      {/* Title */}
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group/title flex items-start gap-1.5 font-mono text-sm font-semibold leading-snug text-foreground hover:text-green-400 transition-colors duration-200"
      >
        <span className="flex-1">{item.title}</span>
        <ExternalLink className="h-3 w-3 flex-shrink-0 mt-0.5 opacity-0 group-hover/title:opacity-60 transition-opacity duration-200" />
      </a>

      {/* Summary */}
      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
        {item.summary}
      </p>

      {/* CVE chips + tag button */}
      <div className="flex items-center justify-between gap-2 mt-auto pt-1">
        <div className="flex flex-wrap gap-1.5">
          {item.cves.slice(0, 3).map((cve) => (
            <span
              key={cve}
              className="font-mono text-xs px-2 py-0.5 rounded border border-border text-muted-foreground"
            >
              {cve}
            </span>
          ))}
          {item.cves.length > 3 && (
            <span className="font-mono text-xs px-2 py-0.5 rounded border border-border text-muted-foreground">
              +{item.cves.length - 3}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTag}
          aria-label={isTagged ? "Quitar tag" : "Agregar tag"}
          className={cn(
            "flex-shrink-0 p-1 rounded transition-colors duration-200",
            isTagged
              ? "text-green-500"
              : "text-muted-foreground hover:text-green-500"
          )}
        >
          {isTagged ? (
            <BookmarkCheck className="h-4 w-4" />
          ) : (
            <Bookmark className="h-4 w-4" />
          )}
        </button>
      </div>
    </article>
  )
}
