import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getOptionalActor } from "@/server/context";
import { isStaffRole } from "@/modules/orders/domain/lifecycle";
import { OpsShell } from "@/components/ops-shell";

export const dynamic = "force-dynamic";

export default async function OpsLayout({ children }: { children: React.ReactNode }) {
  const actor = await getOptionalActor();
  if (!actor || !isStaffRole(actor.globalRole)) {
    return (
      <div className="max-w-md mx-auto mt-8 bg-white rounded-2xl border border-[var(--border)] p-6 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-[var(--error)] mx-auto" />
        <h1 className="font-display font-bold text-xl text-[var(--ink)]">
          Operations Access Required
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Sign in with an authorised Buildogram.store staff account to access the Admin, CMS & SEO dashboard.
        </p>
        <div className="flex gap-2 justify-center">
          <Link href="/auth?next=/ops" className="px-5 py-2.5 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold">
            Sign in
          </Link>
          <Link href="/" className="px-5 py-2.5 rounded-xl border border-[var(--border-strong)] text-[var(--ink)] text-sm font-bold">
            Storefront
          </Link>
        </div>
      </div>
    );
  }

  return (
    <OpsShell actorEmail={actor.email} actorRole={actor.globalRole}>
      {children}
    </OpsShell>
  );
}
