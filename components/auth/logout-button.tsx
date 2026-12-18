"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";

export function LogoutButton() {
  const router = useRouter();
  const { logout, busy } = useAuth();
  const [message, setMessage] = useState("");

  async function handleLogout() {
    setMessage("");
    try {
      await logout();
      router.replace("/login");
    } catch {
      setMessage("Sign out could not be completed. Please try again.");
    }
  }

  return <div className="logout-control">
    <button className="button button-outline logout-button" type="button" onClick={handleLogout} disabled={busy}>
      <LogOut size={15} />{busy ? "Signing out…" : "Sign out"}
    </button>
    {message && <span role="alert" className="auth-feedback">{message}</span>}
  </div>;
}
