import { AstrologerCards } from "@/components/landing/astrologer-cards";
import { FAQ } from "@/components/landing/faq";
import { FeatureCards } from "@/components/landing/feature-cards";
import { FreeTrial } from "@/components/landing/free-trial";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { PrivacySection } from "@/components/landing/privacy-section";
import { Topics } from "@/components/landing/topics";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeatureCards />
      <AstrologerCards />
      <HowItWorks />
      <Topics />
      <FreeTrial />
      <PrivacySection />
      <FAQ />
    </>
  );
}
