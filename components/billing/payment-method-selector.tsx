"use client"

import { cn } from "@/lib/utils"
import { CreditCard } from "lucide-react"

export type PaymentProvider = "mercadopago" | "stripe"

interface PaymentMethodSelectorProps {
  selected: PaymentProvider
  onSelect: (provider: PaymentProvider) => void
  detectedRegion: "latam" | "global"
}

export function PaymentMethodSelector({
  selected,
  onSelect,
  detectedRegion,
}: PaymentMethodSelectorProps) {
  return (
    <div className="flex flex-col gap-3">
      <p className="font-mono text-[10px] tracking-[3px] uppercase text-zinc-600">
        Método de pago
      </p>

      <div className="grid grid-cols-2 gap-3">
        {/* Mercado Pago */}
        <button
          onClick={() => onSelect("mercadopago")}
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border p-4 transition-all duration-200",
            selected === "mercadopago"
              ? "border-green-500 bg-green-500/5"
              : "border-white/5 bg-[#0d0d0f] hover:border-white/10"
          )}
        >
          <div className="flex h-8 items-center">
            <span className="font-mono text-sm font-medium text-sky-400">Mercado Pago</span>
          </div>
          <span className="text-[10px] text-zinc-500">Argentina, Brasil, México</span>
          {detectedRegion === "latam" && (
            <span className="rounded bg-green-500/10 px-2 py-0.5 font-mono text-[9px] text-green-400">
              Recomendado
            </span>
          )}
        </button>

        {/* Stripe */}
        <button
          onClick={() => onSelect("stripe")}
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border p-4 transition-all duration-200",
            selected === "stripe"
              ? "border-green-500 bg-green-500/5"
              : "border-white/5 bg-[#0d0d0f] hover:border-white/10"
          )}
        >
          <div className="flex h-8 items-center">
            <CreditCard className="mr-2 h-4 w-4 text-purple-400" />
            <span className="font-mono text-sm font-medium text-purple-400">Stripe</span>
          </div>
          <span className="text-[10px] text-zinc-500">Visa, Mastercard, global</span>
          {detectedRegion === "global" && (
            <span className="rounded bg-green-500/10 px-2 py-0.5 font-mono text-[9px] text-green-400">
              Recomendado
            </span>
          )}
        </button>
      </div>
    </div>
  )
}
