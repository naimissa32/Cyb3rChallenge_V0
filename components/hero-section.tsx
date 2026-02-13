"use client"

import { useEffect, useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { AIChallengeCreator } from "@/components/ai-challenge-creator"
import {
  ArrowRight,
  GitBranch,
  CheckCircle2,
  Zap,
  TrendingUp,
  Users,
  Eye,
  Globe,
  Clock,
  Activity,
  Database,
  Cpu,
  HardDrive,
} from "lucide-react"

export function HeroSection() {
  const [codeLineIndex, setCodeLineIndex] = useState(0)
  const [displayedText1, setDisplayedText1] = useState("")
  const [displayedText2, setDisplayedText2] = useState("")
  const [isTypingDone, setIsTypingDone] = useState(false)
  const [dashboardVisible, setDashboardVisible] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dashboardRef = useRef<HTMLDivElement>(null)

  const text1 = "Train before."
  const text2 = "Threats arrive."

  const codeLines = [
    "import { createChallenge } from '@cyb3rchallenge/sdk'",
    "import { withAI } from '@cyb3rchallenge/ai'",
    "",
    "const challenge = createChallenge({",
    "  topic: 'phishing-detection',",
    "  difficulty: 'intermediate',",
    "  team: 'security-team'",
    "})",
    "",
    "export const PhishingChallenge = withAI(challenge)",
    "",
    "export async function generateScenario() {",
    "  const scenario = await challenge.generate({",
    "    includeLatestThreats: true,",
    "    gamification: 'enabled'",
    "  })",
    "  return <ChallengeUI scenario={scenario} />",
    "}",
    "",
    "// Real-time threat intelligence",
    "export async function getThreatUpdates() {",
    "  const threats = await challenge.threats({",
    "    currentDate: new Date(),",
    "    region: 'global'",
    "  })",
    "  return Response.json(threats)",
    "}",
    "",
    "// Team leaderboard & analytics",
    "export function analytics(req: Request) {",
    "  const stats = challenge.team.stats()",
    "  return stats",
    "}",
  ]

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDashboardVisible(true)
        }
      },
      { threshold: 0.1 }
    )

    if (dashboardRef.current) {
      observer.observe(dashboardRef.current)
    }

    return () => {
      if (dashboardRef.current) {
        observer.unobserve(dashboardRef.current)
      }
    }
  }, [])

  useEffect(() => {
    let currentIndex = 0
    const fullText = text1 + "|" + text2 // Use | as separator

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

  useEffect(() => {
    const interval = setInterval(() => {
      setCodeLineIndex((prev) => (prev + 1) % codeLines.length)
    }, 800)
    return () => clearInterval(interval)
  }, [codeLines.length])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio
      canvas.height = canvas.offsetHeight * window.devicePixelRatio
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio)
    }
    resizeCanvas()
    window.addEventListener("resize", resizeCanvas)

    interface GridDot {
      x: number
      y: number
      direction: "horizontal" | "vertical"
      speed: number
      size: number
      opacity: number
      color: string
      targetX: number
      targetY: number
      trail: { x: number; y: number }[]
    }

    const colors = ["rgba(255, 255, 255, 0.5)"] // Changed colors array to white with 0.5 opacity
    const gridSize = 64 // 4rem = 64px to match the grid background
    const dotCount = 30 // Increased dot count from 12 to 30

    const snapToGrid = (value: number) => Math.round(value / gridSize) * gridSize

    const gridDots: GridDot[] = []

    for (let i = 0; i < dotCount; i++) {
      const isHorizontal = Math.random() > 0.5
      const x = snapToGrid(Math.random() * canvas.offsetWidth)
      const y = snapToGrid(Math.random() * canvas.offsetHeight)

      gridDots.push({
        x,
        y,
        direction: isHorizontal ? "horizontal" : "vertical",
        speed: Math.random() * 9 + 7.5,
        size: Math.random() * 2 + 2,
        opacity: Math.random() * 0.5 + 0.3,
        color: colors[Math.floor(Math.random() * colors.length)],
        targetX: x,
        targetY: y,
        trail: [],
      })
    }

    let animationId: number
    let lastTime = 0
    const frameInterval = 1000 / 30

    const animate = (currentTime: number) => {
      animationId = requestAnimationFrame(animate)

      const deltaTime = currentTime - lastTime
      if (deltaTime < frameInterval) return
      lastTime = currentTime - (deltaTime % frameInterval)

      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight)

      gridDots.forEach((dot) => {
        dot.trail.unshift({ x: dot.x, y: dot.y })
        if (dot.trail.length > 10) dot.trail.pop()

        if (dot.direction === "horizontal") {
          if (Math.abs(dot.x - dot.targetX) < dot.speed) {
            dot.x = dot.targetX
            if (Math.random() > 0.7) {
              dot.direction = "vertical"
              const steps = Math.floor(Math.random() * 5) + 1
              dot.targetY = dot.y + (Math.random() > 0.5 ? 1 : -1) * steps * gridSize
            } else {
              const steps = Math.floor(Math.random() * 8) + 2
              dot.targetX = dot.x + (Math.random() > 0.5 ? 1 : -1) * steps * gridSize
            }
          } else {
            dot.x += dot.x < dot.targetX ? dot.speed : -dot.speed
          }
        } else {
          if (Math.abs(dot.y - dot.targetY) < dot.speed) {
            dot.y = dot.targetY
            if (Math.random() > 0.7) {
              dot.direction = "horizontal"
              const steps = Math.floor(Math.random() * 8) + 2
              dot.targetX = dot.x + (Math.random() > 0.5 ? 1 : -1) * steps * gridSize
            } else {
              const steps = Math.floor(Math.random() * 5) + 1
              dot.targetY = dot.y + (Math.random() > 0.5 ? 1 : -1) * steps * gridSize
            }
          } else {
            dot.y += dot.y < dot.targetY ? dot.speed : -dot.speed
          }
        }

        if (dot.x < -gridSize) {
          dot.x = canvas.offsetWidth + gridSize
          dot.targetX = dot.x
          dot.trail = []
        }
        if (dot.x > canvas.offsetWidth + gridSize) {
          dot.x = -gridSize
          dot.targetX = dot.x
          dot.trail = []
        }
        if (dot.y < -gridSize) {
          dot.y = canvas.offsetHeight + gridSize
          dot.targetY = dot.y
          dot.trail = []
        }
        if (dot.y > canvas.offsetHeight + gridSize) {
          dot.y = -gridSize
          dot.targetY = dot.y
          dot.trail = []
        }

        if (dot.trail.length > 1) {
          ctx.beginPath()
          ctx.moveTo(dot.x, dot.y)
          for (let i = 0; i < dot.trail.length; i++) {
            ctx.lineTo(dot.trail[i].x, dot.trail[i].y)
          }
          ctx.strokeStyle = dot.color
          ctx.globalAlpha = dot.opacity * 0.4
          ctx.lineWidth = dot.size
          ctx.lineCap = "round"
          ctx.stroke()
        }

        ctx.beginPath()
        ctx.arc(dot.x, dot.y, dot.size * 4, 0, Math.PI * 2)
        ctx.fillStyle = dot.color
        ctx.globalAlpha = dot.opacity * 0.15
        ctx.fill()

        ctx.beginPath()
        ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2)
        ctx.fillStyle = dot.color
        ctx.globalAlpha = dot.opacity
        ctx.fill()
      })

      ctx.globalAlpha = 1
    }

    animationId = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener("resize", resizeCanvas)
      cancelAnimationFrame(animationId)
    }
  }, [])

  const chartData = [
    { label: "API Routes", value: 45, color: "#10b981" },
    { label: "Static", value: 30, color: "#3b82f6" },
    { label: "SSR", value: 25, color: "#a855f7" },
  ]

  const total = chartData.reduce((sum, item) => sum + item.value, 0)
  let cumulativePercent = 0

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a1a_1px,transparent_1px),linear-gradient(to_bottom,#1a1a1a_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-10 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none opacity-30 [mask-image:radial-gradient(ellipse_80%_60%_at_50%_20%,#000_40%,transparent_100%)]"
      />

      {/* Hero - 100vh centered */}
      <div className="relative min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center w-full py-20">
          {/* Brand Title - Intensity 100% */}
          <h2 className="font-mono text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-balance mb-4 leading-tight">
            <span className="bg-gradient-to-r from-[#4CAF50] via-[#45a049] to-[#3d8b40] bg-clip-text text-transparent">
              Cyb3rChallenge
            </span>
          </h2>

          {/* Badge - Intensity 70% */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/5 px-3 py-1 text-xs text-green-500/70 backdrop-blur-sm">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-green-500 opacity-40" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-500/60" />
            </span>
            Public beta
          </div>

          {/* Headline - Line 1: 85%, Line 2: 70% */}
          <h1 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl relative leading-relaxed mb-3">
            <span className="invisible" aria-hidden="true">
              <span className="text-balance">Train before threats arrive.</span>
            </span>

            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-balance text-foreground/85">
                {displayedText1}
                {displayedText2 === "" && (
                  <span className="inline-block w-[2px] h-[0.85em] bg-green-500/70 ml-0.5" style={{animation: 'none'}} />
                )}
              </span>
              <span className="text-balance text-green-500/70">
                {displayedText2}
                {displayedText2 !== "" && (
                  <span
                    className={`inline-block w-[2px] h-[0.85em] bg-green-500/70 ml-0.5`}
                    style={{opacity: isTypingDone ? 0.4 : 0.7}}
                  />
                )}
              </span>
            </span>
          </h1>

          {/* Subheadline - Intensity 40% */}
          <p className="mx-auto max-w-2xl text-sm text-muted-foreground/40 sm:text-base leading-relaxed mb-10">
            AI-powered personalized cybersecurity challenges. Real threats. Real training.
          </p>

          {/* Primary Input - Protagonist */}
          <div className="mt-8">
            <AIChallengeCreator />
          </div>
        </div>
      </div>

      {/* Dashboard - Only visible after scroll */}
      <div className="relative">
        <div className={`transition-all duration-500 ease-out ${
          dashboardVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
        }`} ref={dashboardRef}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
            <div className="absolute -inset-4 bg-gradient-to-r from-green-500/5 via-transparent to-green-500/5 blur-3xl opacity-20" />

          <div className="relative overflow-x-auto pb-4 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
            <div className="relative rounded-xl border border-border/60 bg-[#141414] backdrop-blur-sm overflow-hidden shadow-2xl min-w-[900px] lg:min-w-0">
              <div className="flex items-center justify-between border-b border-border/60 px-4 py-3 bg-[#1a1a1a]">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="h-3 w-3 rounded-full bg-red-500/80" />
                    <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
                    <div className="h-3 w-3 rounded-full bg-green-500/80" />
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">cyb3rchallenge dashboard</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Globe className="h-3 w-3" />
                    <span>us-east-1</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>99.99% uptime</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                    <span className="text-xs text-accent">Live</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4 p-4 border-b border-border/60 bg-[#181818]">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-[#1c1c1c] border border-border/40">
                  <div className="p-2 rounded-lg bg-green-500/10">
                    <Activity className="h-4 w-4 text-green-400" />
                  </div>
                  <div>
                    <span className="text-lg font-mono font-bold">99.9%</span>
                    <p className="text-[10px] text-muted-foreground">Availability</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-[#1c1c1c] border border-border/40">
                  <div className="p-2 rounded-lg bg-blue-500/10">
                    <Cpu className="h-4 w-4 text-blue-400" />
                  </div>
                  <div>
                    <span className="text-lg font-mono font-bold">24ms</span>
                    <p className="text-[10px] text-muted-foreground">Avg Latency</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-[#1c1c1c] border border-border/40">
                  <div className="p-2 rounded-lg bg-purple-500/10">
                    <Database className="h-4 w-4 text-purple-400" />
                  </div>
                  <div>
                    <span className="text-lg font-mono font-bold">2.4TB</span>
                    <p className="text-[10px] text-muted-foreground">Data Transfer</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-[#1c1c1c] border border-border/40">
                  <div className="p-2 rounded-lg bg-accent/10">
                    <HardDrive className="h-4 w-4 text-accent" />
                  </div>
                  <div>
                    <span className="text-lg font-mono font-bold">847</span>
                    <p className="text-[10px] text-muted-foreground">Edge Nodes</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 divide-x divide-border/60 min-h-[420px]">
                <div className="p-5">
                  <h3 className="text-sm font-medium text-muted-foreground mb-4">Recent Deployments</h3>
                  <div className="space-y-2">
                    {[
                      { branch: "main", status: "success", time: "2m ago", env: "Production", hash: "a3f8c21" },
                      { branch: "feature/auth", status: "success", time: "15m ago", env: "Preview", hash: "b7d2e09" },
                      {
                        branch: "fix/api-routes",
                        status: "building",
                        time: "Just now",
                        env: "Preview",
                        hash: "c9a1f34",
                      },
                      {
                        branch: "feature/dashboard",
                        status: "success",
                        time: "1h ago",
                        env: "Preview",
                        hash: "d4e6b78",
                      },
                      { branch: "hotfix/cache", status: "success", time: "2h ago", env: "Production", hash: "e2c9d56" },
                      {
                        branch: "feature/analytics",
                        status: "success",
                        time: "3h ago",
                        env: "Preview",
                        hash: "f1a8c23",
                      },
                    ].map((deploy, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-[#1c1c1c] border border-border/40"
                      >
                        <div className="flex items-center gap-2">
                          {deploy.status === "success" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                          ) : (
                            <div className="h-3.5 w-3.5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
                          )}
                          <div>
                            <div className="flex items-center gap-1.5">
                              <GitBranch className="h-3 w-3 text-muted-foreground" />
                              <span className="text-xs font-mono">{deploy.branch}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-muted-foreground">{deploy.env}</span>
                              <span className="text-[10px] text-muted-foreground/60 font-mono">{deploy.hash}</span>
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] text-muted-foreground">{deploy.time}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="text-sm font-medium text-muted-foreground mb-4">Route Distribution</h3>
                  <div className="flex flex-col items-center">
                    <div className="relative w-36 h-36">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                        {chartData.map((item, index) => {
                          const percent = (item.value / total) * 100
                          const dashArray = `${percent * 2.51327} ${251.327 - percent * 2.51327}`
                          const dashOffset = -cumulativePercent * 2.51327
                          cumulativePercent += percent
                          return (
                            <circle
                              key={index}
                              cx="50"
                              cy="50"
                              r="40"
                              fill="none"
                              stroke={item.color}
                              strokeWidth="12"
                              strokeDasharray={dashArray}
                              strokeDashoffset={dashOffset}
                              className="transition-all duration-1000"
                            />
                          )
                        })}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-mono font-bold">156</span>
                        <span className="text-[10px] text-muted-foreground">routes</span>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap justify-center gap-3">
                      {chartData.map((item, index) => (
                        <div key={index} className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="text-[10px] text-muted-foreground">{item.label}</span>
                          <span className="text-[10px] font-mono text-foreground">{item.value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-6 space-y-3">
                    <h4 className="text-xs font-medium text-muted-foreground">Bandwidth Usage</h4>
                    {[
                      { label: "Images", value: 45, color: "bg-blue-500" },
                      { label: "Scripts", value: 30, color: "bg-accent" },
                      { label: "API", value: 25, color: "bg-purple-500" },
                    ].map((item, i) => (
                      <div key={i} className="space-y-1">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-muted-foreground">{item.label}</span>
                          <span className="font-mono">{item.value}%</span>
                        </div>
                        <div className="h-1.5 bg-[#1c1c1c] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${item.color} rounded-full transition-all duration-1000`}
                            style={{ width: `${item.value}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="text-sm font-medium text-muted-foreground mb-4">Live Analytics</h3>
                  <div className="space-y-3">
                    <div className="p-3 rounded-lg bg-[#1c1c1c] border border-border/40">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-blue-400" />
                          <span className="text-xs text-muted-foreground">Active Users</span>
                        </div>
                        <span className="text-xs text-green-400 flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          +12%
                        </span>
                      </div>
                      <span className="text-xl font-mono font-bold">2,847</span>
                    </div>
                    <div className="p-3 rounded-lg bg-[#1c1c1c] border border-border/40">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Eye className="h-4 w-4 text-purple-400" />
                          <span className="text-xs text-muted-foreground">Page Views</span>
                        </div>
                        <span className="text-xs text-green-400 flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          +8%
                        </span>
                      </div>
                      <span className="text-xl font-mono font-bold">48.2K</span>
                    </div>
                    <div className="p-3 rounded-lg bg-[#1c1c1c] border border-border/40">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Zap className="h-4 w-4 text-accent" />
                          <span className="text-xs text-muted-foreground">Requests/min</span>
                        </div>
                        <span className="text-xs text-green-400 flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          +5%
                        </span>
                      </div>
                      <span className="text-xl font-mono font-bold">1,204</span>
                    </div>
                    <div className="p-3 rounded-lg bg-[#1c1c1c] border border-border/40">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4 text-cyan-400" />
                          <span className="text-xs text-muted-foreground">Edge Regions</span>
                        </div>
                      </div>
                      <span className="text-xl font-mono font-bold">42</span>
                    </div>
                    <div className="p-3 rounded-lg bg-[#1c1c1c] border border-border/40">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Database className="h-4 w-4 text-orange-400" />
                          <span className="text-xs text-muted-foreground">Cache Hit Rate</span>
                        </div>
                      </div>
                      <span className="text-xl font-mono font-bold">94.7%</span>
                    </div>
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="text-sm font-medium text-muted-foreground mb-4">Source Code</h3>
                  <div className="rounded-lg bg-[#0d0d0d] border border-border/40 p-3 font-mono text-[11px] h-[340px] overflow-hidden">
                    <div
                      className="transition-transform duration-300 ease-out"
                      style={{ transform: `translateY(-${codeLineIndex * 22}px)` }}
                    >
                      {[...codeLines, ...codeLines].map((line, i) => (
                        <div
                          key={i}
                          className={`h-[22px] leading-[22px] ${
                            line.startsWith("import")
                              ? "text-purple-400"
                              : line.startsWith("export")
                                ? "text-blue-400"
                                : line.startsWith("const")
                                  ? "text-accent"
                                  : line.includes("return")
                                    ? "text-pink-400"
                                    : line.includes("await")
                                      ? "text-yellow-400"
                                      : line.startsWith("//")
                                        ? "text-muted-foreground/60 italic"
                                        : "text-muted-foreground"
                          }`}
                        >
                          {line || " "}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:hidden flex justify-center mt-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Scroll to explore</span>
              <ArrowRight className="h-3 w-3 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
      </div>

      </div>
    </section>
  )
}
