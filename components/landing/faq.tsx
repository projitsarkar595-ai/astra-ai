import { ChevronDown } from "lucide-react";
import { LandingSectionHeading } from "@/components/landing/section-heading";

const questions = [
  { question: "What is AI Astrology?", answer: "It is an AI-guided way to explore astrological ideas and questions. Any reading is interpretive, not a certain prediction." },
  { question: "Are the astrologers real people?", answer: "No. The profiles on this website represent AI consultant personas, not real human astrologers." },
  { question: "Is the first consultation free?", answer: "A five-minute introductory offer is planned, but no trial timer is active. Signed-in users can use the AI chat in this phase without wallet deductions or billing." },
  { question: "How does paid consultation work?", answer: "No paid consultation is active here. If offered in the future, the price and conditions should be shown first, and continuing must be your choice. No automatic charges are made in this preview." },
  { question: "Is my conversation private?", answer: "Saved conversations are stored under your account and the app only returns them to that signed-in account. Message text is sent to Google's Gemini API to generate replies; avoid sharing highly sensitive information." },
  { question: "Can I recharge my wallet?", answer: "No. Wallet recharge and payment processing are not available in this frontend preview." },
];

export function FAQ() {
  return (
    <section className="section astra-faq-section" id="faq">
      <div className="container astra-faq-layout">
        <div>
          <LandingSectionHeading
            eyebrow="GOOD QUESTIONS"
            title={<>A few things to <em>know first.</em></>}
            description="Clear answers about what this preview can—and cannot—do."
          />
        </div>
        <div className="astra-faq-list">
          {questions.map(({ question, answer }) => (
            <details className="astra-faq-item" key={question}>
              <summary>{question}<ChevronDown size={17} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
          <span className="astra-policy-note" id="legal-notice">Formal policies will be published before any paid service is offered.</span>
        </div>
      </div>
    </section>
  );
}
