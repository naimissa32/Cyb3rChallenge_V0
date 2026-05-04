"use client"

import { useMemo, useState } from "react"

import { JsonHighlight } from "@/components/spike/json-highlight"
import { cn } from "@/lib/utils"
import { useSpikeStore } from "@/lib/spike/spike-store"
import type { SpikeArtifact, ArtifactSource } from "@/types/spike"

const SOURCE_LABEL: Record<ArtifactSource, string> = {
  "gws.admin.audit": "gws.admin.audit",
  "gws.gmail.api": "gws.gmail.api",
  "gws.drive.api": "gws.drive.api",
  "gws.calendar.api": "gws.calendar.api",
  "threat-intel": "threat-intel",
  "internal.iam": "internal.iam",
}

const SOURCE_TINT: Record<ArtifactSource, string> = {
  "gws.admin.audit": "text-cyan-300/90",
  "gws.gmail.api": "text-violet-300/90",
  "gws.drive.api": "text-violet-300/90",
  "gws.calendar.api": "text-white/50",
  "threat-intel": "text-red-300/90",
  "internal.iam": "text-amber-300/90",
}

export function ArtifactViewer(): React.ReactElement {
  const scenario = useSpikeStore((s) => s.scenario)
  const artifactsByCard = useSpikeStore((s) => s.artifactsByCard)
  const selectedArtifactKey = useSpikeStore((s) => s.selectedArtifactKey)
  const filter = useSpikeStore((s) => s.artifactFilter)
  const search = useSpikeStore((s) => s.artifactSearch)
  const setFilter = useSpikeStore((s) => s.setArtifactFilter)
  const setSearch = useSpikeStore((s) => s.setArtifactSearch)
  const selectArtifactKey = useSpikeStore((s) => s.selectArtifactKey)

  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const surfaceKeys = Object.keys(artifactsByCard)
  const currentKey = selectedArtifactKey ?? surfaceKeys[surfaceKeys.length - 1] ?? null

  const currentArtifacts: SpikeArtifact[] = useMemo(() => {
    if (!scenario || !currentKey) return []
    const ids = artifactsByCard[currentKey] ?? []
    return ids
      .map((id) => scenario.artifacts.find((a) => a.id === id))
      .filter((a): a is SpikeArtifact => a !== undefined)
  }, [scenario, artifactsByCard, currentKey])

  const visible = useMemo(() => {
    return currentArtifacts.filter((a) => {
      if (filter === "signal" && !a.isSignal) return false
      if (filter === "noise" && a.isSignal) return false
      if (search.trim()) {
        const hay = (a.eventName + " " + a.source + " " + JSON.stringify(a.payload)).toLowerCase()
        if (!hay.includes(search.trim().toLowerCase())) return false
      }
      return true
    })
  }, [currentArtifacts, filter, search])

  const toggleExpand = (id: string): void => {
    const next = new Set(expanded)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setExpanded(next)
  }

  const totalSignal = currentArtifacts.filter((a) => a.isSignal).length
  const totalNoise = currentArtifacts.length - totalSignal

  if (!scenario || surfaceKeys.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-white/30 font-mono text-xs">
        <div className="text-center">
          <div className="text-white/50 mb-2">▢ Artifact Corpus</div>
          <div>Apoyá una carta de Investigation sobre un nodo del grafo para traer evidencia.</div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-[#080810] border-l border-white/5">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-white/5 px-3 py-2 flex items-center gap-3 bg-[#0a0a0c]">
        <span className="text-[10px] font-mono text-green-400 tracking-widest">▢ ARTIFACT CORPUS</span>
        <span className="text-[10px] font-mono text-white/30">·</span>
        <span className="text-[10px] font-mono text-white/50">
          {currentArtifacts.length} results · <span className="text-green-400">{totalSignal} signal</span> · <span className="text-white/40">{totalNoise} noise</span>
        </span>
        <div className="ml-auto flex items-center gap-1">
          <FilterPill label="all" active={filter === "all"} onClick={() => setFilter("all")} />
          <FilterPill label="signal" active={filter === "signal"} onClick={() => setFilter("signal")} />
          <FilterPill label="noise" active={filter === "noise"} onClick={() => setFilter("noise")} />
        </div>
      </div>

      {/* Surface tabs */}
      {surfaceKeys.length > 1 && (
        <div className="flex-shrink-0 flex gap-1 px-3 py-1.5 bg-[#0a0a0c] border-b border-white/5 overflow-x-auto">
          {surfaceKeys.map((k) => (
            <button
              key={k}
              onClick={() => selectArtifactKey(k)}
              className={cn(
                "font-mono text-[10px] px-2 py-1 rounded-sm whitespace-nowrap transition-colors",
                k === currentKey
                  ? "bg-green-500/10 text-green-400 border border-green-500/30"
                  : "text-white/30 hover:text-white/60 border border-transparent"
              )}
            >
              {prettySurfaceKey(k)}
            </button>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="flex-shrink-0 px-3 py-2 bg-[#080810] border-b border-white/5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="filter results (ip, client_id, scope...)"
          className="w-full bg-[#060608] border border-white/10 rounded-sm px-2 py-1 font-mono text-[11px] text-white/80 placeholder:text-white/25 focus:border-green-500/40 focus:outline-none focus:ring-1 focus:ring-green-500/20"
        />
      </div>

      {/* Result list */}
      <div className="flex-1 overflow-y-auto">
        {visible.length === 0 && (
          <div className="p-6 text-center font-mono text-[11px] text-white/30">
            No artifacts match the current filter.
          </div>
        )}
        {visible.map((art) => (
          <ArtifactRow
            key={art.id}
            artifact={art}
            expanded={expanded.has(art.id)}
            onToggle={() => toggleExpand(art.id)}
          />
        ))}
      </div>
    </div>
  )
}

function FilterPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }): React.ReactElement {
  return (
    <button
      onClick={onClick}
      className={cn(
        "font-mono text-[10px] uppercase tracking-wider px-2 py-1 rounded-sm border transition-colors",
        active
          ? "border-green-500/40 text-green-400 bg-green-500/10"
          : "border-white/10 text-white/40 hover:text-white/70 hover:border-white/20"
      )}
    >
      {label}
    </button>
  )
}

function ArtifactRow({
  artifact,
  expanded,
  onToggle,
}: {
  artifact: SpikeArtifact
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  const flagsList = artifact.flags ?? []
  const unlocks = artifact.unlocks ?? []
  return (
    <div className={cn("border-b border-white/5", artifact.isSignal ? "bg-[#080810]" : "bg-[#060608]")}>
      <button
        onClick={onToggle}
        className="w-full text-left px-3 py-2 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="text-white/30 w-3">{expanded ? "▾" : "▸"}</span>
          <span className="text-white/40 tabular-nums w-[160px] truncate">{formatTime(artifact.timestamp)}</span>
          <span className={cn("w-[140px] truncate", SOURCE_TINT[artifact.source])}>
            {SOURCE_LABEL[artifact.source]}
          </span>
          <span className="text-white/70 truncate flex-1">{artifact.eventName}</span>
          {artifact.isSignal ? (
            <span className="text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded-sm bg-green-500/15 text-green-400 border border-green-500/30">
              SIGNAL
            </span>
          ) : (
            <span className="text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded-sm bg-white/5 text-white/40 border border-white/10">
              noise
            </span>
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-3 pb-3">
          {flagsList.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {flagsList.map((f) => (
                <span
                  key={f}
                  className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm bg-amber-500/10 text-amber-300 border border-amber-500/30"
                >
                  ⚐ {f}
                </span>
              ))}
            </div>
          )}
          <div className="rounded-sm bg-[#060608] border border-white/5 p-2 mb-2">
            <JsonHighlight value={artifact.payload} />
          </div>
          {unlocks.length > 0 && (
            <div className="border border-green-500/20 rounded-sm p-2 bg-green-500/[0.03]">
              <div className="text-[9px] uppercase tracking-widest text-green-400 mb-1">unlocks</div>
              <div className="flex flex-col gap-1">
                {unlocks.map((u, i) => (
                  <div key={i} className="font-mono text-[10px] text-white/70">
                    <span className="text-green-400">→</span>{" "}
                    <span className="text-cyan-300">{u.cardId}</span>
                    <span className="text-white/40">({u.paramKey}=</span>
                    <span className="text-amber-300">"{u.paramValue}"</span>
                    <span className="text-white/40">)</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {artifact.ttpReference && (
            <div className="mt-2 font-mono text-[10px] text-white/40">
              MITRE ATT&CK: <span className="text-amber-300">{artifact.ttpReference}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function formatTime(iso: string): string {
  return iso.replace("T", " ").replace("Z", "")
}

function prettySurfaceKey(key: string): string {
  const [card, node, edge] = key.split("::")
  if (edge && edge !== "_") return `${card} → ${edge}`
  if (node && node !== "_") return `${card} → ${node}`
  return card ?? key
}
