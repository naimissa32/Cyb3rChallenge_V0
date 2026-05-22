// MIT License — Copyright (c) 2026 Pablo De Lucca (pixel-agents-hq)
// Adapted for Cyb3rChallenge — SOC Room gameplay layer

import type { ActionId } from "@/types/simulation"

// Los 4 agentes fijos del SOC room
export const SOC_AGENTS = {
  tier1: {
    id: 1,
    name: "Rivera",
    role: "Tier 1 Analyst",
    seatId: "seat-tier1",
  },
  forensics: {
    id: 2,
    name: "Chen",
    role: "Forensics Analyst",
    seatId: "seat-forensics",
  },
  teamlead: {
    id: 3,
    name: "Okafor",
    role: "Team Lead",
    seatId: "seat-teamlead",
  },
  ops: {
    id: 4,
    name: "Petrov",
    role: "Ops Engineer",
    seatId: "seat-ops",
  },
} as const

export type SocAgentId = keyof typeof SOC_AGENTS

// Mapeo: IR action -> agente responsable
export const ACTION_TO_AGENT: Record<ActionId, SocAgentId> = {
  "assess-alert": "tier1",
  "collect-evidence": "forensics",
  "analyze-indicators": "forensics",
  "map-attack": "teamlead",
  "assess-impact": "teamlead",
  "contain-primary": "ops",
  "contain-secondary": "ops",
  "eradicate-root": "ops",
  "verify-recover": "teamlead",
  "document-findings": "tier1",
  status: "tier1",
}

// CSS filter para tinte verde terminal (aplicado a sprites via className)
// Resultado: paleta verde/cyberpunk sin modificar los PNGs originales
export const SOC_SPRITE_FILTER =
  "sepia(30%) hue-rotate(85deg) saturate(1.4) brightness(0.9)"

// Layout JSON path para el SOC room (basado en default-layout-1.json de pixel-agents)
export const SOC_LAYOUT_PATH = "/assets/soc-room/default-layout-1.json"
