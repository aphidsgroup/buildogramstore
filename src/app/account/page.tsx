import Link from "next/link";
import { MapPin, ClipboardList, FileText, ShieldCheck } from "lucide-react";
import { getOptionalActor } from "@/server/context";
import { isStaffRole } from "@/modules/orders/domain/lifecycle";
import { AccountActionsClient } from "@/components/account-actions-client";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const actor = await getOptionalActor();

  if (!actor) {
    return (
      <div className="max-w-md mx-auto mt-4 bg-white rounded-2xl border border-[var(--border)] p-6 text-center space-y-4">
        <h1 className="font-display font-bold text-xl text-[var(--ink)]">Your Buildogram.store account</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Sign in to manage Chennai delivery sites, review formal quotations, track partial deliveries and reorder with refreshed prices.
        </p>
        <Link
          href="/auth?next=/account"
          className="inline-flex items-center justify-center w-full h-12 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold"
        >
          Sign in or create account
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <section className="bg-white rounded-2xl border border-[var(--border)] p-5 flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-xl text-[var(--ink)]">{actor.name}</h1>
          <p className="text-sm text-[var(--text-muted)]">{actor.email}</p>
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--ink)]">
            Workspace: {actor.organisationName}
          </div>
        </div>
        <AccountActionsClient />
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link href="/sites" className="bg-white rounded-2xl border border-[var(--border)] p-4 flex items-center gap-3 hover:border-[var(--brand-orange-border)]">
          <MapPin className="w-5 h-5 text-[var(--brand-orange-action)] shrink-0" />
          <div>
            <div className="font-bold text-sm text-[var(--ink)]">Saved delivery sites</div>
            <div className="text-xs text-[var(--text-muted)]">Manage Chennai PIN codes & site contacts</div>
          </div>
        </Link>
        <Link href="/orders" className="bg-white rounded-2xl border border-[var(--border)] p-4 flex items-center gap-3 hover:border-[var(--brand-orange-border)]">
          <ClipboardList className="w-5 h-5 text-[var(--brand-orange-action)] shrink-0" />
          <div>
            <div className="font-bold text-sm text-[var(--ink)]">Orders & deliveries</div>
            <div className="text-xs text-[var(--text-muted)]">Track dispatch & partial receipts</div>
          </div>
        </Link>
        <Link href="/quotes" className="bg-white rounded-2xl border border-[var(--border)] p-4 flex items-center gap-3 hover:border-[var(--brand-orange-border)]">
          <FileText className="w-5 h-5 text-[var(--brand-orange-action)] shrink-0" />
          <div>
            <div className="font-bold text-sm text-[var(--ink)]">Quote requests (RFQ)</div>
            <div className="text-xs text-[var(--text-muted)]">Submit BOQ lists & accept revisions</div>
          </div>
        </Link>
        {isStaffRole(actor.globalRole) && (
          <Link href="/ops" className="bg-[var(--ink)] text-white rounded-2xl p-4 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[var(--brand-orange)] shrink-0" />
            <div>
              <div className="font-bold text-sm">Operations Console</div>
              <div className="text-xs text-slate-300">Orders, quotes, CSV preview & audit log</div>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}
