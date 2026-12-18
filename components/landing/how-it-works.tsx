import { ArrowUpRight } from "lucide-react";
import { LandingSectionHeading } from "@/components/landing/section-heading";

const steps = [
  { number: "01", title: "Sign In", text: "Use your account to keep your conversation history private to you." },
  { number: "02", title: "Choose an AI Astrologer", text: "Browse the profiles and pick a perspective that fits your question." },
  { number: "03", title: "Start an AI Chat", text: "Ask a question and continue the conversation in your saved chat history." },
  { number: "04", title: "Choose What Comes Next", text: "A five-minute trial and paid consultations are not active. No timer or billing starts." },
];

export function HowItWorks() {
  return (
    <section className="section how-section astra-how" id="how-it-works">
      <div className="container">
        <div className="astra-how-heading">
          <LandingSectionHeading
            eyebrow="A CLEAR, UNHURRIED FLOW"
            title={<>A thoughtful process.<br /><em>Always your choice.</em></>}
            description="AI chat is available to signed-in users after Firebase and Gemini setup. Trial timers, paid consultations, and billing are separate future phases."
          />
          <span className="astra-preview-chip">AI CHAT AVAILABLE</span>
        </div>
        <ol className="astra-steps">
          {steps.map((step) => (
            <li className="astra-step" key={step.number}>
              <span className="astra-step-number">{step.number}</span>
              <div><h3>{step.title}</h3><p>{step.text}</p></div>
              <ArrowUpRight size={17} aria-hidden="true" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
