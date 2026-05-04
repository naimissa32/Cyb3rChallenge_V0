"use client"

import { cn } from "@/lib/utils"
import { useSpikeStore } from "@/lib/spike/spike-store"
import type { SpikeOutcome } from "@/types/spike"

const OUTCOME_META: Record<SpikeOutcome, { label: string; tint: string; description: string }> = {
  perfect: {
    label: "Perfect Containment",
    tint: "text-green-300",
    description: "Bloqueaste todos los paths antes de Phase 4 con evidencia preservada y sin caer en trampas.",
  },
  standard: {
    label: "Standard Containment",
    tint: "text-green-400",
    description: "Atacante contenido con impacto menor aceptable.",
  },
  "forensic-win": {
    label: "Forensic Win",
    tint: "text-amber-300",
    description: "No alcanzaste containment óptimo, pero tu evidencia permite RCA accionable.",
  },
  collateral: {
    label: "Containment con Daño Colateral",
    tint: "text-amber-400",
    description: "Cortaste la amenaza pero pagaste con downtime, pérdida de evidencia o ruido operacional.",
  },
  breach: {
    label: "Breach",
    tint: "text-red-400",
    description: "El atacante alcanzó su objetivo. Hay datos comprometidos.",
  },
  "in-progress": {
    label: "In Progress",
    tint: "text-white/50",
    description: "Incidente sin cerrar.",
  },
}

export function DebriefSpike(): React.ReactElement {
  const scenario = useSpikeStore((s) => s.scenario)
  const log = useSpikeStore((s) => s.log)
  const outcome = useSpikeStore((s) => s.outcome)
  const score = useSpikeStore((s) => s.score)
  const elapsedSeconds = useSpikeStore((s) => s.elapsedSeconds)
  const unlockedArtifactIds = useSpikeStore((s) => s.unlockedArtifactIds)
  const reset = useSpikeStore((s) => s.reset)

  if (!scenario) return <div className="p-8 text-white/40 font-mono text-xs">Sin escenario.</div>

  const meta = OUTCOME_META[outcome]
  const trapsTriggered = log.filter((l) => l.trapTriggered !== null)
  const optimal = scenario.optimalSequence
  const totalSignal = scenario.artifacts.filter((a) => a.isSignal).length
  const seenSignal = scenario.artifacts.filter((a) => a.isSignal && unlockedArtifactIds.includes(a.id)).length
  const missedSignal = scenario.artifacts.filter((a) => a.isSignal && !unlockedArtifactIds.includes(a.id))

  return (
    <div className="min-h-screen bg-[#060608] text-white">
      <div className="max-w-5xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-12">
          <div className="font-mono text-[10px] text-green-400 tracking-widest mb-3">DEBRIEF · {scenario.id}</div>
          <h1 className={cn("font-mono text-3xl font-bold tracking-tight mb-2", meta.tint)}>
            {meta.label}
          </h1>
          <p className="font-mono text-sm text-white/60 max-w-2xl">{meta.description}</p>
          <div className="mt-6 flex gap-8 font-mono text-xs">
            <div>
              <div className="text-white/35 tracking-widest mb-1">SCORE</div>
              <div className="text-2xl text-green-400 font-bold tabular-nums">{score}</div>
            </div>
            <div>
              <div className="text-white/35 tracking-widest mb-1">TIME</div>
              <div className="text-2xl text-white/85 font-bold tabular-nums">{formatTime(elapsedSeconds)}</div>
            </div>
            <div>
              <div className="text-white/35 tracking-widest mb-1">SIGNAL FOUND</div>
              <div className="text-2xl text-amber-300 font-bold tabular-nums">
                {seenSignal}/{totalSignal}
              </div>
            </div>
            <div>
              <div className="text-white/35 tracking-widest mb-1">TRAPS TRIGGERED</div>
              <div className={cn("text-2xl font-bold tabular-nums", trapsTriggered.length > 0 ? "text-red-400" : "text-white/85")}>
                {trapsTriggered.length}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Timeline vs Optimal */}
        <Section title="2 · Tu timeline vs la óptima">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <div className="font-mono text-[10px] text-white/40 tracking-widest mb-2">TU SECUENCIA</div>
              <ol className="space-y-1.5">
                {log.map((l, i) => (
                  <li
                    key={l.id}
                    className={cn(
                      "font-mono text-[11px] flex items-center gap-2",
                      l.quality === "trap" && "text-red-300",
                      l.quality === "optimal" && "text-green-300",
                      l.quality === "acceptable" && "text-white/70",
                      l.quality === "premature" && "text-amber-300"
                    )}
                  >
                    <span className="text-white/30 tabular-nums w-6">{i + 1}.</span>
                    <span className="text-white/30 tabular-nums w-12">{formatTime(l.timestamp)}</span>
                    <span className="flex-1">{l.cardId}{l.targetId ? ` → ${l.targetId}` : ""}</span>
                    <span className="text-[9px] uppercase tracking-widest">{l.quality}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <div className="font-mono text-[10px] text-white/40 tracking-widest mb-2">SECUENCIA ÓPTIMA</div>
              <ol className="space-y-1.5">
                {optimal.map((c, i) => (
                  <li key={i} className="font-mono text-[11px] text-green-300/80 flex items-center gap-2">
                    <span className="text-white/30 tabular-nums w-6">{i + 1}.</span>
                    <span className="flex-1">{c}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Section>

        {/* Section 3: Trampas */}
        <Section title="3 · Trampas activadas">
          {trapsTriggered.length === 0 ? (
            <div className="font-mono text-sm text-green-300">Ninguna trampa activada. Disciplina operacional intacta.</div>
          ) : (
            <div className="space-y-4">
              {trapsTriggered.map((l) => {
                const trap = scenario.traps.find((t) => t.id === l.trapTriggered)
                if (!trap) return null
                return (
                  <div key={l.id} className="border border-red-500/30 rounded-md p-4 bg-red-500/[0.03]">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-red-400 px-2 py-0.5 border border-red-500/30 rounded-sm">
                        {trap.id} · {trap.mode}
                      </span>
                      <span className="font-mono text-sm text-white/85 font-semibold">{trap.name}</span>
                    </div>
                    <div className="font-mono text-xs text-white/50 mb-2">
                      Sesgo: <span className="text-amber-300">{trap.cognitiveBias}</span>
                    </div>
                    <p className="font-mono text-[12px] text-white/75 leading-relaxed">{trap.debriefExplanation}</p>
                  </div>
                )
              })}
            </div>
          )}
        </Section>

        {/* Section 4: Real-world anchor */}
        <Section title="4 · El caso real detrás del scenario">
          <div className="border border-white/10 rounded-md p-5 bg-[#0a0a0c]">
            <div className="font-mono text-[10px] text-white/40 tracking-widest mb-3">
              {scenario.realWorldAnchor.initialVector.ttpId} · {scenario.realWorldAnchor.threatActor.name}
            </div>
            <p className="font-mono text-[12.5px] text-white/80 leading-relaxed mb-4">
              {scenario.realWorldAnchor.realIncident.summary}
            </p>
            <div className="grid grid-cols-2 gap-4 font-mono text-[11px]">
              <div>
                <div className="text-white/30 tracking-widest mb-1">TIME TO DETECT (real)</div>
                <div className="text-amber-300">{scenario.realWorldAnchor.realIncident.timeToDetect}</div>
              </div>
              <div>
                <div className="text-white/30 tracking-widest mb-1">TU TIEMPO</div>
                <div className="text-green-300">{formatTime(elapsedSeconds)}</div>
              </div>
              <div className="col-span-2">
                <div className="text-white/30 tracking-widest mb-1">FINAL IMPACT (real)</div>
                <div className="text-white/70">{scenario.realWorldAnchor.realIncident.finalImpact}</div>
              </div>
              <div className="col-span-2">
                <a
                  href={scenario.realWorldAnchor.realIncident.referenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-green-400 hover:text-green-300 underline underline-offset-4"
                >
                  Ver referencia pública →
                </a>
              </div>
            </div>
          </div>
        </Section>

        {/* Section 5: Lecciones */}
        <Section title="5 · Lecciones de esta partida">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="border border-white/10 rounded-md p-4 bg-[#0a0a0c]">
              <div className="font-mono text-[10px] text-green-400 tracking-widest mb-2">CONTROL APLICABLE</div>
              <p className="font-mono text-[12px] text-white/80">{scenario.realWorldAnchor.lesson.primaryControl}</p>
            </div>
            <div className="border border-white/10 rounded-md p-4 bg-[#0a0a0c]">
              <div className="font-mono text-[10px] text-amber-400 tracking-widest mb-2">DECISIÓN CRÍTICA</div>
              <p className="font-mono text-[12px] text-white/80">{scenario.realWorldAnchor.lesson.keyDecisionPoint}</p>
            </div>
            <div className="border border-white/10 rounded-md p-4 bg-[#0a0a0c] md:col-span-2">
              <div className="font-mono text-[10px] text-red-400 tracking-widest mb-2">ERROR COMÚN</div>
              <p className="font-mono text-[12px] text-white/80">{scenario.realWorldAnchor.lesson.commonMistake}</p>
            </div>
          </div>

          {missedSignal.length > 0 && (
            <div className="mt-6">
              <div className="font-mono text-[10px] text-white/40 tracking-widest mb-3">
                EVIDENCIA QUE NO LLEGASTE A VER ({missedSignal.length})
              </div>
              <div className="space-y-2">
                {missedSignal.map((a) => (
                  <div key={a.id} className="border border-white/10 rounded-sm p-3 bg-[#0a0a0c]">
                    <div className="font-mono text-[11px] text-white/85 mb-1">
                      <span className="text-cyan-300">{a.source}</span>
                      <span className="text-white/30"> · </span>
                      {a.eventName}
                    </div>
                    <div className="font-mono text-[11px] text-white/55 leading-relaxed">{a.explanation}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Section>

        <div className="flex gap-3 mt-8">
          <button
            onClick={() => {
              reset()
              if (typeof window !== "undefined") window.location.reload()
            }}
            className="font-mono text-xs px-4 py-2 rounded-md bg-green-500/10 hover:bg-green-500/20 text-green-300 border border-green-500/30 transition-colors"
          >
            jugar de nuevo
          </button>
          <a
            href="/simulation/dashboard"
            className="font-mono text-xs px-4 py-2 rounded-md text-white/50 hover:text-white/80 border border-white/10 hover:border-white/20 transition-colors"
          >
            volver al dashboard
          </a>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }): React.ReactElement {
  return (
    <section className="mb-10">
      <h2 className="font-mono text-sm text-white/85 font-semibold mb-4 pb-2 border-b border-white/10 tracking-wide">
        {title}
      </h2>
      {children}
    </section>
  )
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}
