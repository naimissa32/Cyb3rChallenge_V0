import type { ActionId, GameAction, TerminalEntry, QueryableEvidence } from "@/types/simulation"

interface ParsedCommand {
  actionId: ActionId | null
  output: TerminalEntry[]
  /** Set when a QueryableEvidence item was matched (instead of an action) */
  evidenceId?: string
  /** Score bonus to apply when evidence is found for the first time */
  evidenceBonus?: number
}

/**
 * Build dynamic help text from scenario actions.
 * Includes vague hints for discoverable evidence (without revealing trigger patterns).
 */
function buildHelpText(actions: GameAction[], queryableEvidence?: QueryableEvidence[]): TerminalEntry[] {
  const lines: TerminalEntry[] = [
    { kind: "output", text: "Comandos disponibles:" },
    { kind: "blank", text: "" },
  ]

  for (const action of actions) {
    if (action.id === "status") continue
    const isAvailable = action.state === "available" || action.state === "recommended"
    lines.push({
      kind: isAvailable ? "highlight" : "output",
      text: `  ${action.command}${action.state === "locked" ? "  [bloqueado]" : action.state === "executed" ? "  [ejecutado]" : ""}`,
    })
  }

  lines.push({ kind: "blank", text: "" })
  lines.push({ kind: "output", text: "  status" })

  // Show evidence hints if any exist — vague enough to require investigation
  const hints = (queryableEvidence ?? []).filter((e) => e.hint)
  if (hints.length > 0) {
    lines.push({ kind: "blank", text: "" })
    lines.push({ kind: "output", text: "Pistas de investigación:" })
    for (const ev of hints) {
      lines.push({ kind: "highlight", text: `  → ${ev.hint}` })
    }
  }

  lines.push({ kind: "blank", text: "" })

  return lines
}

/**
 * Parse a terminal command against scenario actions and queryable evidence.
 *
 * Matching priority:
 *  1. Built-in commands (help, status)
 *  2. Exact match on action.command
 *  3. Fuzzy prefix match on action.command
 *  4. QueryableEvidence triggerPatterns (all keywords must appear in input)
 *  5. Unknown command error
 *
 * @param input - Raw user input from the terminal
 * @param actions - Current scenario actions
 * @param queryableEvidence - Optional hidden evidence items
 * @param executedActionIds - Actions already executed (for requiresAction gating)
 * @param discoveredEvidenceIds - Evidence already found (prevents double-bonus)
 */
export function parseCommand(
  input: string,
  actions: GameAction[],
  queryableEvidence?: QueryableEvidence[],
  executedActionIds?: ActionId[],
  discoveredEvidenceIds?: string[],
): ParsedCommand {
  const trimmed = input.trim().toLowerCase()

  if (trimmed === "help") {
    return { actionId: null, output: buildHelpText(actions, queryableEvidence) }
  }

  if (trimmed === "status") {
    return { actionId: "status", output: [] }
  }

  // Exact match on action command
  for (const action of actions) {
    const cmd = action.command.toLowerCase()
    if (trimmed === cmd) {
      return { actionId: action.id, output: action.terminalOutput }
    }
  }

  // Fuzzy prefix match on action command
  for (const action of actions) {
    const cmd = action.command.toLowerCase()
    const cmdFirstWord = cmd.split(/\s+/)[0] ?? ""
    const inputFirstWord = trimmed.split(/\s+/)[0] ?? ""
    if (cmdFirstWord && inputFirstWord === cmdFirstWord && trimmed.startsWith(cmd.split(/\s+/).slice(0, 2).join(" "))) {
      return { actionId: action.id, output: action.terminalOutput }
    }
  }

  // QueryableEvidence match — all triggerPatterns must appear in input
  if (queryableEvidence && queryableEvidence.length > 0) {
    const executed = executedActionIds ?? []
    const discovered = discoveredEvidenceIds ?? []

    for (const ev of queryableEvidence) {
      // Gate: requiresAction must have been executed first
      if (ev.requiresAction && !executed.includes(ev.requiresAction)) continue

      // Pattern match: every trigger keyword must appear somewhere in the input
      const allMatch = ev.triggerPatterns.every((p) => trimmed.includes(p.toLowerCase()))
      if (!allMatch) continue

      // Already discovered — show output but no bonus
      const alreadyFound = discovered.includes(ev.id)
      return {
        actionId: null,
        evidenceId: ev.id,
        evidenceBonus: alreadyFound ? undefined : ev.scoreBonus,
        output: [
          ...ev.output,
          ...(alreadyFound
            ? [{ kind: "output" as const, text: "✓ Evidencia ya registrada anteriormente." }]
            : ev.scoreBonus
              ? [{ kind: "highlight" as const, text: `→ Evidencia forense encontrada. +${ev.scoreBonus} pts` }]
              : []),
          { kind: "blank" as const, text: "" },
        ],
      }
    }
  }

  return {
    actionId: null,
    output: [
      { kind: "error", text: `Command not found: ${input}` },
      { kind: "output", text: "Type 'help' for available commands." },
    ],
  }
}

export type { ParsedCommand }
