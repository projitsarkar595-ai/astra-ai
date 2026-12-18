import { BriefcaseBusiness, Coins, Heart, House, MoonStar, Orbit, Sparkles, UsersRound } from "lucide-react";
import { LandingSectionHeading } from "@/components/landing/section-heading";

const topics = [
  { icon: Heart, title: "Love & Relationships", detail: "Connection, communication, and reflection" },
  { icon: Sparkles, title: "Marriage", detail: "Questions about partnership and commitment" },
  { icon: BriefcaseBusiness, title: "Career", detail: "Work, strengths, and possible directions" },
  { icon: Coins, title: "Finance", detail: "Reflective prompts for financial goals" },
  { icon: House, title: "Family", detail: "Patterns, care, and connection" },
  { icon: Orbit, title: "Personal Growth", detail: "Values, habits, and self-understanding" },
  { icon: MoonStar, title: "Daily Horoscope", detail: "A symbolic theme for the day" },
  { icon: UsersRound, title: "Numerology", detail: "Number symbolism and personal cycles" },
];

export function Topics() {
  return (
    <section className="section astra-topics" id="topics">
      <div className="container">
        <LandingSectionHeading
          eyebrow="QUESTIONS BIG AND SMALL"
          title={<>What would you like <em>to explore?</em></>}
          description="Choose a topic as a starting point, not a prediction or a prescription."
          centered
        />
        <div className="astra-topics-grid">
          {topics.map(({ icon: Icon, title, detail }, index) => (
            <article className="astra-topic-card" key={title}>
              <span className={`astra-topic-icon topic-tone-${index % 4}`}><Icon size={19} strokeWidth={1.6} /></span>
              <div><h3>{title}</h3><p>{detail}</p></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
