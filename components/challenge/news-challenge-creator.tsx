"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"

import { formatDistanceToNow } from "date-fns"
import { ExternalLink, Loader2, Radar, Terminal, Zap } from "lucide-react"
import { toast } from "sonner"

import { GenerationSteps } from "@/components/challenge/generation-steps"
import { NewsCategoryFilter } from "@/components/news/news-category-filter"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useChallengeGeneration } from "@/hooks/use-challenge-generation"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api"
import type { NewsContext } from "@/types/conversation"
import type { NewsCategory, NewsFeedResponse, NewsItem, NewsSeverity } from "@/types/news"

const QUESTION_COUNT = 5

const SEVERITY_BADGE: Record<NewsSeverity, { dot: string; badge: string }> = {
  CRITICAL: { dot: "bg-red-400", badge: "border-red-400/30 bg-red-400/5 text-red-400" },
  HIGH: { dot: "bg-orange-400", badge: "border-orange-400/30 bg-orange-400/5 text-orange-400" },
  MEDIUM: { dot: "bg-yellow-400", badge: "border-yellow-400/30 bg-yellow-400/5 text-yellow-400" },
  LOW: { dot: "bg-muted-foreground", badge: "border-border bg-background/30 text-muted-foreground" },
}

/** Context handed off from the /news page via sessionStorage */
interface NewsChallengeHandoff {
  items: Array<{ title: string; category: string; cves: string[]; summary: string }>
}

function formatRelativeTime(publishedAt: string): string {
  if (publishedAt === "unknown") return "recently"
  try {
    return formatDistanceToNow(new Date(publishedAt), { addSuffix: true })
  } catch {
    return "recently"
  }
}

function buildTopicFromNews(item: NewsItem): string {
  const cvePart = item.cves.length > 0 ? ` (${item.cves.slice(0, 3).join(", ")})` : ""
  return `${item.title}${cvePart} — ${item.summary.slice(0, 280)}`
}

interface NewsChallengeCreatorProps {
  initialTopic?: string
}

export function NewsChallengeCreator({ initialTopic }: NewsChallengeCreatorProps) {
  const router = useRouter()
  const { phase, progress, message, challengeId, error, generate, reset } = useChallengeGeneration()

  const [category, setCategory] = useState<NewsCategory>("All")
  const [items, setItems] = useState<NewsItem[]>([])
  const [loadingNews, setLoadingNews] = useState(true)
  const [topic, setTopic] = useState(initialTopic ?? "")
  const [generatingSource, setGeneratingSource] = useState<string | null>(null)

  // Prefill from the /news page handoff (tagged items)
  useEffect(() => {
    if (initialTopic) return
    try {
      const raw = sessionStorage.getItem("news_challenge_context")
      if (!raw) return
      sessionStorage.removeItem("news_challenge_context")
      const handoff = JSON.parse(raw) as NewsChallengeHandoff
      const first = handoff.items?.[0]
      if (first) {
        const cvePart = first.cves.length > 0 ? ` (${first.cves.slice(0, 3).join(", ")})` : ""
        setTopic(`${first.title}${cvePart}`)
      }
    } catch {
      // Malformed handoff — ignore and start clean
    }
  }, [initialTopic])

  const fetchNews = useCallback(async (selected: NewsCategory): Promise<void> => {
    setLoadingNews(true)
    try {
      const response = await fetch(`/api/news?category=${encodeURIComponent(selected)}`)
      if (!response.ok) throw new Error(`Failed to fetch news: ${response.statusText}`)
      const json: ApiResponse<NewsFeedResponse> = await response.json()
      if (!json.success) throw new Error(json.error.message)
      setItems(json.data.items)
    } catch {
      toast.error("Could not load the threat feed", {
        description: "You can still type your own topic below.",
      })
      setItems([])
    } finally {
      setLoadingNews(false)
    }
  }, [])

  useEffect(() => {
    void fetchNews(category)
  }, [category, fetchNews])

  // Navigate to the generated challenge once ready
  useEffect(() => {
    if (phase === "completed" && challengeId) {
      router.push(`/challenges/${challengeId}`)
    }
  }, [phase, challengeId, router])

  // Surface generation errors and allow retrying
  useEffect(() => {
    if (phase === "error" && error) {
      toast.error("Generation failed", { description: error })
      setGeneratingSource(null)
      reset()
    }
  }, [phase, error, reset])

  const isGenerating = phase === "starting" || phase === "generating" || phase === "completed"

  const handleGenerateFromNews = (item: NewsItem): void => {
    if (isGenerating) return
    setGeneratingSource(item.id)
    const newsContext: NewsContext = {
      title: item.title,
      url: item.url,
      source: item.source,
      category: item.category,
      severity: item.severity,
      cves: item.cves,
      publishedAt: item.publishedAt,
    }
    void generate({
      topic: buildTopicFromNews(item),
      questionCount: QUESTION_COUNT,
      newsContext,
    })
  }

  const handleGenerateFromTopic = (): void => {
    const trimmed = topic.trim()
    if (trimmed.length < 10) {
      toast.error("Topic is too short", {
        description: "Describe the threat in at least 10 characters.",
      })
      return
    }
    if (isGenerating) return
    setGeneratingSource("custom")
    void generate({ topic: trimmed, questionCount: QUESTION_COUNT })
  }

  if (isGenerating) {
    return (
      <div className="min-h-[70vh]">
        <GenerationSteps currentStep={message} progress={progress} />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 space-y-10">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-green-500 font-mono text-xs uppercase tracking-widest">
          <Radar className="h-4 w-4" />
          <span>Live threat intelligence</span>
        </div>
        <h1 className="font-mono text-3xl md:text-4xl font-bold">
          This week&apos;s threats.{" "}
          <span className="text-green-500">Your next challenge.</span>
        </h1>
        <p className="text-muted-foreground max-w-2xl">
          Pick a headline from the latest security news and the AI will research it and build a
          playable challenge — or describe your own scenario.
        </p>
      </div>

      {/* Free topic input */}
      <div className="rounded-lg border border-border bg-background/50 backdrop-blur-sm p-6 space-y-3">
        <div className="flex items-center gap-2 font-mono text-sm text-muted-foreground">
          <Terminal className="h-4 w-4 text-green-500" />
          <span>Type your own threat topic</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleGenerateFromTopic()
            }}
            placeholder="e.g. Ransomware attack exploiting a VPN zero-day in a fintech company"
            className="font-mono text-sm"
          />
          <Button
            onClick={handleGenerateFromTopic}
            className="bg-green-500 text-black hover:bg-green-400 font-mono flex-shrink-0"
          >
            <Zap className="h-4 w-4 mr-2" />
            Generate challenge
          </Button>
        </div>
      </div>

      {/* News feed */}
      <div className="space-y-4">
        <NewsCategoryFilter selected={category} onChange={setCategory} />

        {loadingNews ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground font-mono text-sm gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-green-500" />
            Scanning threat feeds...
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground font-mono text-sm">
            No news available right now — type your own topic above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => {
              const severity = SEVERITY_BADGE[item.severity]
              return (
                <article
                  key={item.id}
                  className="group rounded-lg border border-border bg-background/50 hover:border-green-500/30 transition-all duration-300 p-5 flex flex-col gap-3 backdrop-blur-sm"
                >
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
                      {item.source} · {formatRelativeTime(item.publishedAt)}
                    </span>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/title flex items-start gap-1.5 font-mono text-sm font-semibold leading-snug text-foreground hover:text-green-400 transition-colors duration-200"
                  >
                    <span className="flex-1">{item.title}</span>
                    <ExternalLink className="h-3 w-3 flex-shrink-0 mt-0.5 opacity-0 group-hover/title:opacity-60 transition-opacity duration-200" />
                  </a>

                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {item.summary}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-green-500/20 bg-green-500/5 text-green-500/70 uppercase tracking-wide">
                      {item.category}
                    </span>
                    {item.cves.slice(0, 2).map((cve) => (
                      <span
                        key={cve}
                        className="font-mono text-[10px] px-2 py-0.5 rounded border border-border text-muted-foreground"
                      >
                        {cve}
                      </span>
                    ))}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleGenerateFromNews(item)}
                    disabled={generatingSource !== null}
                    className="mt-auto font-mono border-green-500/30 text-green-500 hover:bg-green-500/10 hover:text-green-400"
                  >
                    <Zap className="h-3.5 w-3.5 mr-2" />
                    Generate challenge
                  </Button>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
