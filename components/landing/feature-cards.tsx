import { Clock3, LockKeyhole, Sparkles, UsersRound } from "lucide-react";
import { LandingSectionHeading } from "@/components/landing/section-heading";

const features = [
  { icon: Sparkles, title: "Personalized Astrology", text: "Explore questions through a reading shaped around the topic you choose." },
  { icon: LockKeyhole, title: "Private Conversations", text: "Your saved conversations are accessible through your signed-in account; message text is sent to Gemini to generate replies." },
  { icon: UsersRound, title: "Multiple Astrology Experts", text: "Meet five distinct AI personas, each clearly identified as an AI consultant—not a human expert." },
  { icon: Clock3, title: "Available Anytime", text: "Start an AI chat whenever you're signed in and the platform services are configured. No human availability is represented." },
];

export function FeatureCards() {
  return (
    <section className="section section-features astra-features" aria-labelledby="features-title">
      <div className="container">
        <LandingSectionHeading
          eyebrow="BUILT AROUND YOUR CURIOSITY"
          titleId="features-title"
          title={<>A little more clarity, <em>on your terms.</em></>}
          description="A calm place to explore astrology—without inflated promises, invented reviews, or pressure to continue."
          centered
        />
        <div className="astra-feature-grid">
          {features.map(({ icon: Icon, title, text }, index) => (
            <article className="astra-feature-card" key={title}>
              <span className={`astra-feature-icon feature-icon-${index}`}><Icon size={20} strokeWidth={1.6} /></span>
              <span className="astra-feature-index">0{index + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
