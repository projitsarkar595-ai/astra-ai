import Link from "next/link";
import { MoonStar } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="site-footer astra-footer" id="contact">
      <div className="container footer-main">
        <div>
          <Link className="brand footer-brand astra-brand" href="/"><span className="brand-mark"><MoonStar size={18} /></span><span>ASTRA <b>AI</b></span></Link>
          <p>A little cosmic perspective.<br />Your choices stay your own.</p>
          <span className="astra-social-placeholder">Instagram · X · YouTube — coming soon</span>
        </div>
        <div className="footer-links">
          <div><span className="footer-label">Explore</span><Link href="/#about">About Us</Link><Link href="/astrologers">Consult Astrologers</Link><Link href="/#how-it-works">How It Works</Link></div>
          <div><span className="footer-label">Information</span><Link href="/#contact">Contact Us · coming soon</Link><Link href="/#privacy">Privacy Policy · summary</Link><Link href="/#legal-notice">Terms &amp; Conditions · coming soon</Link><Link href="/#legal-notice">Refund Policy · coming soon</Link><Link href="/#disclaimer">Disclaimer</Link></div>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© 2026 ASTRA AI · AI chat preview · No trial or billing</span>
        <span>For reflection and entertainment. Not a substitute for professional advice.</span>
      </div>
    </footer>
  );
}
