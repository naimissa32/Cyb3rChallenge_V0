import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { ThreatTicker } from "@/components/news/threat-ticker"
import { StatsSection } from "@/components/stats-section"
import { ProblemsSection } from "@/components/problems-section"
import { SolutionSection } from "@/components/solution-section"
import { ChallengeDemo } from "@/components/challenge-demo"
import { FeaturesSection } from "@/components/features-section"
import { PricingSection } from "@/components/pricing-section"
import { EnterpriseSection } from "@/components/enterprise-section"
import { CTASection } from "@/components/cta-section"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <ThreatTicker />
      <StatsSection />
      <ProblemsSection />
      <SolutionSection />
      <ChallengeDemo />
      <FeaturesSection />
      <PricingSection />
      <EnterpriseSection />
      <CTASection />
      <Footer />
    </main>
  )
}
