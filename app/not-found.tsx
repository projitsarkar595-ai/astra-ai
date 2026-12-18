import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export default function NotFound() {
  return <section className="error-page"><div className="error-card"><span className="error-icon"><Sparkles size={21} /></span><span className="eyebrow">A LITTLE OFF COURSE</span><h1>This page isn’t in our stars.</h1><p>The link may have changed, or this demo profile doesn’t exist.</p><Link className="button button-gold" href="/astrologers"><ArrowLeft size={15} /> Explore AI consultants</Link></div></section>;
}
