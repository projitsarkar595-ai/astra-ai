"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ChevronUp, LoaderCircle, MessageSquarePlus, RefreshCw, Send, ShieldCheck, Sparkles } from "lucide-react";
import type { Astrologer } from "@/types";
import type { ChatLanguage, ConversationListItem, ConversationMessage } from "@/types/chat";
import { BirthInformationForm } from "@/components/chat/birth-information-form";

interface Props {
  consultant: Astrologer;
  initialConversationId?: string;
}

interface ConversationResponse {
  conversation?: ConversationListItem;
  conversations?: ConversationListItem[];
  messages?: ConversationMessage[];
  hasMore?: boolean;
  error?: string;
}

const languageLabels: Record<ChatLanguage, string> = { en: "English", hi: "हिन्दी", bn: "বাংলা" };
const suggestions = [
  "Tell me about my career.",
  "What is relationship compatibility?",
  "Explain my zodiac sign.",
  "What is numerology?",
];

export function AstroChat({ consultant, initialConversationId }: Props) {
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<ConversationListItem | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [language, setLanguage] = useState<ChatLanguage>("en");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [retryMessage, setRetryMessage] = useState<{ text: string; messageId: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function loadConversationList() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/conversations?astrologerId=${encodeURIComponent(consultant.slug)}`, { cache: "no-store" });
        const result = await response.json() as ConversationResponse;
        if (!response.ok) throw new Error(result.error ?? "Conversations could not be loaded.");
        const items = result.conversations ?? [];
        if (!active) return;
        setConversations(items);
        const initial = items.find((item) => item.conversationId === initialConversationId);
        if (initial) await loadConversation(initial, active);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Conversations could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadConversationList();
    return () => { active = false; };
  }, [consultant.slug, initialConversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  async function loadConversation(conversation: ConversationListItem, active = true) {
    setLoadingConversation(true);
    setError("");
    setSelectedConversation(conversation);
    setMessages([]);
    setHasMore(false);
    setLanguage(conversation.preferredLanguage);
    try {
      const response = await fetch(`/api/conversations/${encodeURIComponent(conversation.conversationId)}`, { cache: "no-store" });
      const result = await response.json() as ConversationResponse;
      if (!response.ok) throw new Error(result.error ?? "Conversation could not be loaded.");
      if (active) {
        setMessages(result.messages ?? []);
        setHasMore(Boolean(result.hasMore));
        router.replace(`/chat/${consultant.slug}?conversation=${encodeURIComponent(conversation.conversationId)}`, { scroll: false });
      }
    } catch (loadError) {
      if (active) setError(loadError instanceof Error ? loadError.message : "Conversation could not be loaded.");
    } finally {
      if (active) setLoadingConversation(false);
    }
  }

  async function createConversation() {
    setError("");
    setLoadingConversation(true);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ astrologerId: consultant.slug, language }),
      });
      const result = await response.json() as ConversationResponse;
      if (!response.ok || !result.conversation) throw new Error(result.error ?? "A new conversation could not be created.");
      const newConversation = result.conversation;
      setConversations((items) => [newConversation, ...items]);
      await loadConversation(newConversation);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "A new conversation could not be created.");
      setLoadingConversation(false);
    }
  }

  async function loadOlderMessages() {
    if (!selectedConversation || !hasMore || loadingOlder || messages.length === 0) return;
    setLoadingOlder(true);
    setError("");
    try {
      const firstSequence = messages[0].sequence;
      const response = await fetch(
        `/api/conversations/${encodeURIComponent(selectedConversation.conversationId)}?beforeSequence=${firstSequence}`,
        { cache: "no-store" },
      );
      const result = await response.json() as ConversationResponse;
      if (!response.ok) throw new Error(result.error ?? "Earlier messages could not be loaded.");
      setMessages((items) => [...(result.messages ?? []), ...items]);
      setHasMore(Boolean(result.hasMore));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Earlier messages could not be loaded.");
    } finally {
      setLoadingOlder(false);
    }
  }

  async function sendMessage(event?: React.FormEvent<HTMLFormElement>, retry?: { text: string; messageId: string }) {
    event?.preventDefault();
    if (!selectedConversation || sending || loadingConversation) return;
    const text = (retry?.text ?? draft).trim();
    if (!text) return;
    const messageId = retry?.messageId ?? crypto.randomUUID();
    const assistantId = `assistant-${messageId}`;
    setDraft("");
    setError("");
    setRetryMessage(null);
    setSending(true);

    if (!retry) {
      const timestamp = new Date().toISOString();
      setMessages((items) => [
        ...items,
        { messageId, sequence: Math.max(0, ...items.map((item) => item.sequence)) + 1, role: "user", content: text, createdAt: timestamp, status: "complete", language },
        { messageId: assistantId, sequence: Math.max(0, ...items.map((item) => item.sequence)) + 2, role: "assistant", content: "", createdAt: timestamp, status: "pending", language },
      ]);
    } else {
      setMessages((items) => items.map((item) => item.messageId === assistantId
        ? { ...item, content: "", status: "pending" }
        : item));
    }

    try {
      const response = await fetch(`/api/conversations/${encodeURIComponent(selectedConversation.conversationId)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "text/event-stream" },
        body: JSON.stringify({ text, language, messageId }),
      });
      if (!response.ok || !response.body) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error ?? "Your message could not be sent.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let completed = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";
        for (const frame of frames) {
          const eventName = frame.match(/^event:\s*(.+)$/m)?.[1]?.trim();
          const dataLine = frame.match(/^data:\s*(.+)$/m)?.[1];
          if (!eventName || !dataLine) continue;
          const data = JSON.parse(dataLine) as { text?: string; status?: string; message?: string; retryable?: boolean };
          if (eventName === "delta" && typeof data.text === "string") {
            setMessages((items) => items.map((item) => item.messageId === assistantId
              ? { ...item, content: item.content + data.text }
              : item));
          } else if (eventName === "done") {
            completed = true;
            setMessages((items) => items.map((item) => item.messageId === assistantId
              ? { ...item, status: data.status === "fallback" ? "fallback" : "complete" }
              : item));
          } else if (eventName === "error") {
            throw new Error(data.message ?? "The response could not be generated.");
          }
        }
      }
      if (!completed) throw new Error("The connection ended before the response was complete. You can retry.");
      setConversations((items) => items.map((item) => item.conversationId === selectedConversation.conversationId
        ? { ...item, lastMessage: text, updatedAt: new Date().toISOString() }
        : item));
    } catch (sendError) {
      const message = sendError instanceof Error ? sendError.message : "Your message could not be sent.";
      setError(message);
      setRetryMessage({ text, messageId });
      setMessages((items) => {
        const hasAssistant = items.some((item) => item.messageId === assistantId);
        if (!hasAssistant) {
          const timestamp = new Date().toISOString();
          return [
            ...items,
            { messageId, sequence: Math.max(0, ...items.map((item) => item.sequence)) + 1, role: "user", content: text, createdAt: timestamp, status: "complete", language },
            { messageId: assistantId, sequence: Math.max(0, ...items.map((item) => item.sequence)) + 2, role: "assistant", content: "", createdAt: timestamp, status: "failed", language },
          ];
        }
        return items.map((item) => item.messageId === assistantId ? { ...item, status: "failed" } : item);
      });
    } finally {
      setSending(false);
      void refreshConversations();
    }
  }

  async function refreshConversations() {
    try {
      const response = await fetch(`/api/conversations?astrologerId=${encodeURIComponent(consultant.slug)}`, { cache: "no-store" });
      if (!response.ok) return;
      const result = await response.json() as ConversationResponse;
      if (result.conversations) setConversations(result.conversations);
    } catch {
      setError("Conversation list could not be refreshed.");
    }
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <div className="chat-layout">
      <section className="chat-panel" aria-label={`Chat with AI consultant ${consultant.name}`}>
        <header className="chat-header">
          <button type="button" className="chat-back icon-button" onClick={() => router.push("/astrologers")} aria-label="Back to consultants">
            <ArrowLeft size={18} />
          </button>
          <div className={`chat-avatar avatar-${consultant.color}`}><img src={consultant.avatar} alt="" /></div>
          <div className="chat-person">
            <strong>{consultant.name}</strong>
            <span><span className="status-dot" /> AI consultant · {consultant.specialty}</span>
          </div>
          <label className="chat-language">
            <span className="sr-only">Response language</span>
            <select value={language} onChange={(event) => setLanguage(event.target.value as ChatLanguage)} aria-label="Response language">
              {Object.entries(languageLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </label>
        </header>
        <div className="chat-disclosure"><ShieldCheck size={15} /> AI-generated conversation. Interpretive guidance only; not a human astrologer or guaranteed prediction.</div>
        <div className="chat-session-note">No paid timer, wallet deduction, or billing is active in this phase.</div>
        {loading || loadingConversation ? (
          <div className="chat-empty-state" role="status"><LoaderCircle className="spin" size={20} /> Loading conversation…</div>
        ) : selectedConversation ? (
          <>
            <div className="chat-conversation-heading">
              <span>{selectedConversation.title === "New conversation" ? `Conversation with ${consultant.name}` : selectedConversation.title}</span>
              <button type="button" onClick={() => void createConversation()} disabled={sending}>
                <MessageSquarePlus size={14} /> New conversation
              </button>
            </div>
            <div className="message-list" ref={conversationRef} aria-live="polite">
              {hasMore && (
                <button type="button" className="load-older-button" onClick={() => void loadOlderMessages()} disabled={loadingOlder}>
                  {loadingOlder ? <LoaderCircle size={13} className="spin" /> : <ChevronUp size={13} />}
                  Load earlier messages
                </button>
              )}
              {messages.length === 0 && (
                <div className="chat-empty-state">
                  <Sparkles size={20} />
                  <strong>Start with what is on your mind.</strong>
                  <span>Your messages are stored privately in your account.</span>
                </div>
              )}
              {messages.map((message) => {
                const sourceMessageId = message.messageId.replace(/^assistant-/, "");
                const sourceMessage = messages.find((candidate) => candidate.messageId === sourceMessageId && candidate.role === "user");
                const retry = retryMessage?.messageId === sourceMessageId
                  ? retryMessage
                  : sourceMessage ? { messageId: sourceMessage.messageId, text: sourceMessage.content } : null;
                return (
                  <div key={message.messageId} className={`message-row ${message.role === "user" ? "from-user" : ""}`}>
                    {message.role === "assistant" && <div className={`message-avatar avatar-${consultant.color}`}><img src={consultant.avatar} alt="" /></div>}
                    <div className="message-content">
                      {message.content && <div className="message-bubble">{message.content}</div>}
                      {message.status === "pending" && <div className="message-bubble pending-bubble"><span className="typing-dots"><i /><i /><i /></span><span>AI consultant is thinking…</span></div>}
                      {message.status === "failed" && (
                        <div className="message-bubble failed-bubble">
                          Response unavailable.
                          {retry && (
                            <button type="button" onClick={() => void sendMessage(undefined, retry)} disabled={sending}>
                              <RefreshCw size={13} /> Retry
                            </button>
                          )}
                        </div>
                      )}
                      {message.content && <span className="message-time">{formatMessageTime(message.createdAt)}</span>}
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
            {messages.length === 0 && (
              <div className="chat-suggestions" aria-label="Suggested questions">
                {suggestions.map((suggestion) => (
                  <button type="button" key={suggestion} onClick={() => setDraft(suggestion)}>{suggestion}</button>
                ))}
              </div>
            )}
            {error && <p className="chat-error" role="alert"><AlertCircle size={14} />{error}</p>}
            <form className="chat-compose" onSubmit={(event) => void sendMessage(event)}>
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Write a thoughtful question…"
                aria-label="Message to AI consultant"
                maxLength={2000}
                disabled={sending || !selectedConversation}
                rows={1}
              />
              <button type="submit" className="send-button" aria-label="Send message" disabled={sending || !draft.trim()}>
                {sending ? <LoaderCircle size={17} className="spin" /> : <Send size={17} />}
              </button>
            </form>
            <p className="chat-compose-help">Enter to send · Shift + Enter for a new line · 2,000 characters maximum</p>
          </>
        ) : (
          <div className="chat-start-state">
            <Sparkles size={23} />
            <h2>Start a conversation with {consultant.name}</h2>
            <p>Ask a question to begin. This AI consultant offers reflective guidance and does not calculate birth charts.</p>
            <button type="button" className="button button-primary" onClick={() => void createConversation()} disabled={loadingConversation}>
              <MessageSquarePlus size={15} /> Start a conversation
            </button>
            {conversations.length > 0 && <span>Or choose one of your previous conversations from the list.</span>}
            {error && <p className="chat-error" role="alert"><AlertCircle size={14} />{error}</p>}
          </div>
        )}
      </section>
      <aside className="chat-sidebar">
        <div className="chat-history-card">
          <div className="chat-history-heading"><span className="eyebrow">YOUR CONVERSATIONS</span><button type="button" onClick={() => void createConversation()} aria-label="Start a new conversation" disabled={sending || loadingConversation}><MessageSquarePlus size={15} /></button></div>
          {loading && <p className="chat-history-empty">Loading…</p>}
          {!loading && conversations.length === 0 && <p className="chat-history-empty">Your saved conversations will appear here.</p>}
          <div className="chat-history-list">
            {conversations.map((conversation) => (
              <button
                type="button"
                key={conversation.conversationId}
                className={`chat-history-item ${selectedConversation?.conversationId === conversation.conversationId ? "selected" : ""}`}
                onClick={() => void loadConversation(conversation)}
                disabled={sending || loadingConversation}
              >
                <strong>{conversation.title}</strong>
                <span>{conversation.lastMessage || "No messages yet"}</span>
                <small>{formatMessageTime(conversation.updatedAt)}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="chat-sidebar-note"><Sparkles size={16} /><p>Take what resonates. Astrology is interpretive guidance, not a guarantee of future events.</p></div>
        <BirthInformationForm />
      </aside>
    </div>
  );
}

function formatMessageTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
}
