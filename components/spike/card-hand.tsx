"use client"

import { useState } from "react"

import { cn } from "@/lib/utils"
import { useSpikeStore } from "@/lib/spike/spike-store"
import type { SpikeCard, SpikeCardFamily, SpikeCardId } from "@/types/spike"

const FAMILY_TINT: Record<SpikeCardFamily, { border: string; text: string; bg: string; label: string }> = {
  investigation: { border: "border-cyan-500/30", text: "text-cyan-300", bg: "bg-cyan-500/[0.04]", label: "INVESTIGATION" },
  containment: { border: "border-blue-500/30", text: "text-blue-300", bg: "bg-blue-500/[0.04]", label: "CONTAINMENT" },
  override: { border: "border-red-500/30", text: "text-red-300", bg: "bg-red-500/[0.04]", label: "HARD OVERRIDE" },
  closing: { border: "border-green-500/30", text: "text-green-300", bg: "bg-green-500/[0.04]", label: "CLOSING" },
}

export function CardHand(): React.ReactElement {
  const cards = useSpikeStore((s) => s.cards)
  const selectedCardId = useSpikeStore((s) => s.selectedCardId)
  const selectCard = useSpikeStore((s) => s.selectCard)
  const elapsedSeconds = useSpikeStore((s) => s.elapsedSeconds)
  const cardUnlocks = useSpikeStore((s) => s.cardUnlocks)
  const playCard = useSpikeStore((s) => s.playCard)
  const suggestedCardId = useSpikeStore((s) => s.suggestion.cardId)

  const [showUnlocks, setShowUnlocks] = useState<string | null>(null)

  return (
    <div className="flex-shrink-0 border-t border-white/5 bg-[#060608]">
      <div className="px-3 py-1.5 flex items-center gap-2 border-b border-white/5 bg-[#0a0a0c]">
        <span className="font-mono text-[10px] text-green-400 tracking-widest">▣ HAND</span>
        <span className="font-mono text-[10px] text-white/30">·</span>
        <span className="font-mono text-[10px] text-white/55">
          {selectedCardId ? (
            <>
              <span className="text-green-300">{selectedCardId}</span> seleccionada — clicá el nodo marcado{" "}
              <span className="text-green-300 font-semibold">▶ APOYÁ ACÁ</span>
              {" "}(o cualquier nodo con outline verde dasheado)
            </>
          ) : (
            <>1. Clicá una carta · 2. Apoyala sobre un nodo o edge del grafo</>
          )}
        </span>
      </div>

      <div className="px-3 py-3 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {cards.map((card) => (
          <CardTile
            key={card.id}
            card={card}
            selected={card.id === selectedCardId}
            suggested={card.id === suggestedCardId}
            elapsedSeconds={elapsedSeconds}
            unlockCount={cardUnlocks.filter((u) => u.cardId === card.id && !u.consumed).length}
            onSelect={() => {
              if (card.id === "query-threat-intel" || card.id === "analyze-indicators" || card.id === "document-findings") {
                // Global cards: open inline picker
                setShowUnlocks(showUnlocks === card.id ? null : card.id)
                selectCard(card.id)
              } else {
                selectCard(card.id === selectedCardId ? null : card.id)
                setShowUnlocks(null)
              }
            }}
          />
        ))}
      </div>

      {showUnlocks && (
        <GlobalCardPicker
          cardId={showUnlocks}
          onClose={() => {
            setShowUnlocks(null)
            selectCard(null)
          }}
          onPlay={(unlock) => {
            const card = cards.find((c) => c.id === showUnlocks)
            if (!card) return
            if (card.id === "document-findings") {
              playCard(card.id, {})
            } else if (card.id === "analyze-indicators") {
              playCard(card.id, {})
            } else if (card.id === "query-threat-intel" && unlock) {
              const node = unlock.paramKey === "ip" ? "n-attacker" : "n-oauth-app"
              playCard(card.id, {
                nodeId: node,
                unlock: { key: unlock.paramKey, value: unlock.paramValue, hint: unlock.hint },
              })
            }
            setShowUnlocks(null)
          }}
        />
      )}
    </div>
  )
}

function CardTile({
  card,
  selected,
  suggested,
  elapsedSeconds,
  unlockCount,
  onSelect,
}: {
  card: SpikeCard
  selected: boolean
  suggested: boolean
  elapsedSeconds: number
  unlockCount: number
  onSelect: () => void
}): React.ReactElement {
  const tint = FAMILY_TINT[card.family]
  const onCooldown = card.cooldownUntil > elapsedSeconds
  const cooldownLeft = onCooldown ? card.cooldownUntil - elapsedSeconds : 0
  const exhausted = card.charges === 0
  const disabled = exhausted || onCooldown
  const showSuggestion = suggested && !selected && !disabled

  return (
    <button
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        "relative text-left rounded-md border p-2.5 transition-all duration-150 group",
        tint.border,
        tint.bg,
        selected && "ring-1 ring-green-500/60 shadow-[0_0_20px_rgba(34,197,94,0.15)] -translate-y-0.5",
        showSuggestion && "ring-1 ring-green-500/45 spike-card-pulse",
        !disabled && "hover:border-white/30 hover:-translate-y-0.5",
        disabled && "opacity-40 cursor-not-allowed",
      )}
    >
      {showSuggestion && (
        <span className="absolute -top-1.5 left-2 font-mono text-[8.5px] uppercase tracking-widest px-1.5 py-0.5 rounded-sm bg-green-500/15 text-green-300 border border-green-500/40 leading-none">
          ▶ próximo paso
        </span>
      )}
      <div className="flex items-center justify-between mb-1.5">
        <span className={cn("font-mono text-[8.5px] tracking-widest", tint.text)}>
          {tint.label}
        </span>
        <span className="font-mono text-[10px] text-white/50 tabular-nums">
          {card.charges < 0 ? "∞" : `${card.charges}/${card.initialCharges}`}
        </span>
      </div>
      <div className="font-mono text-[12px] text-white/90 font-semibold truncate mb-1">
        {card.label}
      </div>
      <div className="font-mono text-[9.5px] text-white/45 leading-tight line-clamp-2 min-h-[24px]">
        {card.description}
      </div>
      {unlockCount > 0 && (
        <div className="absolute top-1.5 right-1.5 font-mono text-[8px] text-amber-400 bg-amber-500/15 border border-amber-500/30 rounded-sm px-1 py-0.5 leading-none">
          {unlockCount}↓
        </div>
      )}
      {onCooldown && (
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/5 overflow-hidden rounded-b-md">
          <div
            className="h-full bg-amber-400/60"
            style={{ width: `${(1 - cooldownLeft / card.cooldownSeconds) * 100}%` }}
          />
        </div>
      )}
      <style>{`
        @keyframes spikeCardPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0); }
          50%      { box-shadow: 0 0 22px 0 rgba(34,197,94,0.35); }
        }
        .spike-card-pulse { animation: spikeCardPulse 2.4s ease-in-out infinite; }
      `}</style>
    </button>
  )
}

function GlobalCardPicker({
  cardId,
  onClose,
  onPlay,
}: {
  cardId: string
  onClose: () => void
  onPlay: (unlock?: { cardId: string; paramKey: string; paramValue: string; hint: string }) => void
}): React.ReactElement {
  const cardUnlocks = useSpikeStore((s) => s.cardUnlocks)
  const unlocks = cardUnlocks.filter((u) => u.cardId === cardId && !u.consumed)

  if (cardId === "query-threat-intel") {
    return (
      <div className="border-t border-white/5 bg-[#0a0a0c] px-3 py-2">
        <div className="flex items-center gap-2 mb-2">
          <span className="font-mono text-[10px] text-green-400 tracking-widest">QUERY THREAT INTEL</span>
          <span className="font-mono text-[10px] text-white/30">→</span>
          <span className="font-mono text-[10px] text-white/40">
            elegí un IoC destrabado por evidencia
          </span>
          <button onClick={onClose} className="ml-auto font-mono text-[10px] text-white/40 hover:text-white/70">cancelar</button>
        </div>
        {unlocks.length === 0 ? (
          <div className="font-mono text-[10px] text-white/40 italic">
            Sin IoCs destrabados. Necesitás recolectar evidencia primero (collect-evidence sobre la app maliciosa o el usuario).
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {unlocks.map((u, i) => (
              <button
                key={i}
                onClick={() => onPlay(u)}
                className="font-mono text-[11px] px-2 py-1 rounded-sm bg-green-500/10 hover:bg-green-500/20 text-green-300 border border-green-500/30 transition-colors"
              >
                {u.hint}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (cardId === "analyze-indicators" || cardId === "document-findings") {
    return (
      <div className="border-t border-white/5 bg-[#0a0a0c] px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-green-400 tracking-widest">
            {cardId === "analyze-indicators" ? "ANALYZE INDICATORS" : "DOCUMENT FINDINGS"}
          </span>
          <span className="font-mono text-[10px] text-white/30">·</span>
          <span className="font-mono text-[10px] text-white/40">
            {cardId === "analyze-indicators"
              ? "consolida IoCs ya observados — sin target específico"
              : "cierra el incidente con la evidencia preservada"}
          </span>
          <button
            onClick={() => onPlay()}
            className="ml-auto font-mono text-[11px] px-2 py-1 rounded-sm bg-green-500/15 hover:bg-green-500/25 text-green-300 border border-green-500/40 transition-colors"
          >
            ejecutar
          </button>
          <button onClick={onClose} className="font-mono text-[10px] text-white/40 hover:text-white/70">cancelar</button>
        </div>
      </div>
    )
  }

  return <></>
}
