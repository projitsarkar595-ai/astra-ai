import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DemoAuth } from "@/components/auth/demo-auth";
import { sanitizeReturnTo } from "@/lib/auth/redirect";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const returnTo = sanitizeReturnTo(next);
  return <section className="auth-page"><div className="auth-orbit auth-orbit-a" /><div className="auth-orbit auth-orbit-b" /><div className="container auth-layout"><div className="auth-aside"><Link href="/" className="back-link"><ArrowLeft size={15} /> Back home</Link><div className="auth-aside-copy"><span className="eyebrow">YOUR NEXT CHAPTER, AT YOUR PACE</span><h2>A moment to pause.<br /><em>A space to explore.</em></h2><p>Thoughtful prompts and cosmic perspective, with you in the driver's seat.</p><span className="auth-aside-stars">✧ &nbsp; · &nbsp; ✦ &nbsp; · &nbsp; ✧</span></div></div><DemoAuth returnTo={returnTo} /></div></section>;
}
