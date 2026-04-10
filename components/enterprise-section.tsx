import type { ElementType } from "react"
import Link from "next/link"
import { BarChart3, FileText, Users, ClipboardList, Cpu, FileDown, History, Headphones } from "lucide-react"

interface TeamFeature {
  icon: ElementType
  title: string
  description: string
}

const teamFeatures: TeamFeature[] = [
  {
    icon: BarChart3,
    title: "CISO Dashboard",
    description: "Real-time team performance metrics in one view.",
  },
  {
    icon: FileText,
    title: "Security Posture Report",
    description: "Detailed reports by challenge and analyst.",
  },
  {
    icon: Users,
    title: "Up to 20 analysts",
    description: "Scale your security team without friction.",
  },
  {
    icon: ClipboardList,
    title: "Assign challenges",
    description: "Assign specific challenges to team members.",
  },
  {
    icon: Cpu,
    title: "20 AI generations per seat",
    description: "Each analyst generates custom challenges with AI.",
  },
  {
    icon: FileDown,
    title: "PDF export",
    description: "Exportable reports for audits and compliance.",
  },
  {
    icon: History,
    title: "Full history",
    description: "Track individual and group progress over time.",
  },
  {
    icon: Headphones,
    title: "Priority support",
    description: "Dedicated assistance for your team.",
  },
]

export function EnterpriseSection() {
  return (
    <section id="teams" className="py-24 border-t border-white/5 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="font-mono text-xs uppercase tracking-wider text-green-500">For Teams</span>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tight sm:text-4xl">
            Train your entire team
          </h2>
          <p className="mt-4 text-sm text-white/50">
            The Team plan includes everything a security team needs to train together, measure skill gaps, and improve over time.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {teamFeatures.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border border-white/5 bg-[#141414] p-6 transition-all duration-300 hover:border-green-500/30"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 text-green-500">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-mono text-sm font-semibold">{feature.title}</h3>
              <p className="mt-2 text-xs text-white/50">{feature.description}</p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-16 max-w-2xl rounded-2xl border border-green-500/30 bg-gradient-to-b from-green-500/10 to-transparent p-8 text-center sm:p-12">
          <h3 className="font-mono text-xl font-bold">Ready to train as a team?</h3>
          <p className="mt-4 text-sm text-white/50">
            Get started with the Team plan. Self-serve — no sales call required.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-lg bg-green-500 px-6 py-3 text-sm font-semibold text-black transition-colors duration-200 hover:bg-green-400"
            >
              Get Team
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
