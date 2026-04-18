import Link from "next/link"
import PlanSelector from "@/components/plan-selector"
import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { FeaturesSection } from "@/components/features-sections"
import { TestimonialsSection } from "@/components/testimonial-section"
import { WhyAgentsChooseSection } from "@/components/why-section"

export default function HomePage() {

  return (
    <main className="min-h-screen bg-white">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <WhyAgentsChooseSection />
      <TestimonialsSection />
      <PlanSelector />
    </main>
  )
}
