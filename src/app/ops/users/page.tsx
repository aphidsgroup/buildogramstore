import { prisma } from "@/server/db";
import { OpsUsersClient } from "@/components/ops-users-client";

export const dynamic = "force-dynamic";

export default async function OpsUsersPage() {
  const [users, audits] = await Promise.all([
    prisma.user.findMany({ select: { id: true, name: true, email: true, globalRole: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.auditEvent.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
  ]);

  return (
    <div className="space-y-5">
      <h1 className="font-display font-bold text-2xl text-[var(--ink)]">Users, Roles & Audit Log</h1>
      <OpsUsersClient users={users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))} />
      <section className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
        <div className="px-4 py-3 border-b font-display font-bold text-base text-[var(--ink)]">Full Audit History</div>
        <div className="divide-y divide-[var(--border)] text-xs">
          {audits.map((e) => (
            <div key={e.id} className="px-4 py-2.5 flex items-start justify-between gap-2">
              <div><strong className="text-[var(--ink)]">{e.action}</strong> — {e.summary}</div>
              <span className="text-[var(--text-muted)] shrink-0 tabular-nums">{e.createdAt.toLocaleString("en-IN")}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
