import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { astrologers } from "@/data/astrologers";
import { LandingSectionHeading } from "@/components/landing/section-heading";

export function AstrologerCards() {
  return (
    <section className="section astra-astrologers" id="consultants">
      <div className="container">
        <div className="astra-astrologer-heading">
          <LandingSectionHeading
            eyebrow="MEET YOUR AI ASTROLOGERS"
            title={<>Different perspectives.<br /><em>One choice at a time.</em></>}
            description="These are AI personas—not human astrologers. Explore a profile to learn about its style and topics."
          />
          <Link className="text-link" href="/astrologers">Explore all profiles <ArrowUpRight size={15} /></Link>
        </div>
        <div className="astra-consultants-grid">
          {astrologers.map((consultant) => (
            <article className="astra-consultant-card" key={consultant.id}>
              <div className="astra-consultant-top">
                <div className={`avatar avatar-${consultant.color}`}>
                  <Image src={consultant.avatar} alt={`${consultant.name} illustrated avatar`} width={72} height={72} />
                  <span className="ai-orbit"><Sparkles size={12} /></span>
                </div>
                <span className="ai-label"><span /> AI consultant</span>
              </div>
              <div className="astra-consultant-copy">
                <h3>{consultant.name}</h3>
                <p className="specialty">{consultant.specialty}</p>
                <p>{consultant.description}</p>
              </div>
              <Link className="button button-outline astra-profile-link" href={`/astrologers/${consultant.slug}`}>
                Explore Profile <ArrowUpRight size={15} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
