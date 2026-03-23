"use client"

import { useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import type { ChatRole, ChatMessage } from "@/types/simulation"

// ─── Role config ─────────────────────────────────────────────────────────────

interface RoleConfig {
  badge: string
  label: string
  badgeClass: string
  textClass: string
}

const ROLE_CONFIG: Record<ChatRole, RoleConfig> = {
  "security-lead": {
    badge: "SL",
    label: "Security Lead",
    badgeClass: "bg-green-500/15 text-green-400 border border-green-500/20",
    textClass: "text-green-400",
  },
  "iam-team": {
    badge: "IAM",
    label: "IAM Team",
    badgeClass: "bg-blue-500/15 text-blue-400 border border-blue-500/20",
    textClass: "text-blue-400",
  },
  "cloud-ops": {
    badge: "CO",
    label: "Cloud Ops",
    badgeClass: "bg-amber-500/15 text-amber-400 border border-amber-500/20",
    textClass: "text-amber-400",
  },
  "threat-intel": {
    badge: "TI",
    label: "Threat Intel",
    badgeClass: "bg-red-500/15 text-red-400 border border-red-500/20",
    textClass: "text-red-400",
  },
}

// ─── Typed message registry (module-level — persists across re-renders) ───────
// Tracks which message IDs have already completed typewriter animation.

const typedMessageIds = new Set<string>()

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

// ─── Typewriter text ──────────────────────────────────────────────────────────

const CHARS_PER_TICK = 2   // chars revealed per tick
const TICK_MS        = 16  // ~60fps feel, fast enough to not be slow

interface TypewriterTextProps {
  text: string
  highlight?: string[]
  isNew: boolean
  onComplete: () => void
}

function TypewriterText({ text, highlight, isNew, onComplete }: TypewriterTextProps) {
  const [length, setLength] = useState(isNew ? 0 : text.length)
  const [done, setDone]     = useState(!isNew)
  const onCompleteRef        = useRef(onComplete)
  onCompleteRef.current      = onComplete

  useEffect(() => {
    if (!isNew || done) return

    const id = setInterval(() => {
      setLength((prev) => {
        const next = Math.min(prev + CHARS_PER_TICK, text.length)
        if (next >= text.length) {
          clearInterval(id)
          setDone(true)
          onCompleteRef.current()
        }
        return next
      })
    }, TICK_MS)

    return () => clearInterval(id)
  }, [isNew, text, done])

  if (done) {
    // Render with highlighted terms once typewriter is complete
    return <>{renderTextWithHighlights(text, highlight)}</>
  }

  // During typing: plain sliced text + blinking cursor
  return (
    <>
      {text.slice(0, length)}
      <span className="inline-block w-[2px] h-[11px] bg-green-400 ml-[1px] align-middle animate-blink" />
    </>
  )
}

// ─── Message item ─────────────────────────────────────────────────────────────

interface MessageItemProps {
  message: ChatMessage
  isFirst: boolean
}

function MessageItem({ message, isFirst }: MessageItemProps) {
  const config = ROLE_CONFIG[message.role]
  const isNew  = !typedMessageIds.has(message.id)
  const isUrgent = message.role === "threat-intel" ||
    /URGENT|CRITICAL|BREACH|ATTACK|RANSOMWARE/i.test(message.text)

  return (
    <div
      className={cn(
        "pb-3 mb-3",
        !isFirst && "border-t border-white/[0.04] pt-3",
        isNew ? "animate-msg-in" : "opacity-100",
        isUrgent && "border-l-2 border-red-500/40 pl-2 -ml-2 bg-red-950/[0.15] pr-1 rounded-r-sm"
      )}
    >
      {/* Badge + timestamp */}
      <div className="flex items-center gap-2 mb-1">
        <span
          className={cn(
            "inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold tracking-wider",
            config.badgeClass
          )}
        >
          {config.badge}
        </span>
        <span className="font-mono text-[10px] text-zinc-500 font-semibold">{message.timestamp}</span>
      </div>

      {/* Role name */}
      <p className={cn("font-mono text-[10px] mb-1.5 font-semibold", config.textClass)}>{config.label}</p>

      {/* Body — typewriter for new messages */}
      <p className="font-sans text-xs text-zinc-300 leading-relaxed">
        <TypewriterText
          text={message.text}
          highlight={message.highlight}
          isNew={isNew}
          onComplete={() => typedMessageIds.add(message.id)}
        />
      </p>
    </div>
  )
}

// ─── Component ───────────────────────────────────────────────────────────────

export function IncidentChat() {
  const chatMessages = useSimulationStore((s) => s.chatMessages)
  const scrollRef    = useRef<HTMLDivElement>(null)

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
    }
  }, [chatMessages])

  return (
    <div className="h-full w-full flex flex-col">
      {/* Header */}
      <div className="h-10 px-4 flex items-center justify-between border-b border-white/5 flex-shrink-0">
        <span className="font-mono text-[10px] text-zinc-500 tracking-[2px] uppercase">
          Incident Feed
        </span>
        <span className="flex items-center gap-1.5 font-mono text-[9px] text-green-400">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          LIVE
        </span>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 min-h-0">
        {chatMessages.length === 0 ? (
          <p className="font-mono text-[10px] text-white/10 text-center mt-8">
            — Sin mensajes —
          </p>
        ) : (
          chatMessages.map((msg, i) => (
            <MessageItem key={msg.id} message={msg} isFirst={i === 0} />
          ))
        )}
      </div>

      <style>{`
        @keyframes msgIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-msg-in {
          animation: msgIn 200ms ease-out both;
        }

        @keyframes blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }
        .animate-blink {
          animation: blink 600ms step-end infinite;
        }
      `}</style>
    </div>
  )
}
