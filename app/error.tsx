"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CircleAlert, RotateCcw } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("AI Astro page error:", error);
  }, [error]);

  return <section className="error-page"><div className="error-card"><span className="error-icon"><CircleAlert size={21} /></span><span className="eyebrow">A MOMENTARY PAUSE</span><h1>We couldn't load this page.</h1><p>Please try again. Your demo information has not been changed.</p><div><button className="button button-gold" onClick={() => reset()}><RotateCcw size={15} /> Try again</button><Link className="button button-outline" href="/">Back home</Link></div></div></section>;
}
