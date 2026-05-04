"use client"

import { useEffect, useRef, useState, useMemo, useCallback } from "react"

import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import type { ChatRole, ChatMessage, GameAction } from "@/types/simulation"

// ─── Role config ─────────────────────────────────────────────────────────────

interface RoleConfig {
  badge: string
  label: string
  badgeClass: string
  textClass: string
  borderClass: string
  headerClass: string
  icon: string
}

const ROLE_CONFIG: Record<ChatRole, RoleConfig> = {
  "security-lead": {
    badge: "SL",
    label: "Security Lead",
    badgeClass: "bg-green-500/20 text-green-400 border border-green-500/30 w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold",
    textClass: "text-green-400",
    borderClass: "border border-green-500/20 bg-green-500/[0.03] rounded-lg px-3 py-2.5",
    headerClass: "text-green-400",
    icon: "●",
  },
  "iam-team": {
    badge: "IAM",
    label: "IAM Team",
    badgeClass: "bg-blue-500/15 text-blue-400 border border-blue-500/20",
    textClass: "text-blue-400",
    borderClass: "border-l-2 border-blue-500/50 pl-3",
    headerClass: "text-blue-400",
    icon: "🔑",
  },
  "cloud-ops": {
    badge: "CO",
    label: "Cloud Ops",
    badgeClass: "bg-amber-500/15 text-amber-400 border border-amber-500/20",
    textClass: "text-amber-400",
    borderClass: "border-l-2 border-amber-500/50 pl-3",
    headerClass: "text-amber-400",
    icon: "☁",
  },
  "threat-intel": {
    badge: "TI",
    label: "Threat Intel",
    badgeClass: "bg-red-500/15 text-red-400 border border-red-500/20",
    textClass: "text-red-400",
    borderClass: "border-l-2 border-red-500/50 pl-3",
    headerClass: "text-red-400",
    icon: "⊙",
  },
}

// ─── Highlight renderer ───────────────────────────────────────────────────────

function renderTextWithHighlights(
  text: string,
  highlight: string[] | undefined
): React.ReactNode {
  if (!highlight || highlight.length === 0) return text

  const pattern = new RegExp(
    `(${highlight.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "gi"
  )
  const parts = text.split(pattern)

  return parts.map((part, i) => {
    const isHighlighted = highlight.some((h) => h.toLowerCase() === part.toLowerCase())
    if (isHighlighted) {
      return (
        <mark key={i} className="bg-transparent text-amber-400 font-mono text-xs not-italic">
          {part}
        </mark>
      )
    }
    return part
  })
}

// ─── Variable-speed delay for Security Lead typewriter ────────────────────────

const URGENCY_RE  = /^(ahora|inmediatamente|cr[ií]tico|critico|urgente|breach|now|immediately|alert|critical)/i
const TECHNICAL_RE = /^(CVE-|AKIA|ARN|arn:|s3:|ec2|vpc|iam|svc-|0x|\d{1,3}\.\d{1,3})/i

function charDelay(text: string, pos: number): number {
  const char = text[pos] ?? ""
  if (char === "." || char === "!" || char === "?") return 90
  if (char === "," || char === ";" || char === ":") return 45
  const ahead = text.slice(pos)
  if (URGENCY_RE.test(ahead))   return 10
  if (TECHNICAL_RE.test(ahead)) return 30
  return 18
}

// ─── Typing indicator (3 pulsing dots) ───────────────────────────────────────

function TypingIndicator(): React.ReactElement {
  return (
    <span className="inline-flex items-end gap-[3px] h-[14px] ml-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-[4px] h-[4px] rounded-full bg-green-400/50"
          style={{ animation: `typingDot 1.1s ease-in-out ${i * 0.18}s infinite` }}
        />
      ))}
    </span>
  )
}

// ─── Typewriter text ──────────────────────────────────────────────────────────

interface TypewriterTextProps {
  text: string
  highlight?: string[]
  slow?: boolean
  onComplete: () => void
}

function TypewriterText({ text, highlight, slow, onComplete }: TypewriterTextProps) {
  const [length, setLength] = useState(0)
  const [done, setDone]     = useState(false)
  const onCompleteRef        = useRef(onComplete)
  onCompleteRef.current      = onComplete

  useEffect(() => {
    if (!slow) {
      // Fast fixed-interval for non-lead roles (3 chars every 14ms)
      const id = setInterval(() => {
        setLength((prev) => {
          const next = Math.min(prev + 3, text.length)
          if (next >= text.length) {
            clearInterval(id)
            setDone(true)
            onCompleteRef.current()
          }
          return next
        })
      }, 14)
      return () => clearInterval(id)
    }

    // Variable-speed for Security Lead
    let pos = 0
    let tid: ReturnType<typeof setTimeout>

    function step() {
      if (pos >= text.length) {
        setDone(true)
        onCompleteRef.current()
        return
      }
      pos++
      setLength(pos)
      tid = setTimeout(step, charDelay(text, pos - 1))
    }

    tid = setTimeout(step, 20)
    return () => clearTimeout(tid)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, slow])

  if (done) return <>{renderTextWithHighlights(text, highlight)}</>

  return (
    <>
      {text.slice(0, length)}
      <span className="inline-block w-[2px] h-[11px] bg-green-400 ml-[1px] align-middle animate-blink" />
    </>
  )
}

// ─── Executed action chip (compact, single-line) ─────────────────────────────

function ExecutedChip({ action }: { action: GameAction }): React.ReactElement {
  const command = action.command ?? action.id
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-green-500/[0.04] border border-green-500/10">
      <span className="font-mono text-[9px] text-green-600/60">✓</span>
      <span className="font-mono text-[10px] text-zinc-600 truncate max-w-[180px]">{command}</span>
    </span>
  )
}

// ─── Inline Action Card (available/recommended — prominent) ──────────────────

function InlineActionCard({ action }: { action: GameAction }): React.ReactElement {
  const command       = action.command ?? action.id
  const isRecommended = action.state === "recommended"
  const [tradeoffOpen, setTradeoffOpen] = useState(false)
  const hasTradeoff = !!action.tradeoff

  const toggleTradeoff = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setTradeoffOpen((v) => !v)
  }, [])

  return (
    <div
      className={cn(
        "rounded-md border-l-2 px-3 py-2.5 transition-all duration-200",
        isRecommended
          ? "border-l-green-400 bg-green-500/[0.07] shadow-[0_0_20px_rgba(34,197,94,0.06)]"
          : "border-l-green-500/40 bg-white/[0.02] hover:bg-green-500/[0.04] hover:border-l-green-400"
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <p className="font-mono text-[12px] font-semibold text-zinc-50 leading-tight">
          <span className={cn("mr-1.5", isRecommended ? "text-green-400" : "text-green-500/50")}>›</span>
          {command}
        </p>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {isRecommended && (
            <span className="font-mono text-[9px] tracking-widest text-green-400 bg-green-500/15 border border-green-500/30 px-1.5 py-0.5 rounded">
              REC
            </span>
          )}
          {hasTradeoff && (
            <button
              type="button"
              onClick={toggleTradeoff}
              className={cn(
                "font-mono text-[9px] tracking-widest px-1.5 py-0.5 rounded border transition-colors duration-150",
                tradeoffOpen
                  ? "text-amber-400 bg-amber-500/10 border-amber-500/30"
                  : "text-zinc-600 bg-transparent border-white/5 hover:text-zinc-400 hover:border-white/10"
              )}
              title="Ver costo / beneficio de esta acción"
            >
              ±TRADEOFF
            </button>
          )}
        </div>
      </div>
      <p className="font-sans text-[11px] text-zinc-400 leading-relaxed pl-4">
        {action.description}
      </p>

      {/* Tradeoff panel — only when expanded */}
      {tradeoffOpen && action.tradeoff && (
        <div className="mt-2.5 ml-4 border-t border-white/5 pt-2.5 flex flex-col gap-1.5">
          <div className="flex items-start gap-2">
            <span className="font-mono text-[9px] text-green-500/70 w-14 flex-shrink-0 mt-px">GANA</span>
            <p className="font-sans text-[11px] text-green-400/80 leading-relaxed">{action.tradeoff.benefit}</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-mono text-[9px] text-red-500/70 w-14 flex-shrink-0 mt-px">COSTO</span>
            <p className="font-sans text-[11px] text-red-400/80 leading-relaxed">{action.tradeoff.cost}</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-mono text-[9px] text-zinc-600 w-14 flex-shrink-0 mt-px">CUANDO</span>
            <p className="font-sans text-[11px] text-zinc-500 leading-relaxed italic">{action.tradeoff.optimalWhen}</p>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Message item ─────────────────────────────────────────────────────────────

interface MessageItemProps {
  message: ChatMessage
  isFirst: boolean
  isActive: boolean   // true = this message is currently animating
  onComplete: () => void
}

function MessageItem({ message, isFirst, isActive, onComplete }: MessageItemProps) {
  const config   = ROLE_CONFIG[message.role]
  const isLead   = message.role === "security-lead"

  // Typing indicator: only for new lead messages (800ms dots before text)
  const [showTyping,  setShowTyping]  = useState(isActive && isLead)
  const [showContent, setShowContent] = useState(!isActive || !isLead)

  useEffect(() => {
    if (!isActive || !isLead) return
    const t = setTimeout(() => {
      setShowTyping(false)
      setShowContent(true)
    }, 800)
    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const bodyContent = (
    <p className="font-sans text-xs text-zinc-200 leading-relaxed min-h-[14px]">
      {!isActive && renderTextWithHighlights(message.text, message.highlight)}
      {isActive && showTyping  && <TypingIndicator />}
      {isActive && showContent && (
        <TypewriterText
          text={message.text}
          highlight={message.highlight}
          slow={isLead}
          onComplete={onComplete}
        />
      )}
    </p>
  )

  if (isLead) {
    return (
      <div className={cn("mb-4", !isFirst && "mt-2", isActive && "animate-msg-in")}>
        {/* Lead header: avatar + name + time */}
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center flex-shrink-0">
            <span className="font-mono text-[11px] font-bold text-green-400">SL</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[11px] font-bold text-green-400 tracking-wide">SECURITY LEAD</span>
            <span className="font-mono text-[10px] text-zinc-500">{message.timestamp}</span>
          </div>
        </div>
        {/* Message card */}
        <div className="ml-10 border border-green-500/15 bg-green-500/[0.03] rounded-lg px-3 py-2.5">
          {bodyContent}
        </div>
      </div>
    )
  }

  return (
    <div className={cn("mb-3", !isFirst && "mt-1", isActive && "animate-msg-in")}>
      {/* Team header: icon + role + timestamp */}
      <div className={cn("flex items-center gap-1.5 mb-1.5 py-1 rounded-sm", config.borderClass)}>
        <span className="text-[11px]">{config.icon}</span>
        <span className={cn("font-mono text-[10px] font-semibold tracking-wider uppercase", config.headerClass)}>
          {message.roleLabel ?? config.label}
        </span>
        <span className="font-mono text-[10px] text-zinc-500 ml-1">· {message.timestamp}</span>
      </div>
      {/* Message text indented under the header */}
      <div className="pl-1">
        {bodyContent}
      </div>
    </div>
  )
}

// ─── Component ───────────────────────────────────────────────────────────────

export function IncidentChat() {
  const chatMessages = useSimulationStore((s) => s.chatMessages)
  const actions      = useSimulationStore((s) => s.actions)
  const hintAction   = useSimulationStore((s) => s.hintAction)
  const scrollRef    = useRef<HTMLDivElement>(null)

  // Queue: completedCount = how many messages have fully typed out.
  // Visible = chatMessages[0..completedCount] (done) + chatMessages[completedCount] (active).
  const [completedCount, setCompletedCount] = useState(0)
  const [cardsVisible, setCardsVisible]     = useState(false)

  // Reset queue when scenario changes (first message ID changes)
  const firstMsgIdRef = useRef<string | undefined>(undefined)
  useEffect(() => {
    const firstId = chatMessages[0]?.id
    if (firstId !== firstMsgIdRef.current) {
      firstMsgIdRef.current = firstId
      setCompletedCount(0)
      setCardsVisible(false)
    }
  }, [chatMessages])

  // Hide cards when new messages arrive (queue not exhausted)
  const prevLengthRef = useRef(chatMessages.length)
  useEffect(() => {
    if (chatMessages.length > prevLengthRef.current) {
      setCardsVisible(false)
    }
    prevLengthRef.current = chatMessages.length
  }, [chatMessages.length])

  // Show cards when the queue is fully exhausted AND there's at least one lead message.
  // "status" is excluded — it's a persistent utility button at the bottom, not a decision card.
  // The lock/unlock system already handles sequencing — no need to also gate by stage.
  // An action that was unlocked by an effect should always be visible, regardless of stage.
  const displayActions = useMemo(() => {
    return actions.filter((a) => {
      if (a.id === "status")      return false  // status = utility button, not a card
      if (a.state === "executed") return true   // always show completed (as chips)
      if (a.state === "locked")   return false  // never show locked
      return true                               // available / recommended — show all
    })
  }, [actions])

  useEffect(() => {
    const queueDone = completedCount >= chatMessages.length && chatMessages.length > 0
    const hasLead   = chatMessages.some((m) => m.role === "security-lead")
    if (queueDone && hasLead && displayActions.length > 0) {
      const t = setTimeout(() => setCardsVisible(true), 350)
      return () => clearTimeout(t)
    }
  }, [completedCount, chatMessages.length, displayActions.length])

  // How many messages to show: all completed + the one currently animating
  const visibleCount    = Math.min(completedCount + 1, chatMessages.length)
  const visibleMessages = chatMessages.slice(0, visibleCount)

  function handleMessageComplete() {
    // Small pause between messages, then advance the queue
    setTimeout(() => {
      setCompletedCount((prev) => prev + 1)
    }, 180)
  }

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
    }
  }, [visibleMessages.length, cardsVisible])

  return (
    <div className="h-full w-full flex flex-col">
      {/* Header */}
      <div className="h-10 px-4 flex items-center justify-between border-b border-white/5 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="font-mono text-[10px] text-zinc-400 tracking-[2px] uppercase">
            Security Lead
          </span>
        </div>
        <span className="flex items-center gap-1.5 font-mono text-[9px] text-green-400/70">
          <span className="w-1 h-1 rounded-full bg-green-500/70 animate-pulse" />
          LIVE
        </span>
      </div>

      {/* Messages + Action Cards */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 min-h-0 flex flex-col">
        {chatMessages.length === 0 ? (
          <p className="font-mono text-[10px] text-white/10 text-center mt-8">
            — Sin mensajes —
          </p>
        ) : (
          <>
            {visibleMessages.map((msg, i) => (
              <MessageItem
                key={msg.id}
                message={msg}
                isFirst={i === 0}
                isActive={i === completedCount}
                onComplete={handleMessageComplete}
              />
            ))}

            {/* Action cards — appear after lead message finishes */}
            {cardsVisible && displayActions.length > 0 && (() => {
              const executed   = displayActions.filter((a) => a.state === "executed")
              const actionable = displayActions.filter((a) => a.state === "available" || a.state === "recommended")

              return (
                <div className="mt-2 mb-4 animate-cards-in">
                  {/* Executed actions — compact chips row */}
                  {executed.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {executed.map((action) => (
                        <ExecutedChip key={action.id} action={action} />
                      ))}
                    </div>
                  )}

                  {/* Available/recommended actions — prominent cards */}
                  {actionable.length > 0 && (
                    <>
                      <div className="flex items-center gap-2 mb-2.5">
                        <div className="h-px flex-1 bg-white/5" />
                        <p className="font-mono text-[9px] text-zinc-500 tracking-[2px] uppercase">
                          Próximos pasos
                        </p>
                        <div className="h-px flex-1 bg-white/5" />
                      </div>
                      <div className="flex flex-col gap-2">
                        {actionable.map((action) => (
                          <InlineActionCard key={action.id} action={action} />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )
            })()}
          </>
        )}
      </div>

      {/* Status utility — always accessible, outside the decision flow */}
      <div className="border-t border-white/5 px-4 py-2 flex-shrink-0">
        <button
          onClick={() => hintAction("status")}
          className="w-full flex items-center justify-center gap-2 py-1.5 rounded border border-white/[0.05] bg-transparent hover:bg-white/[0.03] hover:border-white/[0.10] transition-colors duration-200 group"
          title="Ver estado actual del incidente"
        >
          <span className="font-mono text-[9px] text-zinc-700 group-hover:text-zinc-500 tracking-[2px] uppercase transition-colors">
            status
          </span>
          <span className="font-mono text-[8px] text-zinc-800 group-hover:text-zinc-600 transition-colors">
            → ver estado
          </span>
        </button>
      </div>

      <style>{`
        @keyframes msgIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-msg-in { animation: msgIn 200ms ease-out both; }

        @keyframes cardsIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-cards-in { animation: cardsIn 300ms ease-out both; }

        @keyframes blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }
        .animate-blink { animation: blink 600ms step-end infinite; }

        @keyframes typingDot {
          0%, 60%, 100% { opacity: 0.25; transform: translateY(0); }
          30%           { opacity: 1;    transform: translateY(-3px); }
        }
      `}</style>
    </div>
  )
}
