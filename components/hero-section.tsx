"use client"

import type React from "react"

import { useEffect, useState, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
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

// ─── Rotating placeholder (for challenge input) ─────────────────────────────

const PLACEHOLDER_EXAMPLES = [
  "Create an AWS IAM privilege escalation challenge",
  "Simulate a phishing attack for HR",
  "Train my team on OAuth token abuse",
  "Build a Kubernetes misconfiguration scenario",
]

// ─── Component ───────────────────────────────────────────────────────────────

export function HeroSection(): React.ReactElement {
  const router = useRouter()

  const [displayedText1, setDisplayedText1] = useState("")
  const [displayedText2, setDisplayedText2] = useState("")
  const [isTypingDone, setIsTypingDone] = useState(false)
  const [featured, setFeatured] = useState<CatalogChallenge | null>(null)

  // Challenge input state
  const [inputValue, setInputValue] = useState("")
  const [isInputFocused, setIsInputFocused] = useState(false)
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [displayedPlaceholder, setDisplayedPlaceholder] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)

  const text1 = "Your attackers prepare."
  const text2 = "Do you?"

  // Typewriter effect for headline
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

  // Rotating placeholder with typewriter effect for input
  useEffect(() => {
    let timeout: NodeJS.Timeout
    const currentExample = PLACEHOLDER_EXAMPLES[placeholderIndex]

    if (isDeleting) {
      if (displayedPlaceholder.length > 0) {
        timeout = setTimeout(() => {
          setDisplayedPlaceholder(displayedPlaceholder.slice(0, -1))
        }, 30)
      } else {
        setIsDeleting(false)
        setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDER_EXAMPLES.length)
      }
    } else {
      if (displayedPlaceholder.length < currentExample.length) {
        timeout = setTimeout(() => {
          setDisplayedPlaceholder(currentExample.slice(0, displayedPlaceholder.length + 1))
        }, 40)
      } else {
        timeout = setTimeout(() => setIsDeleting(true), 3500)
      }
    }

    return () => clearTimeout(timeout)
  }, [displayedPlaceholder, isDeleting, placeholderIndex])

  const handleLaunchChallenge = (): void => {
    if (inputValue.trim()) {
      router.push(`/simulation/create?prompt=${encodeURIComponent(inputValue.trim())}`)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter") handleLaunchChallenge()
  }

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
          {/* Animated headline */}
          <h1 className="font-mono text-2xl font-bold tracking-tight sm:text-4xl lg:text-5xl relative leading-relaxed">
            <span className="invisible" aria-hidden="true">
              <span className="flex flex-col items-center">
                <span>Your attackers prepare.</span>
                <span>Do you?</span>
              </span>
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
              <span className="text-balance text-green-400">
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

          {/* ─── Challenge generation input ─────────────────────────────── */}
          <div className="mx-auto mt-10 mb-10 w-full max-w-3xl">
            <div className="relative">
              {/* Focus glow */}
              <div
                className={cn(
                  "absolute -inset-1 rounded-2xl blur-2xl transition-all duration-500",
                  "bg-gradient-to-r from-green-500/8 via-transparent to-green-500/8",
                  isInputFocused ? "opacity-100" : "opacity-0"
                )}
              />

              {/* Main input card */}
              <div
                className={cn(
                  "relative rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-2 shadow-lg transition-all duration-400",
                  isInputFocused && "border-green-500/30 shadow-xl shadow-green-500/5"
                )}
              >
                <div className="rounded-xl bg-background/40 p-6 sm:p-7">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-0">
                    {/* Input */}
                    <div className="flex-1 sm:pr-4">
                      <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyPress}
                        onFocus={() => setIsInputFocused(true)}
                        onBlur={() => setIsInputFocused(false)}
                        placeholder={displayedPlaceholder}
                        aria-label="Describe the challenge you want to generate"
                        className="w-full bg-transparent border-0 px-0 py-3 text-base text-white placeholder-white/40 focus:outline-none transition-all duration-300"
                      />
                    </div>

                    {/* CTA Button */}
                    <button
                      type="button"
                      onClick={handleLaunchChallenge}
                      disabled={!inputValue.trim()}
                      className={cn(
                        "group inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3.5 text-sm font-semibold whitespace-nowrap transition-all duration-300",
                        "bg-green-500 text-black hover:bg-green-400 hover:shadow-lg hover:shadow-green-500/30 active:scale-[0.98]",
                        "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:shadow-none"
                      )}
                    >
                      Generate Challenge
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </button>
                  </div>

                  {/* Trust signals */}
                  <div className="mt-5 flex items-center gap-0 font-mono text-[11px] text-white/30 tracking-wide overflow-hidden">
                    <span className="text-green-500/50 mr-2 flex-shrink-0">▸</span>
                    <span className="whitespace-nowrap">real-world threats</span>
                    <span className="mx-3 text-white/15">·</span>
                    <span className="whitespace-nowrap">no infrastructure</span>
                    <span className="mx-3 text-white/15">·</span>
                    <span className="whitespace-nowrap">AI threat intelligence</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Inline stats */}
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

          {/* Product descriptor — bridge to threat ticker */}
          <p className="mx-auto mb-10 max-w-xl text-sm text-white/35 leading-relaxed">
            AI-powered incident response simulations built on real-world threats. No setup. No infrastructure.
          </p>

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
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-md border border-green-500/20 bg-green-500/10 transition-colors group-hover:bg-green-500/20">
                  <Play className="h-5 w-5 text-green-500 fill-green-500" />
                </div>

                <div className="flex-1 text-left min-w-0">
                  <p className="font-mono text-[10px] tracking-[2px] uppercase text-green-500/60">
                    Or start with a ready-made scenario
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

                <ArrowRight className="h-4 w-4 flex-shrink-0 text-white/20 transition-all group-hover:text-green-500 group-hover:translate-x-0.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
