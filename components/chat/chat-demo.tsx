"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MoreHorizontal, Send, ShieldCheck, Sparkles } from "lucide-react";
import type { Astrologer, Message } from "@/types";

const starters: Record<string, Message[]> = {
  "acharya-dev": [
    { id: "1", sender: "consultant", text: "Welcome. What would you like to reflect on today? We can explore a theme from Vedic astrology together.", time: "10:42 AM" },
    { id: "2", sender: "user", text: "I’m at a point of change in my work. How should I think about it?", time: "10:43 AM" },
    { id: "3", sender: "consultant", text: "Change can invite us to notice what feels meaningful, not just what feels familiar. We could begin with the strengths you want to bring into your next chapter.", time: "10:43 AM" },
  ],
  meera: [
    { id: "1", sender: "consultant", text: "Hi, I’m glad you’re here. This is a gentle space to explore what’s on your mind—where would you like to begin?", time: "10:42 AM" },
    { id: "2", sender: "user", text: "I’d like to understand why I find it hard to ask for what I need.", time: "10:43 AM" },
    { id: "3", sender: "consultant", text: "That’s a thoughtful thing to notice. What would it feel like to imagine asking for one small thing, without judging the answer?", time: "10:43 AM" },
  ],
  vikram: [
    { id: "1", sender: "consultant", text: "Hello. We can work through a career question one step at a time. What decision or goal is on your mind?", time: "10:42 AM" },
    { id: "2", sender: "user", text: "I’m thinking about learning something new but don’t know where to start.", time: "10:43 AM" },
    { id: "3", sender: "consultant", text: "A practical first step is to name the outcome you want. What would you like to be able to do three months from now?", time: "10:43 AM" },
  ],
  tara: [
    { id: "1", sender: "consultant", text: "Take a breath and settle in. Would a reflective prompt or a tarot-inspired symbol help you explore what’s present for you?", time: "10:42 AM" },
    { id: "2", sender: "user", text: "A prompt would be nice.", time: "10:43 AM" },
    { id: "3", sender: "consultant", text: "Try this: what are you ready to release, and what would you like to make room for? There’s no right answer—just notice what comes up.", time: "10:43 AM" },
  ],
  aryan: [
    { id: "1", sender: "consultant", text: "Welcome. I can explain numerology concepts in a simple, reflective way. Which number or idea are you curious about?", time: "10:42 AM" },
    { id: "2", sender: "user", text: "What does a life path number mean?", time: "10:43 AM" },
    { id: "3", sender: "consultant", text: "In numerology, it’s a symbolic theme people use for reflection—not a fixed prediction. Would you like a quick overview of how it’s calculated?", time: "10:43 AM" },
  ],
};

export function ChatDemo({ consultant }: { consultant: Astrologer }) {
  const [messages, setMessages] = useState(starters[consultant.slug] ?? starters.meera);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((items) => [...items, { id: `${Date.now()}`, sender: "user", text, time: "Now" }]);
    setDraft("");
    setNotice("This is a demo chat. No live AI response is connected.");
  }
  return (
    <div className="chat-layout">
      <section className="chat-panel">
        <header className="chat-header">
          <Link href="/astrologers" className="chat-back" aria-label="Back to consultants"><ArrowLeft size={18} /></Link>
          <div className={`chat-avatar avatar-${consultant.color}`}><img src={consultant.avatar} alt="" /></div>
          <div className="chat-person"><strong>{consultant.name}</strong><span><span className="status-dot" /> AI consultant · Demo</span></div>
          <button className="icon-button" aria-label="More options" onClick={() => setNotice("More options are not available in this demo.")}><MoreHorizontal size={20} /></button>
        </header>
        <div className="chat-disclosure"><ShieldCheck size={15} /> AI-generated demo conversation. Not a human astrologer or live service.</div>
        <div className="chat-date">TODAY · DEMO SESSION</div>
        <div className="message-list" aria-live="polite">
          {messages.map((message) => <div key={message.id} className={`message-row ${message.sender === "user" ? "from-user" : ""}`}>
            {message.sender === "consultant" && <div className={`message-avatar avatar-${consultant.color}`}><img src={consultant.avatar} alt="" /></div>}
            <div className="message-content"><div className="message-bubble">{message.text}</div><span className="message-time">{message.time}</span></div>
          </div>)}
          <div className="typing-row"><span className="typing-dots"><i /><i /><i /></span><span>Demo typing indicator</span></div>
        </div>
        <form className="chat-compose" onSubmit={sendMessage}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a thoughtful question…" aria-label="Message" />
          <button type="submit" className="send-button" aria-label="Send message"><Send size={17} /></button>
        </form>
        {notice && <p className="chat-inline-notice"><Sparkles size={14} />{notice}</p>}
      </section>
      <aside className="chat-sidebar">
        <div className="session-card">
          <span className="eyebrow">YOUR DEMO SESSION</span>
          <div className="session-time">08:00 <span>min</span></div>
          <p>Sample timer only. No charges or wallet deductions.</p>
          <div className="session-divider" />
          <div className="wallet-line"><span>Demo wallet balance</span><strong>₹120</strong></div>
          <Link href="/wallet" className="text-link">View demo wallet <ArrowLeft size={14} className="arrow-turn" /></Link>
          <div className="session-divider" />
          <div className="session-rate"><span>Illustrative rate</span><strong>₹{consultant.rate} / min</strong></div>
          <p className="billing-note">Rates shown for illustration only. Pricing would be shown before any real session.</p>
          <Link href="/astrologers" className="button button-outline button-full">End demo consultation</Link>
        </div>
        <div className="chat-sidebar-note"><Sparkles size={16} /><p>Take what resonates. Astrology is for reflection, not a guarantee of future events.</p></div>
      </aside>
    </div>
  );
}
