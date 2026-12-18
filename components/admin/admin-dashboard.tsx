"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, ArrowDownToLine, ArrowUpRight, BarChart3, BookOpen, Bot, CircleDollarSign, FileClock, LayoutDashboard, Search, Settings, Shield, Users, WalletCards } from "lucide-react";
import { astrologers } from "@/data/astrologers";
import { demoTransactions } from "@/data/mock-data";
import { DemoNotice } from "@/components/demo-notice";
import { LogoutButton } from "@/components/auth/logout-button";

const sections = [
  { id: "overview", label: "Overview", icon: <LayoutDashboard size={17} /> },
  { id: "users", label: "User management", icon: <Users size={17} /> },
  { id: "consultants", label: "AI consultants", icon: <Bot size={17} /> },
  { id: "consultations", label: "Consultation history", icon: <FileClock size={17} /> },
  { id: "pricing", label: "Pricing", icon: <CircleDollarSign size={17} /> },
  { id: "wallets", label: "Wallet management", icon: <WalletCards size={17} /> },
  { id: "transactions", label: "Transactions", icon: <Activity size={17} /> },
  { id: "knowledge", label: "Knowledge base", icon: <BookOpen size={17} /> },
  { id: "reports", label: "Reports", icon: <BarChart3 size={17} /> },
];

export function AdminDashboard({ displayName }: { displayName: string }) {
  const [active, setActive] = useState("overview");
  const [message, setMessage] = useState("");
  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <Link href="/" className="admin-brand"><span className="brand-mark">✧</span><span>ai <b>astro</b><i>.</i></span><small>STUDIO</small></Link>
      <span className="admin-workspace">DEMO WORKSPACE</span>
      <nav aria-label="Admin demo sections">{sections.map((section) => <button key={section.id} onClick={() => {setActive(section.id); document.getElementById(section.id)?.scrollIntoView({ behavior: "smooth", block: "start" });}} className={active === section.id ? "admin-nav-item active" : "admin-nav-item"}>{section.icon}{section.label}</button>)}</nav>
      <div className="admin-sidebar-bottom"><Shield size={16} /><span>Protected admin area<br /><small>Dashboard data is illustrative</small></span></div>
    </aside>
    <div className="admin-main">
      <header className="admin-topbar"><div><span className="admin-crumb">Studio</span><span className="admin-slash">/</span><strong>Overview</strong></div><div className="admin-top-actions"><span className="demo-pill">DEMO MODE</span><span className="admin-identity">{displayName} · Admin</span><LogoutButton /></div></header>
      <div className="admin-content"><DemoNotice>This dashboard still shows fictional sample metrics and records. Admin routes are protected; persona and knowledge settings are available through the server-authorized APIs. User, payment, wallet, and report management remain unimplemented.</DemoNotice>
        <section id="overview" className="admin-overview"><div className="admin-welcome"><div><span className="eyebrow">FRIDAY, 18 DECEMBER 2026</span><h1>A thoughtful space<br />starts <em>behind the scenes.</em></h1><p>Demo overview · sample metrics for interface review</p></div><div className="admin-sparkle">✧</div></div>
          <div className="admin-metric-grid">{[["Sample users", "1,284", "+8.2%", <Users size={18} />], ["Demo sessions", "3,692", "+12.4%", <Activity size={18} />], ["AI companions", "05", "All sample", <Bot size={18} />], ["Illustrative balance", "₹48.2k", "Not funds", <WalletCards size={18} />]].map(([label, value, trend, icon]) => <article className="admin-metric" key={String(label)}><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><div className="metric-value">{value}</div><span className="metric-trend">{trend} <small>sample</small></span></article>)}</div>
        </section>
        <section id="users" className="admin-section"><div className="admin-section-title"><div><span className="eyebrow">DEMO DATA</span><h2>User management</h2><p>Sample records only. No user information is exposed.</p></div><button className="admin-action" onClick={() => setMessage("Export is disabled in this demo workspace.")}><ArrowDownToLine size={15} /> Export <span>DEMO</span></button></div><div className="admin-table"><div className="admin-table-head"><span>Sample user</span><span>Joined</span><span>Demo status</span><span>Activity</span></div>{[["A. Morgan", "18 Dec 2026", "Guest demo", "2 sessions"], ["J. Lee", "17 Dec 2026", "Guest demo", "1 session"], ["S. Patel", "15 Dec 2026", "Guest demo", "3 sessions"]].map((row, i) => <div className="admin-table-row" key={row[0]}><span><i className={`sample-user-color color-${i}`} />{row[0]}</span><span>{row[1]}</span><span><i className="admin-status-dot" />{row[2]}</span><span>{row[3]}</span></div>)}</div></section>
        <section id="consultants" className="admin-section"><div className="admin-section-title"><div><span className="eyebrow">FICTIONAL PERSONAS</span><h2>AI consultant management</h2><p>Sample consultants and illustrative rates.</p></div></div><div className="admin-consultants">{astrologers.map((person) => <div className="admin-consultant" key={person.id}><img src={person.avatar} alt="" /><span><strong>{person.name}</strong><small>{person.specialty}</small></span><b>₹{person.rate}/min</b><span className="status-tag">Demo persona</span></div>)}</div></section>
        <section id="consultations" className="admin-section admin-mini-cards"><div><FileClock size={18} /><h3>Consultation history</h3><p>Sample conversations only. No live sessions exist.</p><strong>02 <small>sample records</small></strong></div><div id="pricing"><CircleDollarSign size={18} /><h3>Pricing management</h3><p>Illustrative rate card. Not connected to billing.</p><strong>₹16–₹22 <small>sample / min</small></strong></div><div id="wallets"><WalletCards size={18} /><h3>Wallet management</h3><p>Demo balances only. No money or ledger.</p><strong>₹0.00 <small>real funds</small></strong></div></section>
        <section id="transactions" className="admin-section"><div className="admin-section-title"><div><span className="eyebrow">ILLUSTRATIVE ENTRIES</span><h2>Transaction management</h2><p>Sample data only, not production payment records.</p></div><button className="admin-action" onClick={() => setMessage("Search is not connected to any records.")}><Search size={15} /> Search</button></div><div className="admin-transactions">{demoTransactions.map((entry) => <div key={entry.id}><span><i className="transaction-icon"><Activity size={13} /></i><span><strong>{entry.id}</strong><small>{entry.label}</small></span></span><b>₹{entry.amount}.00</b><span className="status-tag">Illustrative</span></div>)}</div></section>
        <section id="knowledge" className="admin-section admin-bottom-sections"><div><BookOpen size={19} /><h3>AI knowledge base</h3><p>Firestore knowledge is used by chat retrieval. Editing is available through the protected admin knowledge API, not this sample dashboard.</p><button onClick={() => setMessage("Use the protected /api/admin/knowledge and /api/admin/knowledge/[articleId] endpoints to manage knowledge articles.")}>View API details <ArrowUpRight size={14} /></button></div><div id="reports"><BarChart3 size={19} /><h3>Reports</h3><p>Charts and exports are sample UI only.</p><button onClick={() => setMessage("Reports are illustrative and cannot be exported.")}>Preview reports <ArrowUpRight size={14} /></button></div></section>
        {message && <p className="admin-message">{message}</p>}
        <footer className="admin-footer"><span>AI ASTRO STUDIO · PHASE 4</span><span>Sample metrics are not operational data.</span><Settings size={15} /></footer>
      </div>
    </div>
  </div>;
}
