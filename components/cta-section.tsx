"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useScrollReveal } from "@/hooks/use-scroll-reveal"
import { cn } from "@/lib/utils"

export function CTASection(): React.ReactElement {
  const { ref, isVisible } = useScrollReveal()

  return (
    <section ref={ref} className="relative overflow-hidden border-t border-white/5 py-24 sm:py-32">
      {/* Pulsing green radial glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[600px] h-[600px] rounded-full bg-green-500 animate-green-pulse blur-[120px]" />
      </div>

      {/* Grid perspective floor */}
      <div className="absolute inset-0 flex items-end justify-center overflow-hidden">
        <div
          className="w-[200%] h-[70%] origin-bottom"
          style={{
            background: `
              linear-gradient(to right, #3a3a3a 2px, transparent 2px),
              linear-gradient(to bottom, #3a3a3a 2px, transparent 2px)
            `,
            backgroundSize: "4rem 4rem",
            transform: "perspective(500px) rotateX(60deg)",
            maskImage: "linear-gradient(to top, black 0%, black 50%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to top, black 0%, black 50%, transparent 100%)",
          }}
        />
      </div>

      <div className={cn(
        "relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8",
        isVisible ? "reveal-visible" : "reveal-hidden"
      )}>
        <div className="mx-auto max-w-xl text-center">
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to practice?
          </h2>
          <p className="mt-4 text-white/50">
            Free challenges. No credit card. No time limit.
          </p>
          <div className="mt-8">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-500 px-8 py-3.5 text-sm font-semibold text-black transition-all duration-200 hover:bg-green-400 hover:shadow-lg hover:shadow-green-500/20"
            >
              Start Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
