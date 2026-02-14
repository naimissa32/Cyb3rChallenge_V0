"use client"

import { AlertTriangle, Clock, TrendingDown, Users, ShieldOff } from "lucide-react"

const problems = [
  {
    icon: TrendingDown,
    title: "Threats evolve every day. Teams don't.",
    description: "New vulnerabilities emerge weekly, but traditional training methods remain static and outdated.",
  },
  {
    icon: Clock,
    title: "Teams are slow to prepare",
    description: "By the time your team learns about a threat, attackers have already moved on to new techniques.",
  },
  {
    icon: Users,
    title: "Bored and disengaged",
    description: "Generic quizzes and presentations fail to capture attention or simulate real-world pressure.",
  },
  {
    icon: ShieldOff,
    title: "Training doesn't reflect reality",
    description: "Traditional methods don't simulate the urgency, context, or decision-making pressure of real incidents.",
  },
  {
    icon: AlertTriangle,
    title: "Attackers train every day",
    description: "While your team struggles with outdated content, attackers continuously practice and evolve their tactics.",
  },
]

export function ProblemsSection() {
  return (
    <section id="problems" className="py-24 sm:py-32 border-y border-border/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl lg:text-center mb-16">
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance mb-4">
            The Problem: Your Security Team is Falling Behind
          </h2>
          <p className="text-lg text-muted-foreground">
            Cybersecurity threats evolve constantly, but traditional training methods leave teams unprepared for real-world incidents.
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
            Meanwhile, attackers train every single day.
          </p>
          <p className="mt-2 text-muted-foreground">
            Your team needs training that matches their pace and intensity.
          </p>
        </div>
      </div>
    </section>
  )
}
