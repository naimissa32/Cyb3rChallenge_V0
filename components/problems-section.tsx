"use client"

import { AlertTriangle, Clock, TrendingDown, UserX, ShieldOff } from "lucide-react"

const problems = [
  {
    icon: TrendingDown,
    title: "4.8 million security roles remain unfilled",
    description: "The cybersecurity talent gap keeps growing. Existing teams are stretched thin, handling more threats with fewer people.",
  },
  {
    icon: ShieldOff,
    title: "Traditional training does not stick",
    description: "70% of employees exhibit the same risky behaviors after completing security training. Slides and quizzes do not build real skills.",
  },
  {
    icon: Clock,
    title: "Tabletop exercises are hard to access alone",
    description: "They work — when done well. But they require an expert facilitator, hours of scheduling, and costs that put them out of reach for individual practitioners.",
  },
  {
    icon: UserX,
    title: "You cannot practice IR without a real incident",
    description: "Incident response is a perishable skill. Without regular simulation, the gap between knowing the theory and executing under pressure keeps widening.",
  },
  {
    icon: AlertTriangle,
    title: "Attackers practice every day",
    description: "While you review outdated playbooks, adversaries refine their techniques against real targets. The asymmetry grows with every week you do not train.",
  },
]

export function ProblemsSection() {
  return (
    <section id="problems" className="py-24 sm:py-32 border-y border-border/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl lg:text-center mb-16">
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance mb-4">
            The skills gap is a practice gap
          </h2>
          <p className="text-lg text-muted-foreground">
            Threats evolve constantly. Most security practitioners do not have a reliable way to practice responding to them.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 mt-16">
          {problems.map((problem, index) => (
            <div
              key={index}
              className="relative rounded-lg border border-border/60 bg-card/50 p-6 transition-all hover:border-border hover:bg-card"
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
                <problem.icon className="h-6 w-6 text-destructive" />
              </div>
              <h3 className="font-mono text-lg font-semibold mb-2">{problem.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{problem.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <p className="text-lg font-semibold text-foreground">
            Attackers train every day.
          </p>
          <p className="mt-2 text-muted-foreground">
            You need a way to keep pace — without waiting for the next real incident.
          </p>
        </div>
      </div>
    </section>
  )
}
