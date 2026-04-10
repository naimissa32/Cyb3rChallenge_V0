"use client"

import type React from "react"

import { useEffect, useState, useRef, useCallback } from "react"
import Link from "next/link"
import { ArrowRight, Play } from "lucide-react"
import { cn } from "@/lib/utils"
import type { CatalogChallenge } from "@/types/catalog"
import type { ApiResponse } from "@/types/api"

// ─── Animated counter ────────────────────────────────────────────────────────

function AnimatedCounter({ target, suffix = "" }: { target: number; suffix?: string }): React.ReactElement {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const hasAnimated = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true
          const duration = 1200
          const startTime = performance.now()

          const animate = (now: number): void => {
            const elapsed = now - startTime
            const progress = Math.min(elapsed / duration, 1)
            // Ease-out cubic
            const eased = 1 - Math.pow(1 - progress, 3)
            setCount(Math.round(eased * target))
            if (progress < 1) requestAnimationFrame(animate)
          }

          requestAnimationFrame(animate)
        }
      },
      { threshold: 0.5 }
    )

    observer.observe(el)
    return () => observer.unobserve(el)
  }, [target])

  return (
    <span ref={ref} className="tabular-nums">
      {count}{suffix}
    </span>
  )
}

// ─── Component ───────────────────────────────────────────────────────────────

export function HeroSection(): React.ReactElement {
  const [displayedText1, setDisplayedText1] = useState("")
  const [displayedText2, setDisplayedText2] = useState("")
  const [isTypingDone, setIsTypingDone] = useState(false)
  const [featured, setFeatured] = useState<CatalogChallenge | null>(null)

  const text1 = "Train before."
  const text2 = "Threats arrive."

  // Typewriter effect
  useEffect(() => {
    let currentIndex = 0
    const fullText = text1 + "|" + text2

    const typeInterval = setInterval(() => {
      if (currentIndex <= fullText.length) {
        const currentChar = fullText.substring(0, currentIndex)
        const parts = currentChar.split("|")
        setDisplayedText1(parts[0] || "")
        setDisplayedText2(parts[1] || "")
        currentIndex++
      } else {
        clearInterval(typeInterval)
        setIsTypingDone(true)
      }
    }, 80)

    return () => clearInterval(typeInterval)
  }, [])

  // Fetch a featured challenge for quick-start
  useEffect(() => {
    async function loadFeatured(): Promise<void> {
      try {
        const res = await fetch("/api/catalog?limit=1")
        if (!res.ok) return
        const json = (await res.json()) as ApiResponse<{ challenges: CatalogChallenge[] }>
        if (json.success && json.data?.challenges?.[0]) {
          setFeatured(json.data.challenges[0])
        }
      } catch {
        // Silent fail — featured is optional
      }
    }
    void loadFeatured()
  }, [])

  return (
    <section className="relative overflow-hidden pt-16 pb-20 sm:pt-32 sm:pb-24 lg:pt-40 lg:pb-32">
      {/* Animated grid background */}
      <div
        className="absolute inset-0 animate-grid-drift opacity-25 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]"
        style={{
          backgroundImage: `
            linear-gradient(to right, #2a2a2a 1px, transparent 1px),
            linear-gradient(to bottom, #2a2a2a 1px, transparent 1px)
          `,
          backgroundSize: "4rem 4rem",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-green-500/25 bg-green-500/8 px-3 py-1 text-xs text-green-500/70 backdrop-blur-sm">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-green-500 opacity-50" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-500/70" />
            </span>
            Public beta
          </div>

          <h1 className="font-mono text-2xl font-bold tracking-tight sm:text-4xl lg:text-5xl relative leading-relaxed">
            <span className="invisible" aria-hidden="true">
              <span className="text-balance">Train before. Threats arrive.</span>
            </span>

            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-balance bg-gradient-to-r from-white via-white to-green-500/80 bg-clip-text text-transparent">
                {displayedText1}
                {displayedText2 === "" && (
                  <span
                    className="inline-block w-[2px] h-[0.85em] bg-green-500/70 ml-0.5"
                    style={{ animation: "none" }}
                  />
                )}
              </span>
              <span className="text-balance text-white">
                {displayedText2}
                {displayedText2 !== "" && (
                  <span
                    className="inline-block w-[2px] h-[0.85em] bg-green-500/60 ml-0.5"
                    style={{ opacity: isTypingDone ? 0.4 : 0.6 }}
                  />
                )}
              </span>
            </span>
          </h1>

          <p className="mx-auto mt-8 mb-6 max-w-2xl text-base text-white/60 sm:text-lg leading-relaxed">
            Practice incident response with AI-generated scenarios based on real CVEs and active threats.
          </p>

          {/* Inline stats — replaces standalone StatsSection */}
          <div className="flex items-center justify-center gap-6 sm:gap-10 mb-10 text-sm font-mono">
            <div className="flex items-center gap-1.5 text-white/40">
              <span className="text-green-500 font-semibold"><AnimatedCounter target={24} suffix="+" /></span>
              <span>scenarios</span>
            </div>
            <div className="h-3 w-px bg-white/10" />
            <div className="flex items-center gap-1.5 text-white/40">
              <span className="text-green-500 font-semibold"><AnimatedCounter target={8} /></span>
              <span>categories</span>
            </div>
            <div className="h-3 w-px bg-white/10" />
            <div className="flex items-center gap-1.5 text-white/40">
              <span className="text-white/60 font-semibold">100%</span>
              <span>free to start</span>
            </div>
          </div>

          {/* Quick Start — Featured Challenge Card */}
          {featured && (
            <div className="mx-auto mb-10 max-w-lg">
              <Link
                href={`/simulation/${featured.slug}/brief`}
                className={cn(
                  "group flex items-center gap-4 rounded-lg border border-white/10 bg-white/[0.03] p-4",
                  "transition-all duration-300 hover:border-green-500/40 hover:bg-green-500/5",
                  "hover:shadow-[0_0_30px_rgba(34,197,94,0.08)]"
                )}
              >
                {/* Play icon */}
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-md border border-green-500/20 bg-green-500/10 transition-colors group-hover:bg-green-500/20">
                  <Play className="h-5 w-5 text-green-500 fill-green-500" />
                </div>

                {/* Challenge info */}
                <div className="flex-1 text-left min-w-0">
                  <p className="font-mono text-[10px] tracking-[2px] uppercase text-green-500/60">
                    Start now
                  </p>
                  <p className="font-mono text-sm font-medium text-white truncate">
                    {featured.title}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className={cn(
                      "font-mono text-[10px] uppercase",
                      featured.difficulty === "easy" ? "text-green-400" :
                      featured.difficulty === "medium" ? "text-amber-400" : "text-red-400"
                    )}>
                      {featured.difficulty}
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="font-mono text-[10px] text-white/30">
                      {featured.category}
                    </span>
                  </div>
                </div>

                {/* Arrow */}
                <ArrowRight className="h-4 w-4 flex-shrink-0 text-white/20 transition-all group-hover:text-green-500 group-hover:translate-x-0.5" />
              </Link>
            </div>
          )}

          {/* CTAs */}
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-500 px-6 py-3 text-sm font-semibold text-black transition-colors duration-200 hover:bg-green-400 w-full sm:w-auto"
            >
              Start Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/simulation/library"
              className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-transparent px-6 py-3 text-sm font-semibold text-white/80 transition-colors duration-200 hover:border-white/40 hover:text-white w-full sm:w-auto"
            >
              Explore Challenges
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
