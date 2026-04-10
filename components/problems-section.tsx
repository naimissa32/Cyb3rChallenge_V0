"use client"

import { TrendingDown, ShieldOff, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import { useScrollReveal } from "@/hooks/use-scroll-reveal"

const problems = [
  {
    icon: TrendingDown,
    stat: "4.8M",
    title: "Security roles remain unfilled",
    description: "The cybersecurity talent gap keeps growing. Existing teams are stretched thin, handling more threats with fewer people.",
  },
  {
    icon: ShieldOff,
    stat: "70%",
    title: "Traditional training does not stick",
    description: "Most employees exhibit the same risky behaviors after completing security training. Slides and quizzes do not build real skills.",
  },
  {
    icon: Clock,
    stat: "$$$",
    title: "Tabletop exercises do not scale",
    description: "They work — when done well. But they require an expert facilitator, hours of scheduling, and costs that put them out of reach for individuals.",
  },
]

export function ProblemsSection(): React.ReactElement {
  const { ref, isVisible } = useScrollReveal()

  return (
    <section id="problems" className="py-24 sm:py-32">
      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className={cn(
          "mx-auto max-w-2xl lg:text-center mb-16",
          isVisible ? "reveal-visible" : "reveal-hidden"
        )}>
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance mb-4">
            The skills gap is a practice gap
          </h2>
          <p className="text-lg text-muted-foreground">
            Attackers train every day. Most defenders do not have a reliable way to practice.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-3 mt-16">
          {problems.map((problem, index) => (
            <div
              key={index}
              className={cn(
                "relative rounded-lg border border-border/60 bg-card/50 p-8 transition-all duration-300",
                "hover:border-green-500/20 hover:bg-card hover:-translate-y-1 hover:shadow-lg hover:shadow-green-500/5",
                isVisible ? "reveal-visible" : "reveal-hidden",
                `stagger-${index + 1}`
              )}
            >
              <div className="mb-6 flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/5">
                  <problem.icon className="h-5 w-5 text-white/40" />
                </div>
                <span className="font-mono text-2xl font-bold text-green-500">
                  {problem.stat}
                </span>
              </div>
              <h3 className="font-mono text-lg font-semibold mb-3">{problem.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{problem.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
