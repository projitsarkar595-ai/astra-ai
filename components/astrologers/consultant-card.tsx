import Link from "next/link";
import { ArrowUpRight, MessageCircle, Sparkles } from "lucide-react";
import type { Astrologer } from "@/types";

export function ConsultantCard({ consultant }: { consultant: Astrologer }) {
  return (
    <article className="consultant-card">
      <div className="consultant-card-top">
        <div className={`avatar avatar-${consultant.color}`}>
          <img src={consultant.avatar} alt="" />
          <span className="ai-orbit"><Sparkles size={12} /></span>
        </div>
        <span className="ai-label"><span /> AI consultant</span>
      </div>
      <div className="consultant-card-copy">
        <div className="consultant-title-row"><h3>{consultant.name}</h3><span className="rate">₹{consultant.rate}<small>/ min</small></span></div>
        <p className="specialty">{consultant.specialty}</p>
        <p className="consultant-description">{consultant.description}</p>
      </div>
      <div className="card-bottom">
        <Link className="text-link" href={`/astrologers/${consultant.slug}`}>View profile <ArrowUpRight size={15} /></Link>
        <Link className="button button-outline button-chat" href={`/chat/${consultant.slug}`}><MessageCircle size={15} /> Start AI chat</Link>
      </div>
    </article>
  );
}
