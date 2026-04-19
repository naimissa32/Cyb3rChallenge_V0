"use client"

import {
  Target,
  MessageSquare,
  Terminal,
  BarChart3,
  Sparkles,
  FileSearch,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useScrollReveal } from "@/hooks/use-scroll-reveal"

const features = [
  {
    icon: Target,
    title: "Scenarios built on real-world threats",
    description: "Every challenge draws from real incidents, active attack patterns, and documented techniques — not invented exercises.",
  },
  {
    icon: MessageSquare,
    title: "Interactive Security Lead",
    description: "Receive alerts and situational updates in real time from a virtual Security Lead, just like a real incident.",
  },
  {
    icon: Terminal,
    title: "No infrastructure required",
    description: "No VMs, no labs, no setup. Open a challenge and start practicing in seconds from any device.",
  },
  {
    icon: BarChart3,
    title: "Skill Profile across 5 dimensions",
    description: "After each simulation, see your detailed debrief and track growth across detection, containment, analysis, communication, and recovery.",
  },
  {
    icon: FileSearch,
    title: "Decision Timeline",
    description: "Review every decision you made, its actual impact, and what you could have done differently.",
  },
  {
    icon: Sparkles,
    title: "AI challenge generation",
    description: "Generate custom challenges in seconds using AI — tailored to specific threats, difficulty levels, and focus areas.",
    badge: "Pro",
  },
]

export function FeaturesSection(): React.ReactElement {
  const { ref, isVisible } = useScrollReveal()

  return (
    <section id="features" className="py-24 sm:py-32 bg-card/30">
      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className={cn(
          "mx-auto max-w-2xl lg:text-center mb-16",
          isVisible ? "reveal-visible" : "reveal-hidden"
        )}>
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance mb-4">
            Everything you need to sharpen your IR skills
          </h2>
          <p className="text-lg text-muted-foreground">
            Realistic simulations, actionable feedback, and skill tracking — so your practice translates to real-world readiness.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={index}
              className={cn(
                "group relative rounded-xl border border-border/60 bg-background/50 p-8",
                "transition-all duration-300",
                "hover:border-green-500/20 hover:bg-background hover:-translate-y-1",
                "hover:shadow-lg hover:shadow-green-500/5",
                isVisible ? "reveal-visible" : "reveal-hidden",
                `stagger-${index + 1}`
              )}
            >
              <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-white/5 transition-colors duration-300 group-hover:bg-green-500/10">
                <feature.icon className="h-5 w-5 text-white/50 transition-colors duration-300 group-hover:text-green-500" />
              </div>
              <div className="flex items-center gap-2 mb-3">
                <h3 className="font-mono text-base font-semibold">{feature.title}</h3>
                {"badge" in feature && feature.badge && (
                  <span className="rounded-full bg-green-500/10 px-2 py-0.5 text-[10px] font-mono font-semibold text-green-500 uppercase tracking-wider">
                    {feature.badge}
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
