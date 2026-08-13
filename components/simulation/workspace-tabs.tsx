"use client"

import { useState, useRef, useEffect, useMemo, type KeyboardEvent } from "react"
import type React from "react"

import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import { useUISounds } from "@/hooks/use-ui-sounds"
import type { Artifact, ChatRole, GameAction, TerminalEntry } from "@/types/simulation"

// ─── Tab types ────────────────────────────────────────────────────────────────

type TabId = "logs" | "terminal" | "policies" | "timeline"

interface Tab {
  id: TabId
  label: string
}

const TABS: Tab[] = [
  { id: "logs", label: "Logs" },
  { id: "terminal", label: "Terminal" },
  { id: "policies", label: "Policies" },
  { id: "timeline", label: "Timeline" },
]

// ─── Logs tab ─────────────────────────────────────────────────────────────────

function colorForLogLine(line: string): string {
  if (/🔴|CRIT/i.test(line)) return "text-red-400"
  if (/ANOMALY|WARN|⚠/i.test(line)) return "text-amber-400"
  return "text-zinc-500"
}

function LogsTab() {
  const scenario = useSimulationStore((s) => s.scenario)
  const visibleArtifactIds = useSimulationStore((s) => s.visibleArtifactIds)

  const artifacts: Artifact[] = scenario?.artifacts ?? []
  const visible = artifacts.filter(
    (a) => a.kind === "cloudtrail" && visibleArtifactIds.has(a.id)
  )

  if (visible.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="font-mono text-[10px] text-zinc-600">
          — Investigá el incidente para revelar logs —
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 min-h-0">
      {visible.map((artifact) => (
        <div key={artifact.id} className="mb-4">
          {artifact.content.split("\n").map((line, i) => (
            <div key={i} className={cn("font-mono text-xs leading-5", colorForLogLine(line))}>
              {line || "\u00A0"}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// ─── Terminal tab ─────────────────────────────────────────────────────────────

function terminalEntryClass(entry: TerminalEntry): string {
  switch (entry.kind) {
    case "command":   return "text-green-400"
    case "output":    return "text-zinc-400"
    case "warn":      return "text-amber-400"
    case "error":     return "text-red-400"
    case "system":    return "text-zinc-600 italic text-[10px]"
    case "highlight": return "text-green-300"
    case "blank":     return ""
    default:          return "text-zinc-400"
  }
}

// ─── Ghost autocomplete helpers ───────────────────────────────────────────────

function getGhostSuffix(input: string, allCommands: string[]): string {
  if (input.length < 4) return ""
  const lower = input.toLowerCase()
  const match = allCommands.find((cmd) => cmd.toLowerCase().startsWith(lower) && cmd.length > input.length)
  return match ? match.slice(input.length) : ""
}

// ─── Command chips (available/recommended actions, clickable into the input) ──

interface CommandChipsProps {
  actions: GameAction[]
  onSelect: (command: string) => void
}

function CommandChips({ actions, onSelect }: CommandChipsProps): React.ReactElement | null {
  // "status" is a meta/utility command, always typeable, not a real next step —
  // excluded here the same way incident-chat.tsx excludes it from "Próximos pasos".
  const actionable = actions.filter(
    (a) => (a.state === "available" || a.state === "recommended") && a.id !== "status"
  )

  if (actionable.length === 0) return null

  return (
    <div className="flex flex-wrap gap-1.5 px-4 pt-2 pb-1.5 border-t border-white/5 flex-shrink-0">
      {actionable.map((action) => {
        const isRecommended = action.state === "recommended"
        return (
          <button
            key={action.id}
            type="button"
            title={action.description}
            onClick={() => onSelect(action.command)}
            className={cn(
              "font-mono text-[10px] px-2 py-1 rounded border transition-colors duration-150 whitespace-nowrap",
              isRecommended
                ? "border-green-400/50 bg-green-500/10 text-green-300 hover:bg-green-500/20"
                : "border-green-500/20 bg-white/[0.02] text-zinc-400 hover:border-green-500/40 hover:text-green-300"
            )}
          >
            {isRecommended && <span className="mr-1 text-green-400">★</span>}
            {action.command}
          </button>
        )
      })}
    </div>
  )
}

function TerminalTab() {
  const terminalHistory = useSimulationStore((s) => s.terminalHistory)
  const executeCommand = useSimulationStore((s) => s.executeCommand)
  const actions = useSimulationStore((s) => s.actions)
  const { play } = useUISounds()

  const [inputValue, setInputValue] = useState("")
  const outputRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const allCommands = useMemo(() => actions.map((a) => a.command).filter(Boolean), [actions])
  const ghostSuffix = useMemo(() => getGhostSuffix(inputValue, allCommands), [inputValue, allCommands])

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [terminalHistory])

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Tab" && ghostSuffix) {
      e.preventDefault()
      setInputValue(inputValue + ghostSuffix)
    } else if (e.key === "Enter") {
      const trimmed = inputValue.trim()
      if (trimmed) {
        play("execute")
        executeCommand(trimmed)
        setInputValue("")
      }
    } else if (e.key.length === 1) {
      play("keystroke")
    }
  }

  return (
    <div
      className="flex-1 flex flex-col min-h-0 bg-[#020204]"
      style={{ boxShadow: 'inset 0 0 40px rgba(34,197,94,0.03), 0 0 0 1px rgba(34,197,94,0.08)' }}
    >
      {/* Output */}
      <div ref={outputRef} className="flex-1 overflow-y-auto px-4 py-3 min-h-0">
        {terminalHistory.map((entry, i) => {
          if (entry.kind === "blank") {
            return <div key={i} className="h-2" />
          }
          if (entry.kind === "system") {
            return (
              <div key={i} className="my-2 px-2 py-1.5 border-l-2 border-green-500/30 bg-green-500/[0.04] rounded-r-sm">
                <span className="font-mono text-[10px] text-green-400/60">{entry.text}</span>
              </div>
            )
          }
          return (
            <div key={i} className={cn("font-mono text-xs leading-5", terminalEntryClass(entry))}>
              {entry.kind === "command" ? (
                <>
                  <span className="text-green-500 select-none">cyb3r@incident:~$ </span>
                  {entry.text}
                </>
              ) : (
                entry.text
              )}
            </div>
          )
        })}
      </div>

      {/* Command chips — available/recommended actions, click to fill the prompt */}
      <CommandChips
        actions={actions}
        onSelect={(command) => {
          setInputValue(command)
          inputRef.current?.focus()
        }}
      />

      {/* Input row */}
      <div
        className="flex items-center gap-0 px-4 py-2 border-t border-white/5 flex-shrink-0"
        onClick={() => inputRef.current?.focus()}
      >
        <span className="font-mono text-xs text-green-500 select-none flex-shrink-0">
          cyb3r@incident:~$&nbsp;
        </span>

        {/* Wrapper: ghost overlay + real input perfectly aligned */}
        <div className="flex-1 relative">
          {/* Ghost text (transparent typed portion + tenue suffix) */}
          {ghostSuffix && (
            <span
              className="absolute inset-0 font-mono text-xs pointer-events-none select-none whitespace-pre"
              aria-hidden="true"
            >
              <span className="text-transparent">{inputValue}</span>
              <span className="text-zinc-600">{ghostSuffix}</span>
            </span>
          )}

          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent font-mono text-xs text-zinc-200 outline-none caret-green-400 relative"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
            aria-label="Terminal input"
          />
        </div>

        {!inputValue && (
          <span className="font-mono text-xs text-green-400 animate-pulse select-none">█</span>
        )}
      </div>
    </div>
  )
}

// ─── Policies tab ─────────────────────────────────────────────────────────────

function colorForPolicyLine(line: string): string {
  if (/MISCONFIGURATION/i.test(line)) return "text-red-400"
  if (/⚠/.test(line)) return "text-amber-400"
  return "text-zinc-400"
}

function PoliciesTab() {
  const scenario = useSimulationStore((s) => s.scenario)
  const visibleArtifactIds = useSimulationStore((s) => s.visibleArtifactIds)

  const artifacts: Artifact[] = scenario?.artifacts ?? []
  const visible = artifacts.filter(
    (a) => a.kind === "trust-policy" && visibleArtifactIds.has(a.id)
  )

  if (visible.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="font-mono text-[10px] text-zinc-600">
          — Sin policies visibles aún —
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 min-h-0 flex flex-col gap-4">
      {visible.map((artifact) => (
        <div key={artifact.id} className="rounded border border-white/5 bg-[#0a0a0c] p-3">
          <p className="font-mono text-[10px] text-zinc-400 mb-2 pb-2 border-b border-white/5">
            {artifact.title}
          </p>
          <div>
            {artifact.content.split("\n").map((line, i) => (
              <div
                key={i}
                className={cn("font-mono text-[11px] leading-5", colorForPolicyLine(line))}
              >
                {line || "\u00A0"}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Timeline tab ─────────────────────────────────────────────────────────────

const ROLE_DOT_CLASS: Record<ChatRole, string> = {
  "security-lead": "bg-green-500",
  "iam-team":      "bg-blue-400",
  "cloud-ops":     "bg-amber-400",
  "threat-intel":  "bg-red-400",
}

function TimelineTab() {
  const chatMessages = useSimulationStore((s) => s.chatMessages)

  if (chatMessages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="font-mono text-[10px] text-zinc-600">— Sin eventos aún —</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 min-h-0">
      <div className="relative border-l border-white/5 ml-3 flex flex-col gap-3">
        {chatMessages.map((msg) => (
          <div key={msg.id} className="relative pl-5">
            {/* Dot on the timeline line */}
            <span
              className={cn(
                "absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full border border-[#060608]",
                ROLE_DOT_CLASS[msg.role]
              )}
            />
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[10px] text-zinc-600 flex-shrink-0">
                {msg.timestamp}
              </span>
              <span className="font-mono text-[11px] text-zinc-300 leading-relaxed">
                {msg.text}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

// Artifact tab IDs — opening these counts as reviewing evidence
const ARTIFACT_TAB_IDS: ReadonlySet<TabId> = new Set(["logs", "policies", "timeline"])

export function WorkspaceTabs() {
  const [activeTab, setActiveTab] = useState<TabId>("logs")
  const terminalFocusTick = useSimulationStore((s) => s.terminalFocusTick)
  const trackArtifactView = useSimulationStore((s) => s.trackArtifactView)

  // Auto-switch to terminal when action panel sends a hint
  useEffect(() => {
    if (terminalFocusTick > 0) setActiveTab("terminal")
  }, [terminalFocusTick])

  function handleTabClick(tabId: TabId): void {
    setActiveTab(tabId)
    // Track artifact views for skill profile (communication dimension)
    if (ARTIFACT_TAB_IDS.has(tabId)) {
      trackArtifactView(tabId)
    }
  }

  return (
    <div className="h-full w-full flex flex-col border-t border-white/5 bg-[#080810]">
      {/* Tab bar */}
      <div className="flex items-center border-b border-white/5 flex-shrink-0 px-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabClick(tab.id)}
            className={cn(
              "px-4 py-2 font-mono text-[10px] tracking-wider transition-colors duration-200",
              activeTab === tab.id
                ? "text-green-400 border-b-2 border-green-500 bg-white/[0.02]"
                : "text-zinc-500 hover:text-zinc-300 border-b-2 border-transparent"
            )}
          >
            {tab.label.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 flex flex-col min-h-0">
        {activeTab === "logs"      && <LogsTab />}
        {activeTab === "terminal"  && <TerminalTab />}
        {activeTab === "policies"  && <PoliciesTab />}
        {activeTab === "timeline"  && <TimelineTab />}
      </div>
    </div>
  )
}
