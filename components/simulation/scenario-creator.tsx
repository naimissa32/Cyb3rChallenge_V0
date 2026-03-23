"use client"

import { useState, useEffect, useRef } from "react"
import { ChevronRight, Clock, Terminal, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { SimulationController } from "@/components/simulation/simulation-controller"
import type { Scenario, ScenarioGenerationInput } from "@/types/simulation"

// ─── Types ────────────────────────────────────────────────────────────────────

type CreatorState = "idle" | "generating" | "ready"

interface FormValues {
  topic: string
  platform: ScenarioGenerationInput["platform"] | ""
  difficulty: ScenarioGenerationInput["difficulty"] | ""
  category: string
}

interface TerminalLine {
  timestamp: string
  text: string
}

// ─── Terminal animation steps ─────────────────────────────────────────────────

const TERMINAL_STEPS: TerminalLine[] = [
  { timestamp: "00:01", text: "Initializing threat intelligence pipeline..." },
  { timestamp: "00:03", text: "Querying NVD · CISA KEV · MITRE ATT&CK..." },
  { timestamp: "00:08", text: "Analyzing attack structure and kill chain..." },
  { timestamp: "00:14", text: "Extracting CVEs and exploitation vectors..." },
  { timestamp: "00:22", text: "Building scenario graph and action catalog..." },
  { timestamp: "00:31", text: "Generating narrative and artifacts..." },
  { timestamp: "00:45", text: "Validating scenario integrity..." },
]

// Cumulative delays in ms for each line to appear
const STEP_DELAYS = [400, 1200, 2400, 3800, 5600, 7800, 10200]

// ─── Component ────────────────────────────────────────────────────────────────

export function ScenarioCreator() {
  const [creatorState, setCreatorState] = useState<CreatorState>("idle")
  const [form, setForm] = useState<FormValues>({
    topic: "",
    platform: "",
    difficulty: "",
    category: "",
  })
  const [error, setError] = useState<string | null>(null)
  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [visibleLines, setVisibleLines] = useState<TerminalLine[]>([])
  const [cursorVisible, setCursorVisible] = useState(true)
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([])

  // Cursor blink while generating
  useEffect(() => {
    if (creatorState !== "generating") return

    const interval = setInterval(() => {
      setCursorVisible((v) => !v)
    }, 530)

    return () => clearInterval(interval)
  }, [creatorState])

  // Clean up animation timeouts on unmount
  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach(clearTimeout)
    }
  }, [])

  function startLoadingAnimation(): void {
    setVisibleLines([])
    timeoutsRef.current.forEach(clearTimeout)
    timeoutsRef.current = []

    TERMINAL_STEPS.forEach((step, i) => {
      const t = setTimeout(() => {
        setVisibleLines((prev) => [...prev, step])
      }, STEP_DELAYS[i])
      timeoutsRef.current.push(t)
    })
  }

  async function handleGenerate(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault()
    setError(null)
    setCreatorState("generating")
    startLoadingAnimation()

    const payload: ScenarioGenerationInput = {
      topic: form.topic,
      ...(form.platform !== "" && { platform: form.platform }),
      ...(form.difficulty !== "" && { difficulty: form.difficulty }),
      ...(form.category.trim() !== "" && { category: form.category.trim() }),
    }

    try {
      const res = await fetch("/api/simulation/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const json: { success: boolean; data?: Scenario; error?: { message: string } } =
        await res.json()

      if (!json.success) {
        throw new Error(json.error?.message ?? "Generation failed")
      }

      setScenario(json.data!)
      setCreatorState("ready")
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(message)
      setCreatorState("idle")
    }
  }

  function handleFieldChange(
    field: keyof FormValues,
    value: string
  ): void {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  // ─── State: ready ──────────────────────────────────────────────────────────

  if (creatorState === "ready" && scenario !== null) {
    return <SimulationController scenario={scenario} />
  }

  // ─── State: generating ─────────────────────────────────────────────────────

  if (creatorState === "generating") {
    return (
      <div className="min-h-screen bg-[#060608] flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-xl">
          {/* Topic header */}
          <p className="font-mono text-xs text-white/30 tracking-widest uppercase mb-1">
            Generating scenario
          </p>
          <p className="font-mono text-sm text-white/70 mb-8 truncate">{form.topic}</p>

          {/* Terminal window */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-5">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/5">
              <Terminal className="h-3.5 w-3.5 text-green-500/60" />
              <span className="font-mono text-xs text-white/30 tracking-widest">
                cyb3r-intel-pipeline
              </span>
            </div>

            <div className="space-y-1.5 min-h-[180px]">
              {visibleLines.map((line, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="font-mono text-xs text-white/20 flex-shrink-0 tabular-nums">
                    [{line.timestamp}]
                  </span>
                  <span className="font-mono text-xs text-green-400/70 leading-relaxed">
                    {line.text}
                  </span>
                </div>
              ))}

              {/* Blinking cursor */}
              <div className="flex items-start gap-3 mt-1">
                <span className="font-mono text-xs text-white/20 flex-shrink-0 tabular-nums">
                  {" "}
                </span>
                <span
                  className={cn(
                    "font-mono text-xs text-green-400/70 transition-opacity duration-100",
                    cursorVisible ? "opacity-100" : "opacity-0"
                  )}
                >
                  _
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ─── State: idle ───────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#060608] flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg">
        {/* Title */}
        <div className="mb-10">
          <h1 className="font-mono text-3xl md:text-4xl font-bold tracking-tight leading-tight mb-3">
            <span className="text-green-500">NEW INCIDENT</span>
            <br />
            <span className="text-white/90">SIMULATION</span>
          </h1>
          <p className="font-sans text-xs text-white/30 tracking-wide">
            Powered by live threat intelligence · CVEs · MITRE ATT&CK
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleGenerate} className="space-y-5">
          {/* Topic */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-5">
            <label className="block font-mono text-xs text-white/30 tracking-widest uppercase mb-3">
              Incident Topic
              <span className="text-green-500/60 ml-1">*</span>
            </label>
            <input
              type="text"
              value={form.topic}
              onChange={(e) => handleFieldChange("topic", e.target.value)}
              placeholder="AWS IAM compromise via stolen credentials"
              minLength={3}
              required
              className={cn(
                "w-full bg-transparent border-b border-white/10",
                "focus:border-green-500/50 outline-none",
                "font-mono text-sm text-white/80 placeholder:text-white/20",
                "py-2 transition-colors duration-200"
              )}
            />
          </div>

          {/* Platform + Difficulty */}
          <div className="grid grid-cols-2 gap-4">
            {/* Platform */}
            <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-5">
              <label className="block font-mono text-xs text-white/30 tracking-widest uppercase mb-3">
                Platform
              </label>
              <select
                value={form.platform}
                onChange={(e) => handleFieldChange("platform", e.target.value)}
                className={cn(
                  "w-full bg-transparent border-b border-white/10",
                  "focus:border-green-500/50 outline-none",
                  "font-mono text-sm text-white/60",
                  "py-2 transition-colors duration-200",
                  "appearance-none cursor-pointer"
                )}
              >
                <option value="" className="bg-[#0d0d0f] text-white/40">
                  Generic
                </option>
                <option value="AWS" className="bg-[#0d0d0f] text-white/80">
                  AWS
                </option>
                <option value="Azure" className="bg-[#0d0d0f] text-white/80">
                  Azure
                </option>
                <option value="GCP" className="bg-[#0d0d0f] text-white/80">
                  GCP
                </option>
              </select>
            </div>

            {/* Difficulty */}
            <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-5">
              <label className="block font-mono text-xs text-white/30 tracking-widest uppercase mb-3">
                Difficulty
              </label>
              <select
                value={form.difficulty}
                onChange={(e) => handleFieldChange("difficulty", e.target.value)}
                className={cn(
                  "w-full bg-transparent border-b border-white/10",
                  "focus:border-green-500/50 outline-none",
                  "font-mono text-sm text-white/60",
                  "py-2 transition-colors duration-200",
                  "appearance-none cursor-pointer"
                )}
              >
                <option value="" className="bg-[#0d0d0f] text-white/40">
                  Auto
                </option>
                <option value="easy" className="bg-[#0d0d0f] text-white/80">
                  Easy
                </option>
                <option value="medium" className="bg-[#0d0d0f] text-white/80">
                  Medium
                </option>
                <option value="hard" className="bg-[#0d0d0f] text-white/80">
                  Hard
                </option>
              </select>
            </div>
          </div>

          {/* Category */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-5">
            <label className="block font-mono text-xs text-white/30 tracking-widest uppercase mb-3">
              Category
              <span className="font-sans text-white/20 normal-case tracking-normal ml-2 text-xs">
                optional
              </span>
            </label>
            <input
              type="text"
              value={form.category}
              onChange={(e) => handleFieldChange("category", e.target.value)}
              placeholder="IAM · Cloud"
              maxLength={100}
              className={cn(
                "w-full bg-transparent border-b border-white/10",
                "focus:border-green-500/50 outline-none",
                "font-mono text-sm text-white/80 placeholder:text-white/20",
                "py-2 transition-colors duration-200"
              )}
            />
          </div>

          {/* Error message */}
          {error !== null && (
            <div className="flex items-start gap-2.5 px-4 py-3 bg-red-500/5 border border-red-500/20 rounded-sm">
              <AlertCircle className="h-3.5 w-3.5 text-red-400/80 flex-shrink-0 mt-0.5" />
              <p className="font-mono text-xs text-red-400/80 leading-relaxed">{error}</p>
            </div>
          )}

          {/* Submit */}
          <div className="pt-1 space-y-3">
            <button
              type="submit"
              disabled={form.topic.trim().length < 3}
              className={cn(
                "w-full font-mono text-xs font-bold tracking-widest uppercase",
                "bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 hover:border-green-500/60",
                "text-green-400 hover:text-green-300",
                "px-6 py-3.5 rounded-sm",
                "transition-all duration-200",
                "flex items-center justify-center gap-2",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-green-500/50",
                "hover:shadow-[0_0_20px_rgba(34,197,94,0.15)]",
                "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-green-500/10",
                "disabled:hover:border-green-500/30 disabled:hover:text-green-400",
                "disabled:hover:shadow-none"
              )}
            >
              Generate Scenario
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <p className="flex items-center justify-center gap-1.5 font-mono text-xs text-white/20">
              <Clock className="h-3 w-3" />
              Generation takes ~30–60 seconds
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
