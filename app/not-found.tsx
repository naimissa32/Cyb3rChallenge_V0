// Force dynamic rendering to avoid prerender failures with the root layout
// during static generation (Turbopack SSR module initialization issue in Next.js 16.x).
export const dynamic = "force-dynamic"

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground">
      <p className="font-mono text-green-500 text-sm tracking-widest uppercase mb-2">404</p>
      <h1 className="font-mono text-2xl font-bold mb-4">Page not found</h1>
      <a href="/" className="font-mono text-sm text-zinc-400 hover:text-green-500 transition-colors">
        ← Back to home
      </a>
    </div>
  )
}
