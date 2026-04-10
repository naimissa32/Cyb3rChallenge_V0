import Link from "next/link"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface Plan {
  name: string
  price: string
  period?: string
  description: string
  features: string[]
  cta: string
  href: string
  isPopular: boolean
  isExternal: boolean
}

const plans: Plan[] = [
  {
    name: "Free",
    price: "$0",
    description: "Para explorar el catálogo sin compromisos.",
    features: [
      "3 challenges/día del catálogo",
      "Debrief básico",
      "Feed de noticias de amenazas",
    ],
    cta: "Empezar gratis",
    href: "/register",
    isPopular: false,
    isExternal: false,
  },
  {
    name: "Pro",
    price: "$9",
    period: "/mes",
    description: "Para analistas que quieren entrenar con IA.",
    features: [
      "Todo lo de Free",
      "10 generaciones IA/mes",
      "Skill Profile personal",
      "Decision Timeline",
      "Historial completo de partidas",
    ],
    cta: "Comenzar prueba",
    href: "/register",
    isPopular: true,
    isExternal: false,
  },
  {
    name: "Team",
    price: "$29",
    period: "/seat/mes",
    description: "Para equipos de seguridad que escalan.",
    features: [
      "Todo lo de Pro",
      "CISO Dashboard",
      "Security Posture Report",
      "Hasta 20 analistas",
      "Export PDF para auditorías",
    ],
    cta: "Contactar",
    href: "mailto:team@cyb3rchallenge.com",
    isPopular: false,
    isExternal: true,
  },
]

export function PricingSection() {
  return (
    <section id="pricing" className="py-24 border-t border-white/5 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="font-mono text-xs uppercase tracking-wider text-green-500">Precios</span>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tight sm:text-4xl">
            Simple y transparente
          </h2>
          <p className="mt-4 text-sm text-white/50">
            Empezá gratis con el catálogo. Generación IA disponible en planes pagos.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-8 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                "relative rounded-xl border p-8",
                plan.isPopular
                  ? "border-green-500/40 bg-[#141414] shadow-lg shadow-green-500/10"
                  : "border-white/5 bg-[#0d0d0f]"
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
                {plan.isExternal ? (
                  <a
                    href={plan.href}
                    className={cn(
                      "block w-full rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition-colors duration-200",
                      "border border-white/10 bg-transparent text-white/70 hover:border-white/20 hover:text-white"
                    )}
                  >
                    {plan.cta}
                  </a>
                ) : (
                  <Link
                    href={plan.href}
                    className={cn(
                      "block w-full rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition-colors duration-200",
                      plan.isPopular
                        ? "bg-green-500 text-black hover:bg-green-400"
                        : "border border-white/10 bg-transparent text-white/70 hover:border-white/20 hover:text-white"
                    )}
                  >
                    {plan.cta}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
