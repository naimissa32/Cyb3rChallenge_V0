"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight, Clock, Terminal, AlertCircle, Send } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import type { Scenario, ScenarioGenerationInput } from "@/types/simulation"
import type { SuggestResult } from "@/app/api/simulation/suggest/route"

// ─── Types ────────────────────────────────────────────────────────────────────

type CreatorState = "idle" | "generating"

interface FormValues {
  topic: string
  role?: ScenarioGenerationInput["role"]
  sector?: string
  difficulty?: ScenarioGenerationInput["difficulty"]
}

interface TerminalLine {
  timestamp: string
  text: string
}

interface PromptMessage {
  role: "user" | "assistant"
  content: string
  blocked?: boolean
  clarifying?: boolean
  refining?: boolean
}

interface NewsContext {
  items: Array<{ title: string; category: string; cves: string[]; summary: string }>
  generatedAt: string
}

interface ScenarioCreatorProps {
  initialPrompt?: string
  userProfile?: {
    role?: string | null
    defaultDifficulty?: string | null
    sector?: string | null
  } | null
}

// ─── Constants ───────────────────────────────────────────────────────────────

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

// ─── Role label mapping ───────────────────────────────────────────────────────

const ROLE_LABELS: Record<string, string> = {
  "soc-analyst": "SOC Analyst",
  "security-engineer": "Security Engineer",
  ciso: "CISO",
  student: "Student",
  defender: "Defender",
  attacker: "Attacker",
  builder: "Builder",
  "risk-manager": "Risk Manager",
  learner: "Learner",
  consultant: "Consultant",
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
}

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
  onOptionSelected: () => void
  form: FormValues
  setForm: React.Dispatch<React.SetStateAction<FormValues>>
  userProfile?: {
    role?: string | null
    defaultDifficulty?: string | null
    sector?: string | null
  } | null
}

const SCENARIO_ROLES = ["ciso", "security-engineer", "soc-analyst", "student"] as const
const DIFFICULTIES = ["easy", "medium", "hard"] as const

function PromptAssistant({ initialPrompt, onApplyResult, onTopicChange, onOptionSelected, form, setForm, userProfile }: PromptAssistantProps) {
  const [messages, setMessages] = useState<PromptMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [chatInput, setChatInput] = useState("")
  const [lastResult, setLastResult] = useState<SuggestResult | null>(null)
  const [applied, setApplied] = useState(false)
  const [liveIntelActive, setLiveIntelActive] = useState(false)
  const hasAutoCalledRef = useRef(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const chatInputRef = useRef<HTMLInputElement>(null)

  // Auto-call suggest when initialPrompt becomes available
  useEffect(() => {
    if (hasAutoCalledRef.current || !initialPrompt) return
    hasAutoCalledRef.current = true
    void callSuggest(initialPrompt)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  // Auto-focus input when AI asks a clarifying question
  useEffect(() => {
    if (lastResult?.clarifying && !loading) {
      chatInputRef.current?.focus()
    }
  }, [lastResult?.clarifying, loading])

  async function callSuggest(prompt: string, currentTopic?: string): Promise<void> {
    setMessages((prev) => [...prev, { role: "user", content: prompt }])
    setLoading(true)
    setLastResult(null)
    setApplied(false)

    try {
      const res = await fetch("/api/simulation/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, ...(currentTopic ? { currentTopic } : {}) }),
      })

      const json: { success: boolean; data?: SuggestResult; error?: { message: string } } =
        await res.json()

      if (!json.success || !json.data) throw new Error(json.error?.message ?? "Suggest failed")

      const result = json.data
      setLastResult(result)
      // Persist live intel badge — once active, stays active for the session
      if (result.isRealIncident) setLiveIntelActive(true)
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.message,
          blocked: result.blocked,
          clarifying: result.clarifying,
          refining: result.refining,
        },
      ])

      // Auto-apply if suggestion is valid and AI is not asking a question — reduces friction
      // REFINE results auto-apply the (possibly unchanged) refinedTopic to keep the form in sync
      if (!result.blocked && !result.clarifying && result.refinedTopic) {
        onApplyResult(
          result.refinedTopic,
          result.suggestedRole,
          result.suggestedSector,
          result.suggestedDifficulty
        )
        setApplied(true)
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "No pude analizar tu idea. Describí el tipo de amenaza o escenario que querés practicar." },
      ])
    } finally {
      setLoading(false)
    }
  }

  function handleSend(): void {
    if (!chatInput.trim() || loading) return
    const input = chatInput.trim()
    setChatInput("")
    onTopicChange(input)
    // Pass the currently applied topic so backend can reference it on follow-ups
    // REFINE results also carry a valid refinedTopic — include them
    const currentTopic =
      lastResult && !lastResult.blocked && !lastResult.clarifying && lastResult.refinedTopic
        ? lastResult.refinedTopic
        : undefined
    void callSuggest(input, currentTopic)
  }

  function handleApply(): void {
    if (!lastResult || lastResult.blocked) return
    onApplyResult(
      lastResult.refinedTopic,
      lastResult.suggestedRole,
      lastResult.suggestedSector,
      lastResult.suggestedDifficulty
    )
    setApplied(true)
  }

  function handleOptionClick(option: string): void {
    const currentTopic =
      lastResult && !lastResult.blocked && !lastResult.clarifying
        ? lastResult.refinedTopic
        : undefined
    onOptionSelected()
    void callSuggest(option, currentTopic)
  }

  function handleCycleDifficulty(): void {
    setForm((prev) => {
      const current = prev.difficulty ?? lastResult?.suggestedDifficulty ?? "medium"
      const idx = DIFFICULTIES.indexOf(current)
      const next = DIFFICULTIES[(idx + 1) % DIFFICULTIES.length]
      return { ...prev, difficulty: next }
    })
  }

  function handleCycleRole(): void {
    setForm((prev) => {
      const current = prev.role ?? lastResult?.suggestedRole ?? "soc-analyst"
      const idx = SCENARIO_ROLES.indexOf(current as typeof SCENARIO_ROLES[number])
      const next = SCENARIO_ROLES[(idx + 1) % SCENARIO_ROLES.length]
      return { ...prev, role: next }
    })
  }

  const hasStarted = messages.length > 0 || !!initialPrompt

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

      {/* Initial prompt display */}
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

      {/* Chat history */}
      {hasStarted && (
        <div className="px-4 py-3 flex flex-col gap-3 min-h-[50px]">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={cn(
                "flex items-start gap-2.5",
                msg.role === "user" && "justify-end"
              )}
            >
              {msg.role === "assistant" && (
                <div className="flex items-center gap-1.5 flex-shrink-0 mt-0.5">
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center",
                      msg.refining
                        ? "bg-blue-500/15 border border-blue-500/40"
                        : "bg-green-500/15 border border-green-500/30"
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono text-[8px] font-bold",
                        msg.refining ? "text-blue-400" : "text-green-400"
                      )}
                    >
                      {msg.refining ? "?" : "AI"}
                    </span>
                  </div>
                  {liveIntelActive && (
                    <span className="font-mono text-[8px] text-green-400/60 border border-green-500/20 px-1.5 py-0.5 rounded-sm leading-none">
                      LIVE INTEL
                    </span>
                  )}
                  {msg.refining && (
                    <span className="font-mono text-[8px] text-blue-400/60 border border-blue-500/20 px-1.5 py-0.5 rounded-sm leading-none">
                      MENTOR
                    </span>
                  )}
                </div>
              )}
              <p
                className={cn(
                  "font-sans text-xs leading-relaxed max-w-[85%]",
                  msg.role === "assistant"
                    ? msg.refining
                      ? "text-blue-200/80"
                      : "text-zinc-300"
                    : "text-zinc-500 italic text-right"
                )}
              >
                {msg.content}
              </p>
              {msg.role === "user" && (
                <div className="w-5 h-5 rounded-full bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="font-mono text-[8px] text-zinc-600">tú</span>
                </div>
              )}
            </div>
          ))}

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

      {/* Options chips — expansion paths or mentor next-steps */}
      {lastResult?.options && lastResult.options.length > 0 && !lastResult.blocked && !lastResult.clarifying && !loading && (
        <div className="px-4 pb-2 pt-1 flex flex-wrap gap-1.5 border-t border-white/[0.04]">
          <p className="w-full font-mono text-[9px] text-zinc-600 tracking-widest uppercase mb-1">
            {lastResult.refining ? "Próximos pasos" : "Bifurcaciones técnicas"}
          </p>
          {lastResult.options.map((option, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleOptionClick(option)}
              disabled={loading}
              className={cn(
                "font-mono text-[10px] px-2 py-1 border rounded-sm transition-all duration-200 text-left",
                lastResult.refining
                  ? "border-blue-500/20 text-blue-400/70 hover:border-blue-500/50 hover:text-blue-400"
                  : "border-green-500/20 text-green-400/70 hover:border-green-500/50 hover:text-green-400"
              )}
            >
              → {option}
            </button>
          ))}
        </div>
      )}

      {/* Suggested topic card — only when not blocked and AI is not asking a question */}
      {lastResult && !lastResult.blocked && !lastResult.clarifying && !loading && lastResult.refinedTopic && (
        <div className="px-4 py-3 border-t border-white/[0.04]">
          <div
            className={cn(
              "flex items-start gap-3 border rounded-sm px-3 py-2.5",
              lastResult.refining
                ? "bg-blue-500/[0.04] border-blue-500/15"
                : "bg-green-500/[0.04] border-green-500/15"
            )}
          >
            <div className="flex-1 min-w-0">
              <p className="font-mono text-[9px] text-zinc-600 tracking-widest uppercase mb-1.5">
                {lastResult.refining ? "Contexto del reto" : "Tema sugerido"}
              </p>
              <p className="font-mono text-xs text-zinc-200 leading-relaxed">
                {lastResult.refinedTopic}
              </p>
              {/* Only show role/difficulty chips if they are NOT already set by the user profile */}
              {(() => {
                const showRole = !userProfile?.role && (form.role ?? lastResult.suggestedRole)
                const showDifficulty = !userProfile?.defaultDifficulty && (form.difficulty ?? lastResult.suggestedDifficulty)
                const showSector = !userProfile?.sector && lastResult.suggestedSector
                if (!showRole && !showDifficulty && !showSector) return null
                return (
                  <div className="flex gap-3 mt-1.5">
                    {showRole && (
                      <button
                        type="button"
                        onClick={handleCycleRole}
                        title="Click para cambiar rol"
                        className="font-mono text-[9px] text-green-400/60 hover:text-green-400 hover:underline transition-colors cursor-pointer"
                      >
                        {form.role ?? lastResult.suggestedRole}
                      </button>
                    )}
                    {showSector && (
                      <span className="font-mono text-[9px] text-green-400/60">
                        {lastResult.suggestedSector}
                      </span>
                    )}
                    {showDifficulty && (
                      <button
                        type="button"
                        onClick={handleCycleDifficulty}
                        title="Click para cambiar dificultad"
                        className="font-mono text-[9px] text-green-400/60 hover:text-green-400 hover:underline transition-colors cursor-pointer"
                      >
                        {form.difficulty ?? lastResult.suggestedDifficulty}
                      </button>
                    )}
                  </div>
                )
              })()}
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

      {/* Input — always visible, sends new prompt to suggest */}
      <div className="px-4 py-2.5 border-t border-white/5 flex items-center gap-2">
        <input
          ref={chatInputRef}
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend()
          }}
          placeholder={
            lastResult?.clarifying
              ? "Respondé la pregunta del coach..."
              : hasStarted
              ? "Ajustá tu idea para obtener otra sugerencia..."
              : "Describí el challenge que querés crear..."
          }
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

// ─── Profile context bar ──────────────────────────────────────────────────────

interface ProfileContextBarProps {
  role?: string | null
  defaultDifficulty?: string | null
  sector?: string | null
}

function ProfileContextBar({ role, defaultDifficulty, sector }: ProfileContextBarProps) {
  const roleLabel = role ? (ROLE_LABELS[role] ?? role) : null
  const difficultyLabel = defaultDifficulty ? (DIFFICULTY_LABELS[defaultDifficulty] ?? defaultDifficulty) : null
  const sectorLabel = sector ?? null

  const pills = [roleLabel, difficultyLabel, sectorLabel].filter(Boolean)

  if (pills.length === 0) return null

  return (
    <div className="bg-white/[0.02] border border-white/[0.05] rounded-sm px-3 py-2.5 flex items-center gap-3">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500/50 flex-shrink-0" />
      <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
        {pills.map((pill, i) => (
          <span
            key={i}
            className="font-mono text-[10px] text-zinc-500 bg-white/[0.04] border border-white/[0.08] rounded-sm px-2 py-0.5"
          >
            {pill}
          </span>
        ))}
      </div>
      <p className="font-mono text-[10px] text-zinc-600 flex-shrink-0 hidden sm:block">
        Generando con tu perfil configurado
      </p>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ScenarioCreator({ initialPrompt, userProfile }: ScenarioCreatorProps) {
  const router = useRouter()
  const setScenarioInStore = useSimulationStore((s) => s.setScenario)
  const [creatorState, setCreatorState] = useState<CreatorState>("idle")
  const [newsPrompt, setNewsPrompt] = useState<string | null>(null)
  const [form, setForm] = useState<FormValues>({
    topic: initialPrompt ?? "",
  })
  const [error, setError] = useState<string | null>(null)
  const [optionSelected, setOptionSelected] = useState(false)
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
      // Summary truncated to keep total prompt well under the 800-char API limit.
      const prompt = `[THREAT_FEED_CONTEXT] Noticia: "${item.title}"${cveInfo}. Resumen: ${item.summary.slice(0, 250)}. Categoría: ${item.category}.`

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

    const payload: Pick<ScenarioGenerationInput, "topic" | "role" | "sector" | "difficulty"> = {
      topic: form.topic,
      ...(form.role ? { role: form.role } : {}),
      ...(form.sector ? { sector: form.sector } : {}),
      ...(form.difficulty ? { difficulty: form.difficulty } : {}),
    }

    try {
      const res = await fetch("/api/simulation/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const json: { success: boolean; data?: { scenario: Scenario }; error?: { message: string } } =
        await res.json()

      if (!json.success) {
        throw new Error(json.error?.message ?? "Generation failed")
      }

      const scenario = json.data!.scenario
      setScenarioInStore(scenario)
      router.push(`/simulation/${scenario.id}/brief`)
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(message)
      setCreatorState("idle")
    }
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
            onOptionSelected={() => setOptionSelected(true)}
            form={form}
            setForm={setForm}
            userProfile={userProfile}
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

          {/* Profile context bar */}
          <ProfileContextBar
            role={userProfile?.role}
            defaultDifficulty={userProfile?.defaultDifficulty}
            sector={userProfile?.sector}
          />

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
                "border text-green-400",
                "px-6 py-3.5 rounded-sm",
                "transition-all duration-200",
                "flex items-center justify-center gap-2",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-green-500/50",
                "disabled:opacity-30 disabled:cursor-not-allowed",
                optionSelected && form.topic.trim().length >= 3
                  ? [
                      "bg-green-500/15 hover:bg-green-500/25",
                      "border-green-500/60 hover:border-green-500/80",
                      "hover:text-green-300",
                      "animate-pulse hover:animate-none",
                      "shadow-[0_0_20px_rgba(34,197,94,0.20)]",
                    ]
                  : [
                      "bg-green-500/10 hover:bg-green-500/20",
                      "border-green-500/30 hover:border-green-500/60",
                      "hover:text-green-300",
                      "hover:shadow-[0_0_20px_rgba(34,197,94,0.15)]",
                      "disabled:hover:bg-green-500/10 disabled:hover:border-green-500/30",
                      "disabled:hover:text-green-400 disabled:hover:shadow-none",
                    ]
              )}
            >
              {optionSelected ? "Deploy Scenario" : "Generate Scenario"}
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
