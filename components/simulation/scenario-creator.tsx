"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight, Clock, Terminal, AlertCircle, Send } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import type { Scenario, ScenarioGenerationInput } from "@/types/simulation"
import type { RefineResult } from "@/app/api/simulation/refine/route"

// ─── Types ────────────────────────────────────────────────────────────────────

type CreatorState = "idle" | "generating"

interface FormValues {
  topic: string
  platform: ScenarioGenerationInput["platform"] | ""
  difficulty: ScenarioGenerationInput["difficulty"] | ""
}

interface TerminalLine {
  timestamp: string
  text: string
}

interface PromptMessage {
  role: "user" | "assistant"
  content: string
}

interface ScenarioCreatorProps {
  initialPrompt?: string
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

const STEP_DELAYS = [400, 1200, 2400, 3800, 5600, 7800, 10200]

// ─── Prompt Assistant ─────────────────────────────────────────────────────────

interface PromptAssistantProps {
  initialPrompt: string
  onApplyTopic: (
    topic: string,
    platform?: ScenarioGenerationInput["platform"],
    difficulty?: ScenarioGenerationInput["difficulty"]
  ) => void
}

function PromptAssistant({ initialPrompt, onApplyTopic }: PromptAssistantProps) {
  const [messages, setMessages] = useState<PromptMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [chatInput, setChatInput] = useState("")
  const [lastResult, setLastResult] = useState<RefineResult | null>(null)
  const [applied, setApplied] = useState(false)
  const hasAutoCalledRef = useRef(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-call on mount
  useEffect(() => {
    if (hasAutoCalledRef.current) return
    hasAutoCalledRef.current = true
    void callRefine([], null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  async function callRefine(history: PromptMessage[], userInput: string | null): Promise<void> {
    setLoading(true)

    const apiMessages: PromptMessage[] = userInput
      ? [...history, { role: "user", content: userInput }]
      : history

    try {
      const res = await fetch("/api/simulation/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: initialPrompt, messages: apiMessages }),
      })
      const json: { success: boolean; data?: RefineResult; error?: { message: string } } =
        await res.json()

      if (!json.success || !json.data) throw new Error(json.error?.message ?? "Refine failed")

      const result = json.data
      setLastResult(result)
      setApplied(false)

      if (userInput) {
        setMessages((prev) => [
          ...prev,
          { role: "user", content: userInput },
          { role: "assistant", content: result.message },
        ])
      } else {
        setMessages([{ role: "assistant", content: result.message }])
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "No pude analizar el prompt. Podés editarlo directamente en el campo de abajo.",
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function handleSend(): void {
    if (!chatInput.trim() || loading) return
    const input = chatInput.trim()
    setChatInput("")
    void callRefine(messages, input)
  }

  function handleApply(): void {
    if (!lastResult) return
    onApplyTopic(lastResult.refinedTopic, lastResult.suggestedPlatform, lastResult.suggestedDifficulty)
    setApplied(true)
  }

  return (
    <div className="bg-[#0d0d0f] border border-green-500/15 rounded-sm mb-6">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/5">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse flex-shrink-0" />
        <span className="font-mono text-[10px] text-zinc-400 tracking-[2px] uppercase">
          Prompt Assistant
        </span>
        <span className="ml-auto font-mono text-[9px] text-green-400/40 tracking-widest">
          AI · Haiku
        </span>
      </div>

      {/* Initial prompt */}
      <div className="px-4 py-2.5 border-b border-white/[0.04]">
        <p className="font-mono text-[9px] text-zinc-600 tracking-widest uppercase mb-1">
          Tu prompt
        </p>
        <p className="font-mono text-xs text-zinc-400 italic leading-relaxed">
          "{initialPrompt}"
        </p>
      </div>

      {/* Messages */}
      <div className="px-4 py-3 max-h-[200px] overflow-y-auto flex flex-col gap-3 min-h-[60px]">
        {messages.map((msg, i) =>
          msg.role === "assistant" ? (
            <div key={i} className="flex items-start gap-2.5">
              <div className="w-5 h-5 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="font-mono text-[8px] font-bold text-green-400">AI</span>
              </div>
              <p className="font-sans text-xs text-zinc-300 leading-relaxed">{msg.content}</p>
            </div>
          ) : (
            <div key={i} className="flex justify-end">
              <p className="font-sans text-xs text-zinc-400 bg-white/[0.04] border border-white/5 rounded-sm px-2.5 py-1.5 max-w-[85%] leading-relaxed">
                {msg.content}
              </p>
            </div>
          )
        )}

        {loading && (
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-5 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center flex-shrink-0">
              <span className="font-mono text-[8px] font-bold text-green-400">AI</span>
            </div>
            <span className="font-mono text-xs text-zinc-500 animate-pulse">Analizando...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested topic */}
      {lastResult && !loading && (
        <div className="px-4 py-3 border-t border-white/[0.04]">
          <div className="flex items-start gap-3 bg-green-500/[0.04] border border-green-500/15 rounded-sm px-3 py-2.5">
            <div className="flex-1 min-w-0">
              <p className="font-mono text-[9px] text-zinc-600 tracking-widest uppercase mb-1.5">
                Tema sugerido
              </p>
              <p className="font-mono text-xs text-zinc-200 leading-relaxed">
                {lastResult.refinedTopic}
              </p>
              {(lastResult.suggestedPlatform ?? lastResult.suggestedDifficulty) && (
                <div className="flex gap-3 mt-1.5">
                  {lastResult.suggestedPlatform && (
                    <span className="font-mono text-[9px] text-green-400/60">
                      {lastResult.suggestedPlatform}
                    </span>
                  )}
                  {lastResult.suggestedDifficulty && (
                    <span className="font-mono text-[9px] text-green-400/60">
                      {lastResult.suggestedDifficulty}
                    </span>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleApply}
              disabled={applied}
              className={cn(
                "flex-shrink-0 font-mono text-[10px] px-2.5 py-1.5 rounded-sm border transition-all duration-200",
                applied
                  ? "border-green-500/30 text-green-400 bg-green-500/10 cursor-default"
                  : "border-white/10 text-zinc-400 hover:border-green-500/30 hover:text-green-400 hover:bg-green-500/5"
              )}
            >
              {applied ? "✓ Aplicado" : "Aplicar ↗"}
            </button>
          </div>
        </div>
      )}

      {/* Chat input */}
      <div className="px-4 py-2.5 border-t border-white/5 flex items-center gap-2">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend()
          }}
          placeholder="¿Querés agregar más contexto?"
          disabled={loading}
          className={cn(
            "flex-1 bg-transparent font-mono text-xs text-white/70 placeholder:text-white/20",
            "border-b border-white/10 focus:border-green-500/40 outline-none",
            "py-1.5 transition-colors duration-200",
            loading && "opacity-30 cursor-not-allowed"
          )}
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={!chatInput.trim() || loading}
          className={cn(
            "flex-shrink-0 p-1.5 rounded-sm border transition-all duration-200",
            chatInput.trim() && !loading
              ? "border-green-500/30 text-green-400 hover:bg-green-500/10"
              : "border-white/5 text-zinc-700 cursor-not-allowed"
          )}
          aria-label="Enviar mensaje"
        >
          <Send className="h-3 w-3" />
        </button>
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ScenarioCreator({ initialPrompt }: ScenarioCreatorProps) {
  const router = useRouter()
  const setScenarioInStore = useSimulationStore((s) => s.setScenario)
  const [creatorState, setCreatorState] = useState<CreatorState>("idle")
  const [form, setForm] = useState<FormValues>({
    topic: initialPrompt ?? "",
    platform: "",
    difficulty: "",
  })
  const [error, setError] = useState<string | null>(null)
  const [improvingTopic, setImprovingTopic] = useState(false)
  const [visibleLines, setVisibleLines] = useState<TerminalLine[]>([])
  const [cursorVisible, setCursorVisible] = useState(true)
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([])

  // Pre-fill topic from Threat Feed context (set in sessionStorage by news-feed.tsx)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("news_challenge_context")
      if (!raw) return

      const parsed: {
        items: Array<{ title: string; category: string; cves: string[] }>
        generatedAt: string
      } = JSON.parse(raw)

      if (!Array.isArray(parsed.items) || parsed.items.length === 0) return

      const raw_topic = "[Threat Feed] " + parsed.items.map((i) => i.title).join(" | ")
      const topic = raw_topic.length > 500 ? raw_topic.slice(0, 497) + "..." : raw_topic

      setForm((prev) => ({ ...prev, topic }))
      sessionStorage.removeItem("news_challenge_context")
    } catch {
      // sessionStorage no disponible o JSON inválido — ignorar silenciosamente
    }
  // Solo al montar
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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

      setScenarioInStore(json.data!)
      router.push(`/simulation/${json.data!.id}/brief`)
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(message)
      setCreatorState("idle")
    }
  }

  function handleFieldChange(field: keyof FormValues, value: string): void {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function handleApplyTopic(
    topic: string,
    platform?: ScenarioGenerationInput["platform"],
    difficulty?: ScenarioGenerationInput["difficulty"]
  ): void {
    setForm((prev) => ({
      ...prev,
      topic,
      ...(platform ? { platform } : {}),
      ...(difficulty ? { difficulty } : {}),
    }))
  }

  async function handleImproveTopic(): Promise<void> {
    if (!form.topic.trim() || improvingTopic) return
    setImprovingTopic(true)
    try {
      const res = await fetch("/api/simulation/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: form.topic, messages: [] }),
      })
      const json: { success: boolean; data?: RefineResult; error?: { message: string } } =
        await res.json()
      if (!json.success || !json.data) throw new Error(json.error?.message ?? "Refine failed")
      handleApplyTopic(json.data.refinedTopic, json.data.suggestedPlatform, json.data.suggestedDifficulty)
    } catch {
      // silently fail — user can retry
    } finally {
      setImprovingTopic(false)
    }
  }

  // ─── State: generating ─────────────────────────────────────────────────────

  if (creatorState === "generating") {
    return (
      <div className="min-h-screen bg-[#060608] flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-xl">
          <p className="font-mono text-xs text-white/30 tracking-widest uppercase mb-1">
            Generating scenario
          </p>
          <p className="font-mono text-sm text-white/70 mb-8 truncate">{form.topic}</p>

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
        <div className="mb-8">
          <h1 className="font-mono text-3xl md:text-4xl font-bold tracking-tight leading-tight mb-3">
            <span className="text-green-500">NEW INCIDENT</span>
            <br />
            <span className="text-white/90">SIMULATION</span>
          </h1>
          <p className="font-sans text-xs text-white/30 tracking-wide">
            Powered by live threat intelligence · CVEs · MITRE ATT&CK
          </p>
        </div>

        {/* Prompt Assistant — only shown when coming from home with a prompt */}
        {initialPrompt && (
          <PromptAssistant initialPrompt={initialPrompt} onApplyTopic={handleApplyTopic} />
        )}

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
                "focus:border-green-500/40 outline-none",
                "font-mono text-sm placeholder:text-white/20",
                "py-2 transition-colors duration-200",
                form.topic ? "text-green-100/75" : "text-white/80"
              )}
            />

            {/* Improve topic button */}
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleImproveTopic}
                disabled={form.topic.trim().length < 3 || improvingTopic}
                className={cn(
                  "font-mono text-xs font-bold tracking-widest uppercase",
                  "px-4 py-2 rounded-sm border transition-all duration-200",
                  "flex items-center gap-2",
                  form.topic.trim().length >= 3 && !improvingTopic
                    ? [
                        "border-green-500/40 text-green-400 bg-green-500/10",
                        "hover:border-green-500/70 hover:bg-green-500/20 hover:text-green-300",
                        "hover:shadow-[0_0_16px_rgba(34,197,94,0.2)]",
                      ]
                    : "border-white/5 text-white/20 cursor-not-allowed"
                )}
              >
                {improvingTopic ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                    <span>Mejorando...</span>
                  </>
                ) : (
                  <>
                    <span className="text-green-500">✦</span>
                    <span>Mejorar Topic</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Platform + Difficulty */}
          <div className="grid grid-cols-2 gap-4">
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
                  "py-2 transition-colors duration-200 appearance-none cursor-pointer"
                )}
              >
                <option value="" className="bg-[#0d0d0f] text-white/40">Generic</option>
                <option value="AWS" className="bg-[#0d0d0f] text-white/80">AWS</option>
                <option value="Azure" className="bg-[#0d0d0f] text-white/80">Azure</option>
                <option value="GCP" className="bg-[#0d0d0f] text-white/80">GCP</option>
              </select>
            </div>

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
                  "py-2 transition-colors duration-200 appearance-none cursor-pointer"
                )}
              >
                <option value="" className="bg-[#0d0d0f] text-white/40">Auto</option>
                <option value="easy" className="bg-[#0d0d0f] text-white/80">Junior</option>
                <option value="medium" className="bg-[#0d0d0f] text-white/80">Mid-level</option>
                <option value="hard" className="bg-[#0d0d0f] text-white/80">Senior</option>
              </select>
            </div>
          </div>

          {/* Error */}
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
                "disabled:hover:border-green-500/30 disabled:hover:text-green-400 disabled:hover:shadow-none"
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
