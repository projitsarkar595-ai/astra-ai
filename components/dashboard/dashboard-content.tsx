"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Heart, Settings2, Sparkles } from "lucide-react";
import { astrologers } from "@/data/astrologers";
import { DemoNotice } from "@/components/demo-notice";
import { DashboardSectionHeading } from "@/components/dashboard/section-heading";
import { LogoutButton } from "@/components/auth/logout-button";
import { TrialEligibilityCard } from "@/components/dashboard/trial-eligibility-card";
import type { UserProfile } from "@/types/firestore";
import type { ConversationListItem } from "@/types/chat";

function getGreetingName(displayName: string) {
  return displayName.trim().split(/\s+/)[0] || "there";
}

export function DashboardContent({ profile }: { profile: UserProfile }) {
  const suggestedConsultants = astrologers.slice(0, 2);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [conversationsError, setConversationsError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/conversations", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { conversations?: ConversationListItem[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Conversations could not be loaded.");
        if (active) setConversations(result.conversations ?? []);
      })
      .catch((error: unknown) => {
        if (active) setConversationsError(error instanceof Error ? error.message : "Conversations could not be loaded.");
      })
      .finally(() => { if (active) setConversationsLoading(false); });
    return () => { active = false; };
  }, []);

  return <section className="dashboard-page"><div className="container">
    <div className="dashboard-top">
      <div>
        <span className="eyebrow"><Sparkles size={13} /> YOUR PERSONAL SPACE</span>
        <h1>A little more <em>clarity, {getGreetingName(profile.displayName)}.</em></h1>
        <p>Take what resonates. Leave the rest for another day.</p>
      </div>
      <div className="dash-top-actions">
        <span className={`account-type-chip ${profile.accountType}`}>
          <span />{profile.accountType === "guest" ? "Guest account" : "Verified account"}
        </span>
        <div className="user-chip">
          <img src={profile.photoURL ?? "/avatars/guest.svg"} alt="" onError={(event) => { event.currentTarget.src = "/avatars/guest.svg"; }} />
          <span>{profile.displayName}</span>
        </div>
        <LogoutButton />
      </div>
    </div>
    <DemoNotice>AI chat is available after Firebase and Gemini setup. A trial timer, paid consultations, wallet changes, and billing are not active; no charges or deductions can occur.</DemoNotice>
    <div className="dash-summary-grid">
      <div className="welcome-card"><div className="welcome-card-copy">
        <span className="eyebrow">YOUR DAY, YOUR WAY</span>
        <h2>Make room for<br /><em>a new perspective.</em></h2>
        <p>Choose an AI consultant and ask a question in a saved conversation.</p>
        <Link className="button button-gold" href="/astrologers">Explore AI consultants <ArrowRight size={16} /></Link>
      </div><div className="welcome-moon">☾</div></div>
      <TrialEligibilityCard />
    </div>
    <div className="dashboard-columns">
      <div className="dashboard-main-col">
        <section className="dash-section">
          <DashboardSectionHeading title="Recent AI chats" subtitle="Your conversations are saved to your account." />
          {conversationsLoading ? <div className="empty-state" role="status">Loading your conversations…</div>
            : conversationsError ? <div className="empty-state" role="alert">{conversationsError}</div>
              : conversations.length === 0 ? <div className="empty-state"><Sparkles size={19} /><strong>No conversations yet</strong><p>Choose an AI consultant to start a chat. No trial timer or billing starts.</p></div>
                : <div className="recent-conversation-list">{conversations.slice(0, 5).map((conversation) => {
                  const consultant = astrologers.find((item) => item.slug === conversation.astrologerId);
                  if (!consultant) return null;
                  return <Link key={conversation.conversationId} href={`/chat/${consultant.slug}?conversation=${encodeURIComponent(conversation.conversationId)}`} className="recent-conversation-row">
                    <span className={`favorite-avatar avatar-${consultant.color}`}><img src={consultant.avatar} alt="" /></span>
                    <span><strong>{consultant.name}</strong><small>{conversation.lastMessage || conversation.title}</small></span>
                    <ArrowUpRight size={15} />
                  </Link>;
                })}</div>}
        </section>
        <section className="dash-section">
          <DashboardSectionHeading title="Suggestions to explore" subtitle="AI personas—not human astrologers." action={<Link href="/astrologers" className="text-link">See all <ArrowRight size={15} /></Link>} />
          <div className="favorite-list">{suggestedConsultants.map((consultant) => <Link key={consultant.id} href={`/astrologers/${consultant.slug}`} className="favorite-card">
            <div className={`favorite-avatar avatar-${consultant.color}`}><img src={consultant.avatar} alt="" /></div>
            <div><strong>{consultant.name}</strong><span>{consultant.specialty}</span></div>
            <Heart size={16} className="heart-icon" />
          </Link>)}</div>
        </section>
      </div>
      <aside className="dashboard-side-col">
        <section className="side-widget settings-widget">
          <div className="widget-heading"><h3>Account settings</h3><Settings2 size={17} /></div>
          <div className="settings-person">
            <img src={profile.photoURL ?? "/avatars/guest.svg"} alt="" onError={(event) => { event.currentTarget.src = "/avatars/guest.svg"; }} />
            <div><strong>{profile.displayName}</strong><span>{profile.email ?? profile.phoneNumber ?? (profile.accountType === "guest" ? "Anonymous guest" : "No contact method")}</span></div>
          </div>
          <Link className="settings-row" href="/login/setup">Edit profile <ArrowUpRight size={15} /></Link>
          <Link className="settings-row" href="/wallet">Wallet preview <ArrowUpRight size={15} /></Link>
        </section>
        <section className="side-widget mini-transactions">
          <div className="widget-heading"><h3>Payments</h3><span className="demo-pill">NOT CONNECTED</span></div>
          <div className="empty-state compact-empty"><strong>No transactions</strong><p>Payment and wallet transactions are not enabled. No fake payment records are shown.</p></div>
        </section>
      </aside>
    </div>
  </div></section>;
}
