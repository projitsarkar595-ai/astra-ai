import { Eye, Hand, LockKeyhole, Sparkles } from "lucide-react";
import { LandingSectionHeading } from "@/components/landing/section-heading";

const principles = [
  { icon: Sparkles, title: "AI, not people", text: "Consultant profiles are AI personas. No human astrologer is represented as being behind a profile." },
  { icon: LockKeyhole, title: "Privacy matters", text: "Saved chats are scoped to your account. Message text is sent to Gemini for a reply, so avoid sharing highly sensitive details." },
  { icon: Eye, title: "Interpretive, not certain", text: "Astrology readings are for reflection and are not guaranteed predictions or professional advice." },
  { icon: Hand, title: "You stay in control", text: "You can stop chatting at any time. There is no paid timer, automatic charge, or wallet deduction in this phase." },
];

export function PrivacySection() {
  return (
    <section className="section astra-privacy-section" id="about">
      <div className="container">
        <div className="astra-privacy-heading" id="privacy">
          <LandingSectionHeading
            eyebrow="ABOUT ASTRA AI · PRIVACY & TRANSPARENCY"
            title={<>Curiosity deserves <em>honesty.</em></>}
            description="ASTRA AI offers reflective AI chats with clear limits. Your choices remain your own, and the limits of the product should be clear."
          />
          <span className="astra-disclosure-mark" aria-hidden="true">✧</span>
        </div>
        <div className="astra-privacy-grid">
          {principles.map(({ icon: Icon, title, text }) => (
            <article className="astra-privacy-card" key={title}>
              <Icon size={19} strokeWidth={1.6} />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <p className="astra-legal-note" id="disclaimer">
          <strong>Important:</strong> Astrology is interpretive guidance for reflection and entertainment. It is not a guaranteed prediction or a substitute for medical, financial, legal, or other professional advice. Formal privacy, terms, and refund information will be published before any paid service launches.
        </p>
      </div>
    </section>
  );
}
