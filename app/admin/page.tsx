import { redirect } from "next/navigation";
import { getRequestSession } from "@/lib/auth/session";
import { getUserProfile } from "@/lib/users/profile";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const runtime = "nodejs";

export default async function AdminPage() {
  const session = await getRequestSession();
  if (!session) redirect("/login?next=%2Fadmin");
  if (session.role !== "admin") redirect("/dashboard?error=admin-required");

  const profile = await getUserProfile(session.uid);
  if (!profile) redirect("/login?next=%2Fadmin");

  return <div className="admin-page"><AdminDashboard displayName={profile.displayName} /></div>;
}
