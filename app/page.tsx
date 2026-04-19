import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { ProblemsSection } from "@/components/problems-section"
import { ChallengeDemo } from "@/components/challenge-demo"
import { FeaturesSection } from "@/components/features-section"
import { ThreatTicker } from "@/components/news/threat-ticker"
import { PricingSection } from "@/components/pricing-section"
import { CTASection } from "@/components/cta-section"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <ThreatTicker />
      <ProblemsSection />
      <ChallengeDemo />
      <FeaturesSection />
      <PricingSection />
      <CTASection />
      <Footer />
    </main>
  )
}
