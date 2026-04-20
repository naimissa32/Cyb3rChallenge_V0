"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle } from "lucide-react"

import { useNewsStore } from "@/store/news-store"
import { NewsCategoryFilter } from "@/components/news/news-category-filter"
import { NewsItemCard } from "@/components/news/news-item-card"
import { GenerateChallengeBar } from "@/components/news/generate-challenge-bar"
import { rerankByProfile } from "@/lib/news/profile-reranker"
import type { NewsCategory, NewsItem, NewsFeedResponse } from "@/types/news"
import type { OnboardingProfile } from "@/types/onboarding"

// ─── Skeleton card ────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="rounded-lg border border-border bg-background/50 p-5 flex flex-col gap-3 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-5 w-20 rounded bg-muted/40" />
        <div className="h-4 w-32 rounded bg-muted/30" />
      </div>
      <div className="h-4 w-full rounded bg-muted/40" />
      <div className="h-4 w-4/5 rounded bg-muted/40" />
      <div className="h-3 w-full rounded bg-muted/30" />
      <div className="h-3 w-3/4 rounded bg-muted/30" />
      <div className="flex items-center justify-between mt-auto pt-1">
        <div className="flex gap-1.5">
          <div className="h-5 w-24 rounded bg-muted/30" />
          <div className="h-5 w-20 rounded bg-muted/30" />
        </div>
        <div className="h-4 w-4 rounded bg-muted/30" />
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function NewsFeed() {
  const router = useRouter()
  const { taggedIds, toggleTag, clearTags, isTagged } = useNewsStore()

  const [category, setCategory] = useState<NewsCategory>("All")
  const [items, setItems] = useState<NewsItem[]>([])
  const [userStacks, setUserStacks] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fetchedAt, setFetchedAt] = useState<string | null>(null)
  const [cached, setCached] = useState(false)

  // Load user profile for personalized reranking
  useEffect(() => {
    fetch("/api/onboarding")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { data?: OnboardingProfile | null } | null) => {
        if (json?.data?.stack) setUserStacks(json.data.stack)
      })
      .catch(() => {})
  }, [])

  const fetchNews = useCallback(async (selectedCategory: NewsCategory) => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams({ category: selectedCategory })
      const res = await fetch(`/api/news?${params.toString()}`)

      if (!res.ok) {
        throw new Error(`Error ${res.status}: No se pudo cargar el feed`)
      }

      const json: { success: boolean; data?: NewsFeedResponse; error?: { message: string } } =
        await res.json()

      if (!json.success || !json.data) {
        throw new Error(json.error?.message ?? "Respuesta inválida del servidor")
      }

      setItems(
        userStacks.length > 0
          ? rerankByProfile(json.data.items, userStacks)
          : json.data.items
      )
      setFetchedAt(json.data.fetchedAt)
      setCached(json.data.cached)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error desconocido"
      setError(message)
      setItems([])
    } finally {
      setIsLoading(false)
    }
  }, [userStacks])

  useEffect(() => {
    void fetchNews(category)
  }, [category, fetchNews])

  function handleCategoryChange(newCategory: NewsCategory): void {
    setCategory(newCategory)
  }

  // Items de la categoría actual que el usuario tagueó
  const currentTaggedItems = items.filter((item) => isTagged(item.id))

  function handleGenerate(): void {
    if (currentTaggedItems.length === 0) return

    const context = {
      items: currentTaggedItems.map(({ title, category: cat, cves, summary }) => ({
        title,
        category: cat,
        cves,
        summary,
      })),
      generatedAt: new Date().toISOString(),
    }

    sessionStorage.setItem("news_challenge_context", JSON.stringify(context))
    router.push("/simulation/create")
  }

  function formatFetchedAt(iso: string): string {
    try {
      return new Date(iso).toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      })
    } catch {
      return iso
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      {/* Header */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="font-mono text-xs text-green-500/70 tracking-widest uppercase">
            Live Threat Intelligence
          </span>
        </div>
        <h1 className="font-mono text-3xl md:text-4xl font-bold tracking-tight mb-3">
          <span className="text-foreground">Threat</span>{" "}
          <span className="text-green-500">Feed</span>
        </h1>
        <p className="font-sans text-sm text-muted-foreground max-w-xl">
          Amenazas reales en tiempo real. Seleccioná incidentes y generá un challenge personalizado basado en las últimas amenazas activas.
        </p>

        {fetchedAt && !isLoading && (
          <p className="font-mono text-xs text-muted-foreground/50 mt-3">
            {cached ? "// cached · " : "// actualizado · "}
            {formatFetchedAt(fetchedAt)}
          </p>
        )}
      </div>

      {/* Category filter */}
      <div className="mb-8">
        <NewsCategoryFilter selected={category} onChange={handleCategoryChange} />
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : error !== null ? (
        <div className="flex items-start gap-3 px-5 py-4 rounded-lg border border-red-500/20 bg-red-500/5">
          <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-mono text-sm text-red-400">Error al cargar el feed</p>
            <p className="font-mono text-xs text-red-400/60 mt-1">{error}</p>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-mono text-sm text-muted-foreground">
            // No se encontraron amenazas para esta categoría
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-20">
          {items.map((item) => (
            <NewsItemCard
              key={item.id}
              item={item}
              isTagged={isTagged(item.id)}
              onToggleTag={() => toggleTag(item.id)}
              relevantToStack={"relevantToStack" in item ? (item as NewsItem & { relevantToStack: boolean }).relevantToStack : false}
            />
          ))}
        </div>
      )}

      {/* Sticky generate bar — outside grid, fixed positioning */}
      <GenerateChallengeBar
        count={currentTaggedItems.length}
        onGenerate={handleGenerate}
        onClear={clearTags}
      />
    </div>
  )
}
