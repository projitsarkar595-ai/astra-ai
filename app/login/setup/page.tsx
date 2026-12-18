import { DemoAuth } from "@/components/auth/demo-auth";
import { sanitizeReturnTo } from "@/lib/auth/redirect";

export default async function ProfileSetupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const returnTo = sanitizeReturnTo(next);
  return <section className="auth-page"><div className="container auth-standalone"><DemoAuth step="setup" returnTo={returnTo} /></div></section>;
}
