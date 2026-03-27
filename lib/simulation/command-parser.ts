import type { ActionId, TerminalEntry } from "@/types/simulation"

interface ParsedCommand {
  actionId: ActionId | null
  output: TerminalEntry[]
}

const HELP_TEXT: TerminalEntry[] = [
  { kind: "output", text: "Comandos disponibles:" },
  { kind: "blank", text: "" },
  { kind: "highlight", text: "  inspect identity iam-service-account" },
  { kind: "output", text: "  inspect node ec2-instance" },
  { kind: "output", text: "  show cloudtrail" },
  { kind: "output", text: "  trace attack-path" },
  { kind: "output", text: "  review trust-policy app-server-role" },
  { kind: "output", text: "  show blast-radius" },
  { kind: "output", text: "  disable access-key AKIA4EXAMPLE3KEY7" },
  { kind: "output", text: "  revoke session iam-service-account" },
  { kind: "output", text: "  isolate node ec2-instance" },
  { kind: "output", text: "  restrict trust-policy app-server-role" },
  { kind: "output", text: "  status" },
  { kind: "blank", text: "" },
]

// Map terminal input → action ID
const COMMAND_MAP: { pattern: RegExp; actionId: ActionId; output: TerminalEntry[] }[] = [
  {
    pattern: /^inspect\s+identity/i,
    actionId: "inspect-identity",
    output: [
      { kind: "output", text: "Inspecting iam-service-account..." },
      { kind: "blank", text: "" },
      { kind: "output", text: "ARN:        arn:aws:iam::123456789:user/svc-app" },
      { kind: "output", text: "Key:        AKIA4EXAMPLE3KEY7 (ACTIVE)" },
      { kind: "output", text: "Created:    2023-06-01  |  Age: 14 months" },
      { kind: "output", text: "Last used:  2024-01-15 03:47 UTC — 172.16.0.1" },
      { kind: "output", text: "Perms:      AssumeRole (app-server-role)" },
      { kind: "blank", text: "" },
      { kind: "warn", text: "⚠ IP 172.16.0.1 not in historical baseline" },
      { kind: "warn", text: "⚠ First AssumeRole outside business hours" },
      { kind: "highlight", text: "→ ec2-instance discovered — node revealed in graph" },
    ],
  },
  {
    pattern: /^show\s+cloudtrail/i,
    actionId: "show-cloudtrail",
    output: [
      { kind: "output", text: "Loading CloudTrail events (last 2h)..." },
      { kind: "blank", text: "" },
      { kind: "output", text: "[03:44:11] GetCallerIdentity   OK        svc-app" },
      { kind: "warn",   text: "[03:47:22] AssumeRole          ⚠ ANOMALY  → app-server-role | IP: 172.16.0.1" },
      { kind: "warn",   text: "[03:47:45] ListBuckets         ⚠ FIRST    app-server-role → s3.amazonaws.com" },
      { kind: "error",  text: "[03:48:03] GetObject ATTEMPT   🔴 CRIT    s3://prod-data-bucket/config/db-credentials.json" },
    ],
  },
  {
    pattern: /^trace\s+attack-?path/i,
    actionId: "trace-attack-path",
    output: [
      { kind: "output", text: "Tracing attack path..." },
      { kind: "blank", text: "" },
      { kind: "error",  text: "  attacker (172.16.0.1)" },
      { kind: "warn",   text: "    → iam-service-account  [credential leak]" },
      { kind: "warn",   text: "    → ec2-instance          [AssumeRole]" },
      { kind: "output", text: "    → ??? (unknown)         [trust exploit]  ← investigate EC2" },
      { kind: "blank", text: "" },
      { kind: "warn",   text: "⚠ Path is incomplete — inspect ec2-instance next" },
      { kind: "highlight", text: "→ attack path highlighted in graph" },
    ],
  },
  {
    pattern: /^inspect\s+node\s+ec2/i,
    actionId: "inspect-node-ec2",
    output: [
      { kind: "output", text: "Inspecting ec2-instance (i-0abc123def456)..." },
      { kind: "blank", text: "" },
      { kind: "output", text: "Instance:   i-0abc123def456" },
      { kind: "output", text: "Region:     us-east-1" },
      { kind: "output", text: "Role:       app-server-role (attached)" },
      { kind: "output", text: "Status:     Running" },
      { kind: "blank", text: "" },
      { kind: "warn",   text: "⚠ This instance has a role with misconfigured trust policy" },
      { kind: "highlight", text: "→ app-server-role discovered — node revealed in graph" },
    ],
  },
  {
    pattern: /^review\s+trust-?policy/i,
    actionId: "review-trust-policy",
    output: [
      { kind: "output", text: "IAM Trust Policy — app-server-role" },
      { kind: "blank", text: "" },
      { kind: "output", text: '  "Principal": {' },
      { kind: "output", text: '    "AWS": "arn:aws:iam::123456789:root"' },
      { kind: "error",  text: "  }                          ← MISCONFIGURATION" },
      { kind: "blank", text: "" },
      { kind: "error",  text: "🔴 :root allows ANY user in this account to assume this role" },
      { kind: "warn",   text: "   Fix: restrict to specific ARN" },
      { kind: "highlight", text: "→ root cause identified — containment actions unlocked" },
    ],
  },
  {
    pattern: /^show\s+blast-?radius/i,
    actionId: "show-blast-radius",
    output: [
      { kind: "output", text: "Calculating blast radius..." },
      { kind: "blank", text: "" },
      { kind: "error",  text: "  iam-service-account   ACTIVE KEY — compromised" },
      { kind: "error",  text: "  ec2-instance          ROLE ATTACHED — pivot point" },
      { kind: "error",  text: "  app-server-role       MISCONFIGURED TRUST — escalation path" },
      { kind: "blank", text: "" },
      { kind: "warn",   text: "  AT RISK:" },
      { kind: "warn",   text: "  s3://prod-data-bucket  → db credentials, PII" },
      { kind: "blank", text: "" },
      { kind: "highlight", text: "→ s3-bucket revealed in graph — containment unlocked" },
    ],
  },
  {
    pattern: /^disable\s+access-?key/i,
    actionId: "disable-access-key",
    output: [
      { kind: "output", text: "Disabling access key AKIA4EXAMPLE3KEY7..." },
      { kind: "highlight", text: "✓ Status: DISABLED" },
      { kind: "blank", text: "" },
      { kind: "warn",   text: "⚠ Active sessions may persist up to 1h" },
      { kind: "warn",   text: "   Run: revoke session iam-service-account" },
    ],
  },
  {
    pattern: /^revoke\s+session/i,
    actionId: "revoke-session",
    output: [
      { kind: "output", text: "Revoking sessions for iam-service-account..." },
      { kind: "highlight", text: "✓ 1 session invalidated" },
      { kind: "output", text: "  Session ID: AQoDYXdzEJr..." },
      { kind: "output", text: "  Revoked at: now" },
    ],
  },
  {
    pattern: /^isolate\s+node\s+ec2/i,
    actionId: "isolate-node-ec2",
    output: [
      { kind: "output", text: "Isolating ec2-instance (i-0abc123def456)..." },
      { kind: "highlight", text: "✓ Network ACL updated — inbound/outbound blocked" },
      { kind: "warn",   text: "⚠ This EC2 was serving production traffic" },
      { kind: "warn",   text: "   Coordinate with infra team for impact assessment" },
    ],
  },
  {
    pattern: /^restrict\s+trust-?policy/i,
    actionId: "restrict-trust-policy",
    output: [
      { kind: "output", text: "Updating trust policy for app-server-role..." },
      { kind: "highlight", text: "✓ Principal restricted to arn:aws:iam::123456789:user/svc-app" },
      { kind: "blank", text: "" },
      { kind: "output", text: "  Before: Principal: :root (ANY user)" },
      { kind: "highlight", text: "  After:  Principal: specific ARN only" },
      { kind: "blank", text: "" },
      { kind: "highlight", text: "✓ Root cause remediated — lateral movement path closed" },
    ],
  },
  {
    pattern: /^status$/i,
    actionId: "status",
    output: [], // filled dynamically in store
  },
]

export function parseCommand(input: string): ParsedCommand {
  const trimmed = input.trim().toLowerCase()

  if (trimmed === "help") {
    return { actionId: null, output: HELP_TEXT }
  }

  for (const cmd of COMMAND_MAP) {
    if (cmd.pattern.test(trimmed)) {
      return { actionId: cmd.actionId, output: cmd.output }
    }
  }

  // Unknown command — guided fallback
  return {
    actionId: null,
    output: [
      { kind: "error", text: `Command not found: ${input}` },
      { kind: "output", text: "Type 'help' for available commands." },
    ],
  }
}

// Target node ID for each action — set to ANALYZING at T+0ms when command runs.
// If an action affects multiple nodes, only the PRIMARY node is listed here.
export const COMMAND_TARGET_NODES: Partial<Record<ActionId, string>> = {
  "inspect-identity":      "iam-service-account",
  "show-cloudtrail":       "iam-service-account",
  "trace-attack-path":     "attacker",
  "inspect-node-ec2":      "ec2-instance",
  "review-trust-policy":   "app-server-role",
  "show-blast-radius":     "s3-bucket",
  "disable-access-key":    "iam-service-account",
  "revoke-session":        "iam-service-account",
  "isolate-node-ec2":      "ec2-instance",
  "restrict-trust-policy": "app-server-role",
}

// Canonical command string for each action — used by the action panel
// to show the user exactly what to type in the terminal.
export const ACTION_HINT_COMMANDS: Partial<Record<ActionId, string>> = {
  "inspect-identity":    "inspect identity iam-service-account",
  "show-cloudtrail":     "show cloudtrail",
  "trace-attack-path":   "trace attack-path",
  "inspect-node-ec2":    "inspect node ec2-instance",
  "review-trust-policy": "review trust-policy app-server-role",
  "show-blast-radius":   "show blast-radius",
  "disable-access-key":  "disable access-key AKIA4EXAMPLE3KEY7",
  "revoke-session":      "revoke session iam-service-account",
  "isolate-node-ec2":    "isolate node ec2-instance",
  "restrict-trust-policy": "restrict trust-policy app-server-role",
  "status":              "status",
}

export type { ParsedCommand }
