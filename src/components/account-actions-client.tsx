"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { useStore } from "./store-provider";

export function AccountActionsClient() {
  const router = useRouter();
  const { syncActiveUser } = useStore();

  const handleLogout = async () => {
    await signOut();
    syncActiveUser(null); // Shared-device safety: wipes local draft list on logout (B12)
    router.push("/");
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-xl border border-[var(--border-strong)] bg-white hover:bg-[var(--error-soft)] hover:text-[var(--error)] hover:border-red-200 text-xs font-bold text-[var(--ink)] transition-colors"
    >
      <LogOut className="w-3.5 h-3.5" />
      <span>Sign out</span>
    </button>
  );
}
