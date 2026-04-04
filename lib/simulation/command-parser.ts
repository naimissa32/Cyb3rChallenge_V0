import type { ActionId, GameAction, TerminalEntry } from "@/types/simulation"

interface ParsedCommand {
  actionId: ActionId | null
  output: TerminalEntry[]
}

/**
 * Build dynamic help text from scenario actions.
 */
function buildHelpText(actions: GameAction[]): TerminalEntry[] {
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
  lines.push({ kind: "blank", text: "" })

  return lines
}

/**
 * Parse a terminal command against scenario actions.
 * Matches user input against each action's `command` field.
 */
export function parseCommand(input: string, actions: GameAction[]): ParsedCommand {
  const trimmed = input.trim().toLowerCase()

  if (trimmed === "help") {
    return { actionId: null, output: buildHelpText(actions) }
  }

  if (trimmed === "status") {
    return { actionId: "status", output: [] }
  }

  // Match against action commands — try exact match first, then prefix match
  for (const action of actions) {
    const cmd = action.command.toLowerCase()
    if (trimmed === cmd) {
      return { actionId: action.id, output: action.terminalOutput }
    }
  }

  // Fuzzy prefix match: if user types part of the command
  for (const action of actions) {
    const cmd = action.command.toLowerCase()
    // Match if user input starts with the command's first word
    const cmdFirstWord = cmd.split(/\s+/)[0] ?? ""
    const inputFirstWord = trimmed.split(/\s+/)[0] ?? ""
    if (cmdFirstWord && inputFirstWord === cmdFirstWord && trimmed.startsWith(cmd.split(/\s+/).slice(0, 2).join(" "))) {
      return { actionId: action.id, output: action.terminalOutput }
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
