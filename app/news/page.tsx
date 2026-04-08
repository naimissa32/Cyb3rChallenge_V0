import type { Metadata } from "next"

import { NewsFeed } from "@/components/news/news-feed"

export const metadata: Metadata = {
  title: "Threat Intel Feed — Cyb3rChallenge",
  description: "Noticias de ciberseguridad en tiempo real. Entrena con amenazas reales.",
}

export default function NewsPage() {
  return (
    <main className="min-h-screen bg-background pt-16">
      <NewsFeed />
    </main>
  )
}
