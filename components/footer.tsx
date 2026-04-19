import Link from "next/link"

const footerLinks = {
  Product: [
    { label: "Challenges", href: "/simulation/library" },
    { label: "Pricing", href: "#pricing" },
    { label: "News", href: "/simulation/news" },
  ],
  Legal: [
    { label: "Terms", href: "#" },
    { label: "Privacy", href: "#" },
  ],
  Contact: [
    { label: "team@cyb3rchallenge.com", href: "mailto:team@cyb3rchallenge.com" },
  ],
}

export function Footer() {
  return (
    <footer className="border-t border-border/40 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground">
                <span className="text-sm font-bold text-background font-mono">C3</span>
              </div>
              <span className="text-lg font-semibold tracking-tight font-mono">
                <span className="text-foreground">Cyb3r</span><span className="bg-gradient-to-r from-green-400 to-green-500 bg-clip-text text-transparent">Challenge</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">
              Practice incident response with AI-generated simulations based on real-world threats and active incidents. No infrastructure required.
            </p>
          </div>

          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h3 className="text-sm font-semibold">{title}</h3>
              <ul className="mt-4 space-y-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t border-border/40 pt-8">
          <p className="text-center text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Cyb3rChallenge. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
