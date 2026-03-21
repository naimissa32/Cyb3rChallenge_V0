"use client"

import { useEffect, useRef } from "react"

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

// ─── Highlight parser ─────────────────────────────────────────────────────────

function renderTextWithHighlights(text: string, highlight: string[] | undefined): React.ReactNode {
  if (!highlight || highlight.length === 0) return text

  const pattern = new RegExp(`(${highlight.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi")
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

// ─── Message item ─────────────────────────────────────────────────────────────

interface MessageItemProps {
  message: ChatMessage
  isFirst: boolean
}

function MessageItem({ message, isFirst }: MessageItemProps) {
  const config = ROLE_CONFIG[message.role]

  return (
    <div
      className={cn(
        "pb-3 mb-3",
        !isFirst && "border-t border-white/[0.03] pt-3",
        "animate-slide-in"
      )}
    >
      <div className="flex items-center gap-2 mb-1">
        <span
          className={cn(
            "inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold tracking-wider",
            config.badgeClass
          )}
        >
          {config.badge}
        </span>
        <span className="font-mono text-[10px] text-zinc-600">{message.timestamp}</span>
      </div>
      <p className={cn("font-mono text-[10px] mb-1", config.textClass)}>{config.label}</p>
      <p className="font-sans text-xs text-zinc-300 leading-relaxed">
        {renderTextWithHighlights(message.text, message.highlight)}
      </p>
    </div>
  )
}

// ─── Component ───────────────────────────────────────────────────────────────

export function IncidentChat() {
  const chatMessages = useSimulationStore((s) => s.chatMessages)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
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
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-in {
          animation: slideIn 220ms ease-out both;
        }
      `}</style>
    </div>
  )
}
