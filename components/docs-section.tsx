import { Book, Code2, FileText, Terminal, Zap, GitBranch, Layers, Shield } from "lucide-react"
import Link from "next/link"

const docCategories = [
  {
    icon: Zap,
    title: "Getting Started",
    description: "Quick start guide to create your first challenge in minutes",
    links: ["Sign Up", "Quick Start", "First Challenge"],
  },
  {
    icon: Code2,
    title: "Challenge Creation",
    description: "Guides for creating and customizing security challenges",
    links: ["AI Generation", "Custom Challenges", "Threat Scenarios"],
  },
  {
    icon: Terminal,
    title: "API Reference",
    description: "Complete API documentation for developers and integrations",
    links: ["REST API", "SDK", "Webhooks"],
  },
  {
    icon: GitBranch,
    title: "Integrations",
    description: "Connect with your existing security and learning management tools",
    links: ["LDAP/AD", "LMS", "SIEM Tools"],
  },
  {
    icon: Layers,
    title: "Team Management",
    description: "Manage users, groups, permissions, and access control",
    links: ["User Roles", "Groups", "SSO/SAML"],
  },
  {
    icon: Shield,
    title: "Security & Compliance",
    description: "Best practices for implementing security training programs",
    links: ["Compliance", "Best Practices", "Reporting"],
  },
]

export function DocsSection() {
  return (
    <section id="docs" className="py-24 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="flex items-center justify-center gap-2 text-sm text-accent">
            <Book className="h-4 w-4" />
            <span className="font-mono uppercase tracking-wider">Documentation</span>
          </div>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tight sm:text-4xl">Everything you need to know</h2>
          <p className="mt-4 text-muted-foreground">
            Comprehensive documentation to help you get started and master every feature of Cyb3rChallenge.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {docCategories.map((category, index) => (
            <div
              key={index}
              className="group relative rounded-xl border border-border/60 bg-[#141414] p-6 transition-all duration-300 hover:border-accent/40 hover:bg-[#1a1a1a] scale-100 hover:scale-105"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <category.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-mono font-semibold">{category.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{category.description}</p>
              <ul className="mt-4 space-y-2">
                {category.links.map((link, linkIndex) => (
                  <li key={linkIndex}>
                    <Link
                      href="#"
                      className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-accent"
                    >
                      <FileText className="h-3 w-3" />
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link href="#" className="inline-flex items-center gap-2 font-mono text-sm text-accent hover:underline">
            View full documentation
            <span>→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
