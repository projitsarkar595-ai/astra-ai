import Link from "next/link";
import { ArrowRight, Check, Clock3 } from "lucide-react";
import { LandingSectionHeading } from "@/components/landing/section-heading";

export function FreeTrial() {
  return (
    <section className="section astra-trial-section" id="free-trial">
      <div className="container astra-trial-layout">
        <div>
          <LandingSectionHeading
            eyebrow="A GENTLE FIRST STEP"
            title={<>Your First 5 Minutes <em>Are Free.</em></>}
            description="The planned introductory session is designed to help you settle in and explore an initial reading—without an automatic charge."
          />
          <div className="astra-preview-disclaimer"><Clock3 size={17} /><p><strong>Trial timer—not active yet.</strong> AI chat is available after sign-in, but this five-minute offer is not started or deducted from an account in this phase.</p></div>
        </div>
        <div className="astra-trial-card">
          <span className="astra-trial-label">PLANNED 5-MINUTE INTRODUCTION</span>
          <div className="astra-trial-step"><span>01</span><div><h3>First 2 minutes</h3><p>Introduction and understanding your question.</p></div><Check size={17} /></div>
          <div className="astra-trial-step"><span>02</span><div><h3>Next 3 minutes</h3><p>An initial astrology reading for reflection.</p></div><Check size={17} /></div>
          <div className="astra-trial-rule">Before any paid continuation, the price will be clearly shown and you decide whether to proceed.</div>
          <Link className="button button-gold button-full" href="/astrologers">Explore AI Astrologers <ArrowRight size={16} /></Link>
          <span className="astra-trial-foot">No trial timer, automatic charges, wallet deductions, or payment processing.</span>
        </div>
      </div>
    </section>
  );
}
