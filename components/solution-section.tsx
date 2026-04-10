"use client"

import {
  Target,
  MessageSquare,
  Terminal,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  User,
} from "lucide-react"

const solutions = [
  {
    icon: Target,
    title: "Scenarios built on real CVEs",
    description: "Train against threats that actually happened. Every challenge draws from documented vulnerabilities and attack patterns, not invented lab exercises.",
  },
  {
    icon: MessageSquare,
    title: "Interactive Security Lead narrative",
    description: "Receive alerts and situational updates in real time from a virtual Security Lead — the same way a real incident unfolds.",
  },
  {
    icon: Terminal,
    title: "No infrastructure required",
    description: "No VMs, no labs, no setup. Open a challenge and start practicing in seconds from any device.",
  },
  {
    icon: BookOpen,
    title: "Contextualized technical questions",
    description: "Answer questions tied directly to the active scenario — not abstract concepts disconnected from operational reality.",
  },
  {
    icon: AlertCircle,
    title: "Two modes: focused practice and war room",
    description: "Choose Chill Mode to learn without pressure, or War Room Mode to simulate the urgency of a critical incident with time constraints.",
  },
  {
    icon: CheckCircle2,
    title: "Debrief with justified learning",
    description: "Understand not just what was correct, but why — with technical explanations and your Skill Profile updated across 5 dimensions.",
  },
]

export function SolutionSection() {
  return (
    <section id="solution" className="py-24 sm:py-32 bg-card/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl lg:text-center mb-16">
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance mb-4">
            Practice incident response. Anytime. No infrastructure required.
          </h2>
          <p className="text-lg text-muted-foreground">
            Cyb3rChallenge gives you interactive IR simulations based on real threats — sharpen your skills at your own pace, measure your progress, and build the instincts that matter when it counts.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 mt-16">
          {solutions.map((solution, index) => (
            <div
              key={index}
              className="relative rounded-lg border border-border/60 bg-background/50 p-6 transition-all hover:border-accent/25 hover:bg-background"
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10">
                <solution.icon className="h-6 w-6 text-accent" />
              </div>
              <h3 className="font-mono text-lg font-semibold mb-2">{solution.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{solution.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-lg border border-accent/25 bg-accent/5 p-8">
          <div className="flex items-start gap-4">
            <User className="h-6 w-6 text-accent mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-mono text-xl font-semibold mb-2">
                Build the instincts. Measure your growth.
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                Cyb3rChallenge does not just teach concepts — it simulates the full incident response experience.
                You practice decision-making under pressure, validate technical responses, and learn from scenarios
                that reflect the threats you will actually face. When a real incident hits, you will have been there before.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
