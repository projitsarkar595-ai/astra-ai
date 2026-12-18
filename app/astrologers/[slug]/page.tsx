import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { astrologers, getAstrologer } from "@/data/astrologers";
import { DemoNotice } from "@/components/demo-notice";

export function generateStaticParams() {
  return astrologers.map((consultant) => ({ slug: consultant.slug }));
}

export default async function ConsultantProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const consultant = getAstrologer(slug);
  if (!consultant) notFound();
  const article = /^[aeiou]/i.test(consultant.personality) ? "An" : "A";
  return <section className="profile-page"><div className="container">
    <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/astrologers">AI consultants</Link><span>/</span><span>{consultant.name}</span></div>
    <Link href="/astrologers" className="back-link profile-back"><ArrowLeft size={15} /> All AI consultants</Link>
    <div className="profile-layout">
      <article className="profile-main">
        <div className="profile-cover"><div className={`profile-avatar avatar-${consultant.color}`}><img src={consultant.avatar} alt={`Illustrative avatar for ${consultant.name}`} /></div><span className="profile-cover-mark">✧</span></div>
        <div className="profile-heading"><div><span className="ai-label"><span /> AI consultant</span><h1>{consultant.name}</h1><p className="specialty">{consultant.specialty}</p></div><Link href={`/chat/${consultant.slug}`} className="button button-gold"><MessageCircle size={16} /> Start AI chat</Link></div>
        <div className="profile-block"><span className="eyebrow">A LITTLE ABOUT THIS GUIDE</span><h2>{article} {consultant.personality.toLowerCase()} perspective.</h2><p>{consultant.description}</p></div>
        <div className="profile-block"><span className="eyebrow"><Sparkles size={13} /> TOPICS TO EXPLORE</span><div className="topic-list">{consultant.topics.map((topic) => <span key={topic}><Check size={14} />{topic}</span>)}</div></div>
        <div className="profile-block sample-questions"><span className="eyebrow">QUESTIONS TO GET YOU STARTED</span>{consultant.questions.map((question) => <div className="sample-question" key={question}><span>“{question}”</span><ArrowRight size={15} /></div>)}</div>
      </article>
      <aside className="profile-aside">
        <div className="profile-side-card"><span className="eyebrow">A CLEAR START</span><h3>Explore at your pace.</h3><p>Start a saved chat after signing in. Gemini replies require configured services; no trial timer, charges, or wallet deductions are active.</p><div className="profile-rate"><span>Illustrative rate · not billed</span><strong>₹{consultant.rate}<small> / min</small></strong></div><div className="profile-rate-note">Sample price only. No paid consultation is available in this phase.</div><Link href={`/chat/${consultant.slug}`} className="button button-gold button-full">Start AI chat <ArrowRight size={16} /></Link><Link href="/astrologers" className="profile-browse">Browse other guides</Link></div>
        <div className="profile-trust"><ShieldCheck size={17} /><div><strong>A note on AI</strong><p>This AI-powered consultant is not a human astrologer. Insights are interpretive guidance; this chat does not calculate birth charts.</p></div></div>
        <DemoNotice>All profile details and pricing are sample content.</DemoNotice>
      </aside>
    </div>
  </div></section>;
}
