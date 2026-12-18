import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAstrologer } from "@/data/astrologers";
import { AstroChat } from "@/components/chat/astro-chat";
import { getRequestSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ conversation?: string }>;
}) {
  const { slug } = await params;
  const consultant = getAstrologer(slug);
  if (!consultant) notFound();
  const session = await getRequestSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/chat/${slug}`)}`);
  const { conversation } = await searchParams;
  return (
    <section className="chat-page">
      <div className="container chat-container">
        <div className="chat-page-top">
          <Link href={`/astrologers/${slug}`} className="back-link"><ArrowLeft size={15} /> Profile</Link>
          <span>AI ASTRO <i>·</i> PRIVATE AI CHAT</span>
        </div>
        <AstroChat consultant={consultant} initialConversationId={conversation} />
      </div>
    </section>
  );
}
