import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react";
import { astrologers } from "@/data/astrologers";
import { ConsultantCard } from "@/components/astrologers/consultant-card";
import { DemoNotice } from "@/components/demo-notice";

export default function AstrologersPage() {
  return <section className="directory-page">
    <div className="container">
      <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>AI consultants</span></div>
      <div className="directory-heading"><div><span className="eyebrow"><Sparkles size={13} /> YOUR SPACE TO EXPLORE</span><h1>Find a perspective <em>that feels right.</em></h1><p>Five unique AI companions, each bringing a different lens to your questions.</p></div><div className="directory-count"><span>05</span><small>AI companions<br />to explore</small></div></div>
      <DemoNotice>These are fictional AI personas for demonstration. No human astrologers, real-time availability, ratings, or reviews are represented.</DemoNotice>
      <div className="directory-toolbar"><span>All consultants <b>05</b></span><span>Sample rates shown in INR · illustrative only</span></div>
      <div className="consultant-grid directory-grid">{astrologers.map((consultant) => <ConsultantCard key={consultant.id} consultant={consultant} />)}</div>
      <div className="directory-bottom"><Link className="text-link" href="/"><ArrowLeft size={15} /> Back to home</Link><Link className="button button-outline" href="/login">Continue as guest <ArrowUpRight size={15} /></Link></div>
    </div>
  </section>;
}
