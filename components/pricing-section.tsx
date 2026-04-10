"use client"

import Link from "next/link"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { useScrollReveal } from "@/hooks/use-scroll-reveal"

interface Plan {
  name: string
  price: string
  period?: string
  description: string
  features: string[]
  cta: string
  href: string
  isPopular: boolean
}

const plans: Plan[] = [
  {
    name: "Free",
    price: "$0",
    description: "Explore the catalog and start practicing today.",
    features: [
      "3 challenges/day from the catalog",
      "Basic debrief",
      "Threat news feed",
    ],
    cta: "Start Free",
    href: "/register",
    isPopular: false,
  },
  {
    name: "Pro",
    price: "$9",
    period: "/mo",
    description: "For practitioners who want to train with AI.",
    features: [
      "Everything in Free",
      "10 AI challenge generations/mo",
      "Personal Skill Profile",
      "Decision Timeline",
      "Full session history",
    ],
    cta: "Get Pro",
    href: "/register",
    isPopular: true,
  },
  {
    name: "Team",
    price: "$29",
    period: "/seat/mo",
    description: "For security teams that train together.",
    features: [
      "Everything in Pro",
      "CISO Dashboard",
      "Security Posture Report",
      "Up to 20 analysts",
      "PDF export for audits",
    ],
    cta: "Get Team",
    href: "/register",
    isPopular: false,
  },
]

export function PricingSection(): React.ReactElement {
  const { ref, isVisible } = useScrollReveal()

  return (
    <section id="pricing" className="py-24 border-t border-white/5 sm:py-32">
      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className={cn(
          "mx-auto max-w-2xl text-center",
          isVisible ? "reveal-visible" : "reveal-hidden"
        )}>
          <span className="font-mono text-xs uppercase tracking-wider text-green-500">Pricing</span>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tight sm:text-4xl">
            Simple and transparent
          </h2>
          <p className="mt-4 text-sm text-white/50">
            Start free with the catalog. AI generation available on paid plans.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-8 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <div
              key={plan.name}
              className={cn(
                "relative rounded-xl border p-8",
                "transition-all duration-300",
                "hover:-translate-y-2 hover:shadow-xl",
                plan.isPopular
                  ? "border-green-500/40 bg-[#141414] shadow-lg shadow-green-500/10 hover:shadow-green-500/20"
                  : "border-white/5 bg-[#0d0d0f] hover:border-white/10 hover:shadow-white/5",
                isVisible ? "reveal-visible" : "reveal-hidden",
                `stagger-${index + 1}`
              )}
            >
              {plan.isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="rounded-full bg-green-500 px-3 py-1 text-xs font-semibold text-black">
                    Popular
                  </span>
                </div>
              )}

              <div className="text-center">
                <h3 className="font-mono text-lg font-semibold">{plan.name}</h3>
                <div className="mt-4 flex items-baseline justify-center gap-1">
                  <span className="font-mono text-4xl font-bold">{plan.price}</span>
                  {plan.period && (
                    <span className="text-sm text-white/40">{plan.period}</span>
                  )}
                </div>
                <p className="mt-2 text-sm text-white/50">{plan.description}</p>
              </div>

              <ul className="mt-8 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                    <span className="text-white/60">{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <Link
                  href={plan.href}
                  className={cn(
                    "block w-full rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition-all duration-200",
                    plan.isPopular
                      ? "bg-green-500 text-black hover:bg-green-400"
                      : "border border-white/10 bg-transparent text-white/70 hover:border-white/20 hover:text-white"
                  )}
                >
                  {plan.cta}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
