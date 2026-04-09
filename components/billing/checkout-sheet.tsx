"use client"

/**
 * Checkout Sheet — Bottom sheet / modal for payment.
 *
 * Vercel-inspired: minimal, 1-click flow.
 * Shows plan summary + payment method + confirm button.
 * Frontend only — no backend yet.
 */

import { useState, useRef, useEffect } from "react"
import { X, ArrowRight, Loader2, Shield } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { PaymentMethodSelector } from "@/components/billing/payment-method-selector"
import type { PaymentProvider } from "@/components/billing/payment-method-selector"
import type { SubscriptionTier } from "@/types/catalog"

const PLAN_DETAILS: Record<Exclude<SubscriptionTier, "free">, {
  name: string
  price: string
  features: string[]
}> = {
  pro: {
    name: "Pro",
    price: "$9",
    features: [
      "Challenges ilimitados del catálogo",
      "10 generaciones custom con IA / mes",
      "Skill Profile completo",
      "Decision Timeline",
      "Historial completo",
    ],
  },
  team: {
    name: "Team",
    price: "$29",
    features: [
      "Todo lo de Pro",
      "CISO Dashboard",
      "Security Posture Report",
      "Hasta 20 analistas",
      "20 generaciones / analista / mes",
    ],
  },
}

interface CheckoutSheetProps {
  tier: Exclude<SubscriptionTier, "free">
  isOpen: boolean
  onClose: () => void
}

export function CheckoutSheet({ tier, isOpen, onClose }: CheckoutSheetProps): React.ReactElement | null {
  const [provider, setProvider] = useState<PaymentProvider>("mercadopago")
  const [processing, setProcessing] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const plan = PLAN_DETAILS[tier]

  // Detect region from timezone (simple heuristic)
  const detectedRegion = (() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const latamTz = ["America/Argentina", "America/Sao_Paulo", "America/Mexico_City", "America/Bogota", "America/Santiago"]
      return latamTz.some((t) => tz.includes(t.split("/")[1] ?? "")) ? "latam" as const : "global" as const
    } catch {
      return "global" as const
    }
  })()

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function handleConfirm(): void {
    setProcessing(true)
    // TODO: Integrate with Mercado Pago / Stripe backend
    const providerName = provider === "mercadopago" ? "Mercado Pago" : "Stripe"
    timerRef.current = setTimeout(() => {
      setProcessing(false)
      toast.info(`Próximamente: checkout con ${providerName}`)
      onClose()
    }, 1500)
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-lg rounded-t-2xl border border-white/5 bg-[#0a0a0c] p-6 shadow-2xl sm:bottom-auto sm:top-1/2 sm:max-w-md sm:-translate-y-1/2 sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-mono text-lg font-medium text-white">
            Upgrade a {plan.name}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Plan summary */}
        <div className="mb-6 flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] p-4">
          <div>
            <p className="font-mono text-sm text-white">Plan {plan.name}</p>
            <p className="mt-0.5 text-xs text-zinc-500">Facturación mensual</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-2xl font-bold text-white">{plan.price}</p>
            <p className="text-xs text-zinc-500">USD / mes</p>
          </div>
        </div>

        {/* Features */}
        <div className="mb-6 flex flex-col gap-2">
          {plan.features.map((f) => (
            <div key={f} className="flex items-center gap-2 text-xs text-zinc-400">
              <div className="h-1 w-1 rounded-full bg-green-500" />
              {f}
            </div>
          ))}
        </div>

        {/* Payment method */}
        <div className="mb-6">
          <PaymentMethodSelector
            selected={provider}
            onSelect={setProvider}
            detectedRegion={detectedRegion}
          />
        </div>

        {/* Confirm button */}
        <button
          onClick={handleConfirm}
          disabled={processing}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-lg py-3 font-mono text-sm font-medium transition-all duration-200",
            processing
              ? "bg-green-500/50 text-black/50 cursor-wait"
              : "bg-green-500 text-black hover:bg-green-400"
          )}
        >
          {processing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Procesando...
            </>
          ) : (
            <>
              Confirmar {plan.price}/mes
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        {/* Security note */}
        <div className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-zinc-600">
          <Shield className="h-3 w-3" />
          <span>Pago seguro. Cancelá en cualquier momento.</span>
        </div>
      </div>
    </>
  )
}
