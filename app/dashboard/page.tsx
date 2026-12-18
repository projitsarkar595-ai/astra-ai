import { redirect } from "next/navigation";
import { getRequestSession } from "@/lib/auth/session";
import { getUserProfile } from "@/lib/users/profile";
import { DashboardContent } from "@/components/dashboard/dashboard-content";

export const runtime = "nodejs";

export default async function DashboardPage() {
  const session = await getRequestSession();
  if (!session) redirect("/login?next=%2Fdashboard");

  const profile = await getUserProfile(session.uid);
  if (!profile) redirect("/login?next=%2Fdashboard");

  return <DashboardContent profile={{ ...profile, role: session.role }} />;
}
