import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, MoonStar, Sun } from "lucide-react";

const zodiac = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

export function Hero() {
  return (
    <section className="hero-section astra-hero">
      <div className="hero-glow" aria-hidden="true" />
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-line" /> A THOUGHTFUL COSMIC COMPANION <span className="kicker-line" /></div>
          <h1>Discover Your Future,<br /><em>Understand Your Present.</em></h1>
          <p className="hero-subtitle">Explore love, career, relationships and life&apos;s questions with personalized AI astrology consultations.</p>
          <div className="astra-ai-badge"><span /> AI-powered astrology consultations</div>
          <p className="astra-preview-note">AI chat is available after sign-in when Firebase and Gemini are configured. Trials and billing are not active.</p>
          <div className="hero-actions">
            <Link href="/login?next=%2Fastrologers" className="button button-gold">Start an AI Chat <ArrowUpRight size={17} /></Link>
            <Link href="/astrologers" className="button button-quiet">Explore Astrologers <ArrowRight size={16} /></Link>
          </div>
        </div>
        <div className="hero-art" role="img" aria-label="Illustration of the zodiac under a starry night sky">
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="star-field" aria-hidden="true"><i>✦</i><i>·</i><i>✧</i><i>·</i><i>✦</i><i>·</i><i>✧</i><i>·</i><i>✦</i></div>
          <div className="zodiac-wheel">
            <div className="wheel-ring" />
            <div className="wheel-center"><MoonStar className="astra-moon-icon" size={61} strokeWidth={1} /><Sun className="astra-sun-icon" size={34} strokeWidth={1} /></div>
            {zodiac.map((sign, index) => <span className={`zodiac z-${["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][index]}`} key={sign}>{sign}</span>)}
          </div>
          <div className="floating-note note-top"><MoonStar size={16} /><span>Make room<br />for perspective</span></div>
          <div className="floating-note note-bottom"><span className="note-dot" /><span>Guidance to reflect on,<br />not promises</span></div>
          <span className="hero-coordinate">A SPACE TO EXPLORE</span>
        </div>
      </div>
      <div className="container hero-footnote">
        <span><span className="live-dot" /> Curious by nature. Grounded by choice.</span>
        <a href="#how-it-works">See how it works <ArrowDown size={14} /></a>
      </div>
    </section>
  );
}
