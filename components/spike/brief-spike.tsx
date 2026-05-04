"use client"

import { useEffect } from "react"

import { useSpikeStore } from "@/lib/spike/spike-store"

export function BriefSpike(): React.ReactElement {
  const scenario = useSpikeStore((s) => s.scenario)
  const loadScenario = useSpikeStore((s) => s.loadScenario)
  const startGame = useSpikeStore((s) => s.startGame)

  useEffect(() => {
    if (!scenario) loadScenario("oauth-abuse")
  }, [scenario, loadScenario])

  if (!scenario) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#060608] text-white/50 font-mono text-xs">
        Cargando scenario...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#060608] text-white">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <div className="font-mono text-[10px] text-green-400 tracking-widest mb-3">
          ◈ CYB3RCHALLENGE · SPIKE · {scenario.id}
        </div>
        <h1 className="font-mono text-3xl font-bold tracking-tight mb-2">{scenario.title}</h1>
        <p className="font-mono text-base text-white/60 mb-8">{scenario.subtitle}</p>

        <div className="border border-white/10 rounded-md bg-[#0a0a0c] p-5 mb-6">
          <div className="font-mono text-[10px] text-green-400 tracking-widest mb-3">BRIEF</div>
          <p className="font-mono text-sm text-white/85 leading-relaxed whitespace-pre-line">
            {scenario.briefNarrative}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-3 mb-6">
          <Stat label="DIFFICULTY" value={scenario.difficulty.toUpperCase()} />
          <Stat label="EST. DURATION" value={`${scenario.estimatedMinutes} min`} />
          <Stat label="CARDS" value={`${scenario.cards.length} en mano`} />
        </div>

        <div className="border border-white/10 rounded-md bg-[#0a0a0c] p-5 mb-8">
          <div className="font-mono text-[10px] text-green-400 tracking-widest mb-3">OBJETIVOS</div>
          <ul className="space-y-2">
            {scenario.objectives.map((o, i) => (
              <li key={i} className="font-mono text-[12px] text-white/75 flex gap-2">
                <span className="text-green-400">{`0${i + 1}`}</span>
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-amber-500/20 rounded-md bg-amber-500/[0.03] p-4 mb-8">
          <div className="font-mono text-[10px] text-amber-400 tracking-widest mb-2">⚐ MECÁNICA NUEVA</div>
          <ul className="font-mono text-[11.5px] text-white/70 space-y-1.5 leading-relaxed">
            <li>· Las cartas tienen <span className="text-amber-300">cargas</span>. No podés ejecutar todo — elegí.</li>
            <li>· El grafo arranca con <span className="text-amber-300">niebla</span>. Solo el foothold es visible. El resto se descubre con evidencia.</li>
            <li>· Cada carta de Investigation devuelve <span className="text-amber-300">artefactos reales</span> (logs, audit events, IoCs). Tenés que leerlos.</li>
            <li>· Lo que el atacante hace se decide tick a tick por una FSM. Si bloqueás un path, busca otro.</li>
            <li>· Cuidado con la <span className="text-red-300">presión social</span> en el chat — el equipo a veces empuja la decisión equivocada.</li>
          </ul>
        </div>

        <button
          onClick={startGame}
          className="font-mono text-sm font-semibold px-6 py-3 rounded-md bg-green-500/15 hover:bg-green-500/25 text-green-300 border border-green-500/40 transition-colors tracking-wide"
        >
          ⚡ INICIAR INCIDENTE
        </button>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <div className="border border-white/10 rounded-md bg-[#0a0a0c] p-3">
      <div className="font-mono text-[9px] text-white/35 tracking-widest mb-1">{label}</div>
      <div className="font-mono text-sm text-white/85">{value}</div>
    </div>
  )
}
