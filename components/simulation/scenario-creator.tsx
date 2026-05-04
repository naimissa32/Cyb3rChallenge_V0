"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Terminal, AlertCircle, Send } from "lucide-react"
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
  /** true cuando el topic viene del onboarding — no mostrar como "Your idea" */
  fromOnboarding?: boolean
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

// ─── Prompt Assistant ─────────────────────────────────────────────────────────

interface PromptAssistantProps {
  initialPrompt?: string
  /** true cuando el topic viene del onboarding — no mostrar como "Your idea" */
  fromOnboarding?: boolean
  onApplyResult: (
    topic: string,
    role?: ScenarioGenerationInput["role"],
    sector?: string,
    difficulty?: ScenarioGenerationInput["difficulty"]
  ) => void
  onTopicChange: (topic: string) => void
  form: FormValues
  userProfile?: {
    role?: string | null
    defaultDifficulty?: string | null
    sector?: string | null
  } | null
}

const MAX_TURNS = 3

function PromptAssistant({ initialPrompt, fromOnboarding, onApplyResult, onTopicChange, form, userProfile }: PromptAssistantProps) {
  const [messages, setMessages] = useState<PromptMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [chatInput, setChatInput] = useState("")
  const [lastResult, setLastResult] = useState<SuggestResult | null>(null)
  const [liveIntelActive, setLiveIntelActive] = useState(false)
  const [turnCount, setTurnCount] = useState(0)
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
    const nextTurnCount = turnCount + 1
    setTurnCount(nextTurnCount)
    setMessages((prev) => [...prev, { role: "user", content: prompt }])
    setLoading(true)
    setLastResult(null)

    try {
      const res = await fetch("/api/simulation/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, ...(currentTopic ? { currentTopic } : {}), turnCount: nextTurnCount }),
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
    if (!chatInput.trim() || loading || turnCount >= MAX_TURNS) return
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

      {/* Initial prompt display — oculto cuando el topic viene del onboarding */}
      {initialPrompt && !fromOnboarding && (
        <div className="px-4 py-2.5 border-b border-white/[0.04]">
          <p className="font-mono text-[9px] text-zinc-600 tracking-widest uppercase mb-1">
            {initialPrompt.startsWith("[THREAT_FEED_CONTEXT]") ? "Selected news" : "Your idea"}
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
          {messages.map((msg, i) => {
            // Never render the internal [THREAT_FEED_CONTEXT] prompt — it's backend context, not user input
            if (msg.role === "user" && msg.content.startsWith("[THREAT_FEED_CONTEXT]")) return null
            return (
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
            )
          })}

          {loading && (
            <div className="flex items-center gap-2.5">
              <div className="w-5 h-5 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center flex-shrink-0">
                <span className="font-mono text-[8px] font-bold text-green-400">AI</span>
              </div>
              <span className="font-mono text-xs text-zinc-500 animate-pulse">Analyzing...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}


      {/* Mission Dossier — full intelligence dossier card */}
      {lastResult && !lastResult.blocked && !lastResult.clarifying && !loading && lastResult.refinedTopic && (
        <div className={cn(
          "border-t overflow-hidden",
          lastResult.refining ? "border-blue-500/20" : "border-green-500/20"
        )}>
          {/* Header bar */}
          <div className={cn(
            "px-4 py-2 border-b flex items-center justify-between",
            lastResult.refining
              ? "bg-blue-500/[0.06] border-blue-500/15"
              : "bg-green-500/[0.06] border-green-500/15"
          )}>
            <span className={cn(
              "font-mono text-[9px] tracking-widest uppercase",
              lastResult.refining ? "text-blue-400/60" : "text-green-400/60"
            )}>
              {lastResult.refining ? "◈ context update" : "[!] challenge · recommended for your profile"}
            </span>
            <span className="font-mono text-[9px] text-zinc-700 tracking-widest">
              {`[ID: ${lastResult.refinedTopic.split(/\s+/).filter(w => w.length > 2).slice(0, 2).map(w => w[0].toUpperCase()).join("")}-${new Date().getFullYear()}]`}
            </span>
          </div>

          {/* Body */}
          <div className="px-4 py-4 space-y-3">
            {/* Challenge title */}
            <p className="font-mono text-sm font-bold text-white/95 leading-snug uppercase tracking-tight">
              {lastResult.refinedTopic}
            </p>

            {/* Threat Intel — shown when the scenario is based on a real CVE/incident */}
            {lastResult.threatIntel && !lastResult.refining && (
              <div className="border border-red-500/15 rounded-sm bg-red-500/[0.03] px-3 py-2.5 space-y-2">
                {/* CVE + CVSS badges */}
                {(lastResult.threatIntel.cveId || lastResult.threatIntel.cvssScore) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {lastResult.threatIntel.cveId && (
                      <span className="font-mono text-[9px] font-bold tracking-widest uppercase px-1.5 py-0.5 border border-red-500/40 text-red-400 rounded-[2px]">
                        {lastResult.threatIntel.cveId}
                      </span>
                    )}
                    {lastResult.threatIntel.cvssScore && (
                      <span className="font-mono text-[9px] font-bold tracking-widest uppercase px-1.5 py-0.5 border border-red-500/30 text-red-400/70 rounded-[2px]">
                        CVSS {lastResult.threatIntel.cvssScore}
                      </span>
                    )}
                    {lastResult.threatIntel.affectedSystem && (
                      <span className="font-mono text-[9px] text-zinc-500">
                        · {lastResult.threatIntel.affectedSystem}
                      </span>
                    )}
                  </div>
                )}

                {/* Technical summary */}
                {lastResult.threatIntel.technicalSummary && (
                  <p className="font-mono text-[10px] text-zinc-400 leading-relaxed">
                    {lastResult.threatIntel.technicalSummary}
                  </p>
                )}

                {/* Attack chain steps */}
                {lastResult.threatIntel.attackChainSteps && lastResult.threatIntel.attackChainSteps.length > 0 && (
                  <div className="space-y-0.5">
                    <p className="font-mono text-[8px] text-zinc-700 tracking-[2px] uppercase">CADENA</p>
                    {lastResult.threatIntel.attackChainSteps.map((step, i) => (
                      <p key={i} className="font-mono text-[10px] leading-snug">
                        <span className="text-zinc-700">{i + 1}. </span>
                        <span className="text-zinc-400">{step}</span>
                      </p>
                    ))}
                  </div>
                )}

                {/* MITRE IDs */}
                {lastResult.threatIntel.mitreIds && lastResult.threatIntel.mitreIds.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {lastResult.threatIntel.mitreIds.map((id) => (
                      <span key={id} className="font-mono text-[9px] px-1.5 py-0.5 rounded-[2px] bg-green-500/10 text-green-400/70">
                        {id}
                      </span>
                    ))}
                  </div>
                )}

                {/* Relation to challenge */}
                {lastResult.threatIntel.relationToChallenge && (
                  <p className="font-mono text-[9px] text-zinc-500 leading-snug border-t border-white/5 pt-1.5">
                    {lastResult.threatIntel.relationToChallenge}
                  </p>
                )}
              </div>
            )}

            {/* Attack pattern · strategic value · profile fit · judgment gain · what you'll learn */}
            {!lastResult.refining && (
              lastResult.attackPatternMastery ||
              lastResult.realWorldRelevance ||
              lastResult.profileAlignment ||
              lastResult.criticalJudgmentGain ||
              (lastResult.skillsUnlocked && lastResult.skillsUnlocked.length > 0)
            ) && (
              <div className="space-y-1.5 pt-0.5">
                {lastResult.attackPatternMastery && (
                  <p className="font-mono text-[10px] leading-relaxed">
                    <span className="text-green-400/50">&gt; ATTACK PATTERN: </span>
                    <span className="text-zinc-300">{lastResult.attackPatternMastery}</span>
                  </p>
                )}
                {lastResult.realWorldRelevance && (
                  <p className="font-mono text-[10px] leading-relaxed">
                    <span className="text-green-400/50">&gt; STRATEGIC VALUE: </span>
                    <span className="text-zinc-400">{lastResult.realWorldRelevance}</span>
                  </p>
                )}
                {lastResult.profileAlignment && (
                  <p className="font-mono text-[10px] leading-relaxed">
                    <span className="text-green-400/50">&gt; WHY YOU: </span>
                    <span className="text-zinc-400">{lastResult.profileAlignment}</span>
                  </p>
                )}
                {lastResult.criticalJudgmentGain && (
                  <p className="font-mono text-[10px] leading-relaxed">
                    <span className="text-green-400/50">&gt; JUDGMENT GAIN: </span>
                    <span className="text-zinc-400">{lastResult.criticalJudgmentGain}</span>
                  </p>
                )}

                {/* What you'll learn — directly below judgment gain */}
                {lastResult.skillsUnlocked && lastResult.skillsUnlocked.length > 0 && (
                  <div className="pt-1.5">
                    <p className="font-mono text-[8px] text-zinc-700 tracking-[2px] uppercase mb-1.5">
                      WHAT YOU&apos;LL LEARN
                    </p>
                    <div className="space-y-1">
                      {lastResult.skillsUnlocked.map((skill, i) => (
                        <p key={i} className="font-mono text-[10px] leading-snug">
                          <span className="text-green-400/50">[x] </span>
                          <span className="text-zinc-400">{skill}</span>
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TECH SPECS — compact horizontal bar */}
            {!lastResult.refining && (
              lastResult.techStack ||
              form.difficulty || lastResult.suggestedDifficulty ||
              form.role || lastResult.suggestedRole ||
              lastResult.estimatedTime
            ) && (
              <div className="border border-white/[0.07] rounded-sm px-3 py-2 flex flex-wrap gap-x-4 gap-y-1">
                <p className="font-mono text-[8px] text-zinc-700 tracking-[2px] uppercase w-full mb-0.5">
                  TECH SPECS
                </p>
                {lastResult.techStack && (
                  <p className="font-mono text-[10px]">
                    <span className="text-zinc-600">STACK </span>
                    <span className="text-zinc-400">{lastResult.techStack}</span>
                  </p>
                )}
                {(form.difficulty ?? lastResult.suggestedDifficulty) && (
                  <p className="font-mono text-[10px]">
                    <span className="text-zinc-600">DIFF </span>
                    <span className="text-green-400/70">
                      [ {(form.difficulty ?? lastResult.suggestedDifficulty)?.toUpperCase()} ]
                    </span>
                  </p>
                )}
                {(form.role ?? lastResult.suggestedRole) && (
                  <p className="font-mono text-[10px]">
                    <span className="text-zinc-600">ROLE </span>
                    <span className="text-zinc-400">{form.role ?? lastResult.suggestedRole}</span>
                  </p>
                )}
                {lastResult.estimatedTime && (
                  <p className="font-mono text-[10px]">
                    <span className="text-zinc-600">EST </span>
                    <span className="text-zinc-400">{lastResult.estimatedTime}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* CTA button — full width flush */}
          <button
            type="submit"
            className={cn(
              "w-full font-mono text-xs font-bold tracking-widest uppercase",
              "px-4 py-3.5 transition-all duration-300",
              "flex items-center justify-center gap-2",
              "focus-visible:outline-none",
              lastResult.refining
                ? "bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 hover:text-blue-300"
                : [
                    "bg-green-500/20 hover:bg-green-500/30",
                    "text-green-400 hover:text-green-300",
                    "shadow-[inset_0_1px_0_rgba(34,197,94,0.12)]",
                    "hover:shadow-[inset_0_1px_0_rgba(34,197,94,0.2),0_0_20px_rgba(34,197,94,0.15)]",
                  ]
            )}
          >
            ACCEPT CHALLENGE &amp; DEPLOY →
          </button>

          {/* Footer escape hatches */}
          {!lastResult.refining && (
            <div className="px-4 py-2.5 border-t border-white/[0.04] flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[9px] text-zinc-700">
                [?] Not what you&apos;re looking for?
              </span>
              {turnCount < MAX_TURNS && (
                <button
                  type="button"
                  onClick={() => void callSuggest(
                    `INSANE difficulty variant — extreme pressure, max realism, no hints: ${lastResult!.refinedTopic}`,
                    lastResult!.refinedTopic
                  )}
                  className="font-mono text-[9px] text-zinc-600 hover:text-green-400/70 border border-white/[0.07] hover:border-green-500/20 px-2 py-0.5 rounded-sm transition-colors"
                >
                  Insane Variant
                </button>
              )}
              <button
                type="button"
                onClick={() => chatInputRef.current?.focus()}
                className="font-mono text-[9px] text-zinc-600 hover:text-zinc-400 border border-white/[0.07] hover:border-white/15 px-2 py-0.5 rounded-sm transition-colors"
              >
                Change Domain
              </button>
            </div>
          )}
        </div>
      )}

      {/* Input — locked after MAX_TURNS */}
      <div className="px-4 py-2.5 border-t border-white/5">
        <div className="flex items-center gap-2">
          <input
            ref={chatInputRef}
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSend()
            }}
            placeholder={
              turnCount >= MAX_TURNS
                ? "Refinement limit reached..."
                : lastResult?.clarifying
                ? "Answer the coach's question..."
                : hasStarted
                ? "Refine your idea for another suggestion..."
                : "Describe the challenge you want to create..."
            }
            disabled={loading || turnCount >= MAX_TURNS}
            className={cn(
              "flex-1 bg-transparent font-mono text-xs text-white/70 placeholder:text-white/20",
              "border-b border-white/10 focus:border-green-500/40 outline-none",
              "py-1.5 transition-colors duration-200",
              (loading || turnCount >= MAX_TURNS) && "opacity-30 cursor-not-allowed"
            )}
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!chatInput.trim() || loading || turnCount >= MAX_TURNS}
            className={cn(
              "flex-shrink-0 p-1.5 rounded-sm border transition-all duration-200",
              chatInput.trim() && !loading && turnCount < MAX_TURNS
                ? "border-green-500/30 text-green-400 hover:bg-green-500/10"
                : "border-white/5 text-zinc-700 cursor-not-allowed"
            )}
            aria-label="Enviar mensaje"
          >
            <Send className="h-3 w-3" />
          </button>
        </div>
        {turnCount >= MAX_TURNS && (
          <p className="font-mono text-[10px] text-yellow-500/70 mt-2 leading-relaxed">
            ⚠ Configuration locked. Deploy your mission from the card above.
          </p>
        )}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ScenarioCreator({ initialPrompt, fromOnboarding, userProfile }: ScenarioCreatorProps) {
  const router = useRouter()
  const setScenarioInStore = useSimulationStore((s) => s.setScenario)
  const [creatorState, setCreatorState] = useState<CreatorState>("idle")
  const [newsPrompt, setNewsPrompt] = useState<string | null>(null)
  const [form, setForm] = useState<FormValues>({
    topic: initialPrompt ?? "",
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
            fromOnboarding={fromOnboarding && !newsPrompt}
            onApplyResult={handleApplyResult}
            onTopicChange={handleTopicChange}
            form={form}
            userProfile={userProfile}
          />

          {/* Error */}
          {error !== null && (
            <div className="flex items-start gap-2.5 px-4 py-3 bg-red-500/5 border border-red-500/20 rounded-sm">
              <AlertCircle className="h-3.5 w-3.5 text-red-400/80 flex-shrink-0 mt-0.5" />
              <p className="font-mono text-xs text-red-400/80 leading-relaxed">{error}</p>
            </div>
          )}

        </form>
      </div>
    </div>
  )
}
