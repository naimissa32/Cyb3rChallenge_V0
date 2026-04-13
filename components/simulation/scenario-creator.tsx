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
  role: ScenarioGenerationInput["role"] | ""
  sector: string
  difficulty: ScenarioGenerationInput["difficulty"] | ""
  focus: string[]
}

interface TerminalLine {
  timestamp: string
  text: string
}

interface PromptMessage {
  role: "user" | "assistant"
  content: string
}

interface NewsContext {
  items: Array<{ title: string; category: string; cves: string[]; summary: string }>
  generatedAt: string
}

interface ScenarioCreatorProps {
  initialPrompt?: string
}

// ─── Constants ───────────────────────────────────────────────────────────────

const ROLE_OPTIONS: { value: NonNullable<ScenarioGenerationInput["role"]>; label: string; desc: string }[] = [
  { value: "soc-analyst", label: "SOC Analyst", desc: "Triage, evidencia, escalación" },
  { value: "security-engineer", label: "Security Engineer", desc: "Análisis técnico, hardening" },
  { value: "ciso", label: "CISO", desc: "Riesgo, impacto, comunicación" },
  { value: "student", label: "Student", desc: "Aprendizaje guiado, conceptos" },
]

const SECTOR_OPTIONS = [
  "Fintech", "Healthcare", "E-commerce", "Government",
  "Education", "Energy", "Telecom", "Manufacturing",
]

const FOCUS_OPTIONS = [
  "Cloud Security", "Endpoint Security", "Network Security",
  "Identity & Access", "Data Protection", "Compliance",
  "Threat Hunting", "Forensics", "Malware Analysis",
]

const TERMINAL_STEPS: TerminalLine[] = [
  { timestamp: "00:01", text: "Initializing threat intelligence pipeline..." },
  { timestamp: "00:03", text: "Querying NVD · CISA KEV · MITRE ATT&CK..." },
  { timestamp: "00:08", text: "Analyzing attack structure and kill chain..." },
  { timestamp: "00:14", text: "Extracting CVEs and exploitation vectors..." },
  { timestamp: "00:22", text: "Building scenario graph and action catalog..." },
  { timestamp: "00:31", text: "Generating role-specific commands and outputs..." },
  { timestamp: "00:45", text: "Validating scenario integrity..." },
]

const STEP_DELAYS = [400, 1200, 2400, 3800, 5600, 7800, 10200]

// ─── Prompt Assistant ─────────────────────────────────────────────────────────

interface PromptAssistantProps {
  initialPrompt?: string
  onApplyResult: (
    topic: string,
    role?: ScenarioGenerationInput["role"],
    sector?: string,
    difficulty?: ScenarioGenerationInput["difficulty"]
  ) => void
  onTopicChange: (topic: string) => void
}

function PromptAssistant({ initialPrompt, onApplyResult, onTopicChange }: PromptAssistantProps) {
  const [messages, setMessages] = useState<PromptMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [chatInput, setChatInput] = useState("")
  const [lastResult, setLastResult] = useState<RefineResult | null>(null)
  const [applied, setApplied] = useState(false)
  // Server-side session ID — returned on first call, sent on all subsequent calls.
  const [sessionId, setSessionId] = useState<string | null>(null)
  // True when backend signals the user should generate the challenge now.
  const [shouldGenerate, setShouldGenerate] = useState(false)
  const hasAutoCalledRef = useRef(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-call refine when initialPrompt becomes available (may arrive async from sessionStorage)
  useEffect(() => {
    if (hasAutoCalledRef.current || !initialPrompt) return
    hasAutoCalledRef.current = true
    void callRefine(null, initialPrompt)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  async function callRefine(userInput: string | null, promptOverride?: string): Promise<void> {
    setLoading(true)

    try {
      // First call: send initial prompt (+ threat feed header if applicable).
      // Follow-up calls: send sessionId + new user message.
      const effectivePrompt = promptOverride ?? initialPrompt ?? userInput ?? ""
      const isFirstCall = sessionId === null
      const isThreatFeed = isFirstCall && effectivePrompt.startsWith("[THREAT_FEED_CONTEXT]")

      const requestBody = isFirstCall
        ? { prompt: effectivePrompt }
        : { sessionId, prompt: userInput ?? "" }

      const res = await fetch("/api/simulation/refine", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(isThreatFeed ? { "X-Source": "threat-feed" } : {}),
        },
        body: JSON.stringify(requestBody),
      })
      const json: { success: boolean; data?: RefineResult; error?: { message: string } } =
        await res.json()

      if (!json.success || !json.data) throw new Error(json.error?.message ?? "Refine failed")

      const result = json.data

      // Persist session ID from first response.
      if (result.sessionId && !sessionId) {
        setSessionId(result.sessionId)
      }

      // Signal to show generate CTA when backend hints it's time.
      if (result.shouldGenerate) {
        setShouldGenerate(true)
      }

      setLastResult(result)
      setApplied(false)

      if (userInput) {
        setMessages((prev) => [
          ...prev,
          { role: "user", content: userInput },
          { role: "assistant", content: result.message },
        ])
      } else {
        setMessages((prev) => [...prev, { role: "assistant", content: result.message }])
      }

      // Set the raw user input as the topic immediately
      if (userInput && !initialPrompt) {
        onTopicChange(userInput)
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "No pude analizar tu idea. Escribí tu prompt y generá directamente.",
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

    // If no messages yet, this is the user's initial prompt
    if (messages.length === 0) {
      onTopicChange(input)
    }

    void callRefine(input)
  }

  function handleApply(): void {
    if (!lastResult) return
    onApplyResult(
      lastResult.refinedTopic,
      lastResult.suggestedRole,
      lastResult.suggestedSector,
      lastResult.suggestedDifficulty
    )
    setApplied(true)
  }

  const hasStarted = messages.length > 0 || initialPrompt

  return (
    <div className="bg-[#0d0d0f] border border-green-500/15 rounded-sm">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/5">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse flex-shrink-0" />
        <span className="font-mono text-[10px] text-zinc-400 tracking-[2px] uppercase">
          Challenge Builder
        </span>
        <span className="ml-auto font-mono text-[9px] text-green-400/40 tracking-widest">
          AI
        </span>
      </div>

      {/* Initial prompt display (only when coming from home/threat feed) */}
      {initialPrompt && (
        <div className="px-4 py-2.5 border-b border-white/[0.04]">
          <p className="font-mono text-[9px] text-zinc-600 tracking-widest uppercase mb-1">
            {initialPrompt.startsWith("[THREAT_FEED_CONTEXT]") ? "Noticia seleccionada" : "Tu idea"}
          </p>
          <p className="font-mono text-xs text-zinc-400 italic leading-relaxed">
            &ldquo;{initialPrompt.startsWith("[THREAT_FEED_CONTEXT]")
              ? initialPrompt.match(/Noticia: "([^"]+)"/)?.[1] ?? initialPrompt
              : initialPrompt}&rdquo;
          </p>
        </div>
      )}

      {/* Messages */}
      {hasStarted && (
        <div className="px-4 py-3 max-h-[360px] overflow-y-auto flex flex-col gap-3 min-h-[50px]">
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
      )}

      {/* Suggested topic card */}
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
              {(lastResult.suggestedRole ?? lastResult.suggestedSector ?? lastResult.suggestedDifficulty) && (
                <div className="flex gap-3 mt-1.5">
                  {lastResult.suggestedRole && (
                    <span className="font-mono text-[9px] text-green-400/60">
                      {lastResult.suggestedRole}
                    </span>
                  )}
                  {lastResult.suggestedSector && (
                    <span className="font-mono text-[9px] text-green-400/60">
                      {lastResult.suggestedSector}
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
              {applied ? "✓ Aplicado" : "Usar este"}
            </button>
          </div>
        </div>
      )}

      {/* Generate CTA — shown when backend hints the user has refined enough */}
      {shouldGenerate && (
        <div className="px-4 py-2 border-t border-green-500/20 bg-green-500/[0.04] flex items-center gap-2">
          <span className="w-1 h-1 rounded-full bg-green-500 flex-shrink-0" />
          <p className="font-mono text-[10px] text-green-400/80 flex-1">
            Ya tenés suficiente contexto — podés generar el challenge.
          </p>
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-2.5 border-t border-white/5 flex items-center gap-2">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend()
          }}
          placeholder={hasStarted ? "Ajustá tu idea o respondele al asistente..." : "Describí el challenge que querés crear..."}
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

// ─── Pill selector component ─────────────────────────────────────────────────

interface PillSelectorProps {
  options: string[]
  selected: string[]
  onToggle: (value: string) => void
  max?: number
}

function PillSelector({ options, selected, onToggle, max = 3 }: PillSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const isSelected = selected.includes(opt)
        const isDisabled = !isSelected && selected.length >= max
        return (
          <button
            key={opt}
            type="button"
            onClick={() => !isDisabled && onToggle(opt)}
            disabled={isDisabled}
            className={cn(
              "font-mono text-[10px] px-2.5 py-1.5 rounded-sm border transition-all duration-200",
              isSelected
                ? "border-green-500/40 text-green-400 bg-green-500/10"
                : isDisabled
                  ? "border-white/5 text-white/15 cursor-not-allowed"
                  : "border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-400"
            )}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ScenarioCreator({ initialPrompt }: ScenarioCreatorProps) {
  const router = useRouter()
  const setScenarioInStore = useSimulationStore((s) => s.setScenario)
  const [creatorState, setCreatorState] = useState<CreatorState>("idle")
  const [newsPrompt, setNewsPrompt] = useState<string | null>(null)
  const [form, setForm] = useState<FormValues>({
    topic: initialPrompt ?? "",
    role: "",
    sector: "",
    difficulty: "",
    focus: [],
  })
  const [error, setError] = useState<string | null>(null)
  const [visibleLines, setVisibleLines] = useState<TerminalLine[]>([])
  const [cursorVisible, setCursorVisible] = useState(true)
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([])

  // Build a coaching prompt from Threat Feed context
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("news_challenge_context")
      if (!raw) return

      const parsed: NewsContext = JSON.parse(raw)

      if (!Array.isArray(parsed.items) || parsed.items.length === 0) return

      const item = parsed.items[0]
      const cveInfo = item.cves.length > 0 ? ` (${item.cves.join(", ")})` : ""
      const prompt = `[THREAT_FEED_CONTEXT] Noticia: "${item.title}"${cveInfo}. Resumen: ${item.summary}. Categoría: ${item.category}.`

      setNewsPrompt(prompt)
      setForm((prev) => ({ ...prev, topic: item.title }))
      sessionStorage.removeItem("news_challenge_context")
    } catch {
      // sessionStorage no disponible o JSON inválido
    }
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
      ...(form.role !== "" && { role: form.role }),
      ...(form.sector !== "" && { sector: form.sector }),
      ...(form.difficulty !== "" && { difficulty: form.difficulty }),
      ...(form.focus.length > 0 && { focus: form.focus }),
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

  function handleFocusToggle(value: string): void {
    setForm((prev) => ({
      ...prev,
      focus: prev.focus.includes(value)
        ? prev.focus.filter((f) => f !== value)
        : [...prev.focus, value],
    }))
  }

  function handleApplyResult(
    topic: string,
    role?: ScenarioGenerationInput["role"],
    sector?: string,
    difficulty?: ScenarioGenerationInput["difficulty"]
  ): void {
    setForm((prev) => ({
      ...prev,
      topic,
      ...(role ? { role } : {}),
      ...(sector ? { sector } : {}),
      ...(difficulty ? { difficulty } : {}),
    }))
  }

  function handleTopicChange(topic: string): void {
    setForm((prev) => ({ ...prev, topic }))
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
            Powered by live threat intelligence · MITRE ATT&CK · Real incidents
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleGenerate} className="space-y-5">
          {/* Prompt Assistant — primary input */}
          <PromptAssistant
            initialPrompt={newsPrompt ?? initialPrompt}
            onApplyResult={handleApplyResult}
            onTopicChange={handleTopicChange}
          />

          {/* Applied topic indicator (only when topic is set) */}
          {form.topic && (
            <div className="flex items-center gap-2 px-1">
              <span className="w-1 h-1 rounded-full bg-green-500/50" />
              <p className="font-mono text-[10px] text-zinc-600 truncate">
                <span className="text-zinc-500">Topic:</span>{" "}
                <span className="text-zinc-400">{form.topic}</span>
              </p>
            </div>
          )}

          {/* Role */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-5">
            <label className="block font-mono text-xs text-white/30 tracking-widest uppercase mb-3">
              Tu Rol
            </label>
            <div className="grid grid-cols-2 gap-2">
              {ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleFieldChange("role", form.role === opt.value ? "" : opt.value)}
                  className={cn(
                    "text-left px-3 py-2.5 rounded-sm border transition-all duration-200",
                    form.role === opt.value
                      ? "border-green-500/40 bg-green-500/[0.07]"
                      : "border-white/5 hover:border-white/15"
                  )}
                >
                  <p className={cn(
                    "font-mono text-xs font-semibold",
                    form.role === opt.value ? "text-green-400" : "text-zinc-300"
                  )}>
                    {opt.label}
                  </p>
                  <p className="font-sans text-[10px] text-zinc-600 mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Sector + Difficulty */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-5">
              <label className="block font-mono text-xs text-white/30 tracking-widest uppercase mb-3">
                Sector
              </label>
              <select
                value={form.sector}
                onChange={(e) => handleFieldChange("sector", e.target.value)}
                className={cn(
                  "w-full bg-transparent border-b border-white/10",
                  "focus:border-green-500/50 outline-none",
                  "font-mono text-sm text-white/60",
                  "py-2 transition-colors duration-200 appearance-none cursor-pointer"
                )}
              >
                <option value="" className="bg-[#0d0d0f] text-white/40">Auto</option>
                {SECTOR_OPTIONS.map((s) => (
                  <option key={s} value={s} className="bg-[#0d0d0f] text-white/80">{s}</option>
                ))}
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

          {/* Focus areas */}
          <div className="bg-[#0d0d0f] border border-white/5 rounded-sm p-5">
            <label className="block font-mono text-xs text-white/30 tracking-widest uppercase mb-3">
              Focus Areas
              <span className="text-zinc-600 ml-2 normal-case tracking-normal">(max 3)</span>
            </label>
            <PillSelector
              options={FOCUS_OPTIONS}
              selected={form.focus}
              onToggle={handleFocusToggle}
              max={3}
            />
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
