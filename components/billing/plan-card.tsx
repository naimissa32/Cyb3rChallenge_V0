"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SubscriptionTier } from "@/types/catalog"

interface PlanFeature {
  text: string
  included: boolean
}

interface PlanCardProps {
  name: string
  tier: SubscriptionTier
  price: string
  priceSuffix?: string
  description: string
  features: PlanFeature[]
  isCurrentPlan: boolean
  isPopular?: boolean
  onSelect: (tier: SubscriptionTier) => void
}

export function PlanCard({
  name,
  tier,
  price,
  priceSuffix = "/mes",
  description,
  features,
  isCurrentPlan,
  isPopular,
  onSelect,
}: PlanCardProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-lg border p-6 transition-all duration-200",
        isPopular
          ? "border-green-500/40 bg-green-500/[0.03]"
          : "border-white/5 bg-[#0d0d0f]",
        !isCurrentPlan && "hover:border-green-500/20"
      )}
    >
      {/* Popular badge */}
      {isPopular && (
        <div className="absolute -top-3 left-4">
          <span className="rounded-full bg-green-500 px-3 py-0.5 font-mono text-[10px] font-medium text-black">
            Popular
          </span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-2">
        <h3 className="font-mono text-lg font-medium text-white">{name}</h3>
        <div className="flex items-baseline gap-1">
          <span className="font-mono text-3xl font-bold text-white">{price}</span>
          {price !== "Gratis" && (
            <span className="font-mono text-sm text-zinc-500">{priceSuffix}</span>
          )}
        </div>
        <p className="text-sm text-zinc-500">{description}</p>
      </div>

      {/* CTA */}
      <div className="mt-6">
        {isCurrentPlan ? (
          <div className="flex items-center justify-center rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 font-mono text-sm text-zinc-400">
            Plan actual
          </div>
        ) : (
          <button
            onClick={() => onSelect(tier)}
            className={cn(
              "w-full rounded-lg px-4 py-2.5 font-mono text-sm font-medium transition-all duration-200",
              isPopular
                ? "bg-green-500 text-black hover:bg-green-400"
                : "border border-white/10 bg-white/5 text-white hover:border-green-500/30 hover:bg-green-500/10 hover:text-green-400"
            )}
          >
            {tier === "free" ? "Downgrade" : "Upgrade"}
          </button>
        )}
      </div>

      {/* Features */}
      <div className="mt-6 flex flex-col gap-3 border-t border-white/5 pt-6">
        {features.map((feature) => (
          <div key={feature.text} className="flex items-start gap-2.5">
            <Check
              className={cn(
                "mt-0.5 h-3.5 w-3.5 flex-shrink-0",
                feature.included ? "text-green-500" : "text-zinc-700"
              )}
            />
            <span
              className={cn(
                "text-sm",
                feature.included ? "text-zinc-300" : "text-zinc-600"
              )}
            >
              {feature.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
