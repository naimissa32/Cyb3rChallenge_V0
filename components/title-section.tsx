export function TitleSection() {
  return (
    <section className="relative pt-20 pb-10 px-4 sm:pt-32 sm:pb-16 overflow-hidden">
      <div className="mx-auto max-w-7xl">
        <div className="relative">
          {/* Glow effect background */}
          <div className="absolute inset-0 -z-10">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-accent/20 blur-3xl opacity-40 animate-pulse" />
          </div>

          <div className="text-center">
            <h1 className="font-mono text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-balance">
              <span className="bg-gradient-to-r from-[#FFEFBA] via-[#FFD89B] to-[#FF9A56] bg-clip-text text-transparent">
                Cyb3rChallenge
              </span>
            </h1>
            <p className="mt-4 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
              AI-Powered Cybersecurity Training Platform
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
