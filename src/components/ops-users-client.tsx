"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export function OpsUsersClient({
  users,
}: {
  users: { id: string; name: string; email: string; globalRole: string; createdAt: string }[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");

  const changeRole = async (userId: string, globalRole: string) => {
    setMsg("");
    const res = await fetch("/api/v1/ops/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, globalRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data?.error?.message || "Role update denied.");
      return;
    }
    setMsg(`Updated ${data.user.email} to ${data.user.globalRole}.`);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {msg && <div className="rounded-xl bg-[var(--info-soft)] border border-blue-200 px-3 py-2 text-xs font-semibold text-[var(--info)]">{msg}</div>}
      <div className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-[var(--surface-subtle)] border-b uppercase text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-2.5">User</th>
              <th className="px-4 py-2.5">Email</th>
              <th className="px-4 py-2.5">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2.5 font-bold text-[var(--ink)]">{u.name}</td>
                <td className="px-4 py-2.5">{u.email}</td>
                <td className="px-4 py-2.5">
                  <select
                    value={u.globalRole}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    aria-label={`Role for ${u.email}`}
                    className="h-8 px-2 rounded-lg border bg-[var(--surface-subtle)] font-bold"
                  >
                    <option value="USER">USER (Buyer)</option>
                    <option value="PROCUREMENT_STAFF">PROCUREMENT_STAFF</option>
                    <option value="FULFILMENT_STAFF">FULFILMENT_STAFF</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
