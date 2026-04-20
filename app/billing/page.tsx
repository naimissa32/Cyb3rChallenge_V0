"use client"

/**
 * Billing Page — Vercel-inspired plan management.
 *
 * Layout:
 * - Current plan summary (top)
 * - Plan cards (Free / Pro / Team)
 * - Usage summary (bottom)
 *
 * Clean, minimal. 1-click upgrade opens checkout sheet.
 * No backend yet — frontend only.
 */

import { useEffect, useState } from "react"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { PlanCard } from "@/components/billing/plan-card"
import { CheckoutSheet } from "@/components/billing/checkout-sheet"
import type { SubscriptionTier } from "@/types/catalog"

interface SubscriptionUsage {
  generationsUsed: number
  generationsLimit: number
  challengesPlayed: number
  activeDays: number
}

// ─── Plan Definitions ─────────────────────────────────────────────────────────

const PLANS = [
  {
    name: "Free",
    tier: "free" as SubscriptionTier,
    price: "Gratis",
    description: "Para analistas individuales que quieren practicar.",
    features: [
      { text: "Challenges ilimitados del catálogo", included: true },
      { text: "Debrief básico (score + conceptos)", included: true },
      { text: "Feed de noticias de seguridad", included: true },
      { text: "Generación custom con IA", included: false },
      { text: "Skill Profile completo", included: false },
      { text: "Decision Timeline", included: false },
      { text: "Historial completo", included: false },
    ],
  },
  {
    name: "Pro",
    tier: "pro" as SubscriptionTier,
    price: "$9",
    description: "Para profesionales que quieren mejorar sistemáticamente.",
    isPopular: true,
    features: [
      { text: "Challenges ilimitados del catálogo", included: true },
      { text: "15 generaciones custom con IA / mes", included: true },
      { text: "Skill Profile completo (5 dimensiones)", included: true },
      { text: "Decision Timeline detallada", included: true },
      { text: "Recomendaciones para tu infraestructura", included: true },
      { text: "Historial completo", included: true },
      { text: "Compartir challenges por link", included: true },
    ],
  },
  {
    name: "Team",
    tier: "team" as SubscriptionTier,
    price: "$29",
    priceSuffix: "/seat/mes",
    description: "Para equipos de seguridad y CISOs.",
    features: [
      { text: "Todo lo de Pro", included: true },
      { text: "CISO Dashboard con métricas del equipo", included: true },
      { text: "Security Posture Report por challenge", included: true },
      { text: "Mínimo 2 seats, sin límite superior", included: true },
      { text: "30 generaciones / seat / mes", included: true },
      { text: "Asignar challenges al equipo", included: true },
      { text: "Export PDF de reportes", included: true },
    ],
  },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function BillingPage() {
  const [currentTier, setCurrentTier] = useState<SubscriptionTier>("free")
  const [usage, setUsage] = useState<SubscriptionUsage>({ generationsUsed: 0, generationsLimit: 1, challengesPlayed: 0, activeDays: 0 })
  const [checkoutTier, setCheckoutTier] = useState<Exclude<SubscriptionTier, "free"> | null>(null)

  useEffect(() => {
    fetch("/api/billing/subscription")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { data?: { tier: SubscriptionTier; usage: SubscriptionUsage } } | null) => {
        if (json?.data) {
          setCurrentTier(json.data.tier as SubscriptionTier)
          setUsage(json.data.usage)
        }
      })
      .catch(() => {})
  }, [])

  function handleSelectPlan(tier: SubscriptionTier): void {
    if (tier === "free" || tier === currentTier) return
    setCheckoutTier(tier)
  }

  return (
    <div className="min-h-screen bg-[#060608]">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <div className="space-y-8">

          {/* Header */}
          <div className="flex items-center gap-4">
            <Link
              href="/simulation/dashboard"
              className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-white/5 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="font-mono text-2xl font-bold text-white">Billing</h1>
              <p className="mt-1 text-sm text-zinc-500">
                Gestioná tu plan y método de pago.
              </p>
            </div>
          </div>

          {/* Current plan summary */}
          <div className="flex items-center justify-between rounded-lg border border-white/5 bg-[#0d0d0f] p-5">
            <div>
              <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
                Plan actual
              </p>
              <p className="mt-1 font-mono text-lg text-white">
                {currentTier === "free" ? "Free" : currentTier === "pro" ? "Pro" : "Team"}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 font-mono text-sm text-zinc-400">
              {currentTier === "free" ? "Gratis" : currentTier === "pro" ? "$9/mes" : "$29/seat/mes"}
            </div>
          </div>

          {/* Plan cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {PLANS.map((plan) => (
              <PlanCard
                key={plan.tier}
                name={plan.name}
                tier={plan.tier}
                price={plan.price}
                priceSuffix={plan.tier === "team" ? "/seat/mes" : "/mes"}
                description={plan.description}
                features={plan.features}
                isCurrentPlan={currentTier === plan.tier}
                isPopular={plan.isPopular}
                onSelect={handleSelectPlan}
              />
            ))}
          </div>

          {/* Usage section */}
          <div className="rounded-lg border border-white/5 bg-[#0d0d0f] p-5">
            <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
              Uso este mes
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <UsageMetric label="Challenges jugados" value={String(usage.challengesPlayed)} limit="este mes" />
              <UsageMetric label="Generaciones IA" value={String(usage.generationsUsed)} limit={String(usage.generationsLimit)} />
              <UsageMetric label="Días activos" value={String(usage.activeDays)} limit="este mes" />
              <UsageMetric label="Challenges disponibles" value="24+" limit="catálogo" />
            </div>
          </div>

          {/* FAQ */}
          <div className="space-y-4">
            <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
              Preguntas frecuentes
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FaqItem
                question="¿Puedo cancelar en cualquier momento?"
                answer="Sí. La cancelación es inmediata y mantenés acceso hasta el fin del período facturado."
              />
              <FaqItem
                question="¿Qué métodos de pago aceptan?"
                answer="Mercado Pago para Argentina, Brasil y México. Stripe (Visa, Mastercard) para el resto del mundo."
              />
              <FaqItem
                question="¿Qué pasa con mis datos si hago downgrade?"
                answer="Tus sesiones e historial se mantienen. Solo se limita el acceso a features premium."
              />
              <FaqItem
                question="¿El Team Plan incluye generación para todos?"
                answer="Sí. Cada seat del equipo tiene 30 generaciones custom con IA por mes."
              />
            </div>
          </div>

        </div>
      </main>

      {/* Checkout Sheet */}
      {checkoutTier && (
        <CheckoutSheet
          tier={checkoutTier}
          isOpen={true}
          onClose={() => setCheckoutTier(null)}
        />
      )}
    </div>
  )
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function UsageMetric({ label, value, limit }: { label: string; value: string; limit: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-zinc-500">{label}</span>
      <div className="flex items-baseline gap-1">
        <span className="font-mono text-lg text-white">{value}</span>
        <span className="font-mono text-xs text-zinc-600">/ {limit}</span>
      </div>
    </div>
  )
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  return (
    <div className="rounded-lg border border-white/5 bg-[#0d0d0f] p-4">
      <p className="font-mono text-sm text-white">{question}</p>
      <p className="mt-2 text-xs text-zinc-500">{answer}</p>
    </div>
  )
}
