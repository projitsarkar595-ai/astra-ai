"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, MoonStar, X } from "lucide-react";

const links = [
  { href: "/", label: "Home" },
  { href: "/astrologers", label: "Consult Astrologers" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#about", label: "About" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="container nav-shell">
        <Link className="brand astra-brand" href="/" aria-label="ASTRA AI home" onClick={() => setOpen(false)}>
          <span className="brand-mark"><MoonStar size={19} strokeWidth={1.7} /></span>
          <span>ASTRA <b>AI</b></span>
        </Link>
        <nav className={open ? "main-nav is-open" : "main-nav"} aria-label="Main navigation">
          {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</Link>)}
          <Link className="mobile-nav-link" href="/login" onClick={() => setOpen(false)}>Log in</Link>
          <Link className="mobile-nav-cta" href="/login" onClick={() => setOpen(false)}>Get started <span>↗</span></Link>
        </nav>
        <div className="nav-actions">
          <Link className="nav-login" href="/login">Log in</Link>
          <Link className="button button-small button-gold" href="/login">Get started <span>↗</span></Link>
        </div>
        <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}
