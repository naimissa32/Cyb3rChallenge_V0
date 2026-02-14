"use client"

import { 
  Target, 
  MessageSquare, 
  Terminal, 
  BookOpen, 
  CheckCircle2,
  AlertCircle,
  Users
} from "lucide-react"

const solutions = [
  {
    icon: Target,
    title: "Realistic Incident Scenarios",
    description: "Train with scenarios that mirror actual security incidents, complete with context and urgency.",
  },
  {
    icon: MessageSquare,
    title: "Interactive Narrative with Security Lead",
    description: "Experience real-time alerts and updates from your security leader, just like in a real incident response.",
  },
  {
    icon: Terminal,
    title: "Command Validation",
    description: "Practice with actual commands and validate your technical responses in a safe environment.",
  },
  {
    icon: BookOpen,
    title: "Contextualized Technical Questions",
    description: "Answer questions based on real-world context, not abstract concepts isolated from reality.",
  },
  {
    icon: AlertCircle,
    title: "Real Pressure Simulation",
    description: "Feel the urgency and decision-making pressure of real incidents without the actual risk.",
  },
  {
    icon: CheckCircle2,
    title: "Justified Answers & Learning",
    description: "Understand not just what the answer is, but why it's correct and how it applies to real situations.",
  },
]

export function SolutionSection() {
  return (
    <section id="solution" className="py-24 sm:py-32 bg-card/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl lg:text-center mb-16">
          <h2 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl text-balance mb-4">
            Train Your Teams the Way They'll Actually Respond
          </h2>
          <p className="text-lg text-muted-foreground">
            Cyb3rChallenge prepares your security team with realistic, interactive training that simulates real-world incidents and pressure.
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
            <Users className="h-6 w-6 text-accent mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-mono text-xl font-semibold mb-2">
                Real Training for Real Incidents
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                Cyb3rChallenge doesn't just teach concepts—it simulates the entire incident response experience. 
                Your team practices decision-making under pressure, validates technical commands, and learns from 
                realistic scenarios that reflect the threats they'll actually face. When a real incident happens, 
                they'll be prepared because they've already experienced it.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
