import Link from "next/link";
import { ClipboardList, FileText } from "lucide-react";
import { getOptionalActor } from "@/server/context";
import { prisma } from "@/server/db";
import { formatInrFromPaise } from "@/modules/pricing/domain/money";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const actor = await getOptionalActor();
  if (!actor) {
    return (
      <div className="max-w-md mx-auto mt-6 bg-white rounded-2xl border border-[var(--border)] p-6 text-center space-y-3">
        <ClipboardList className="w-10 h-10 text-[var(--text-muted)] mx-auto" />
        <h1 className="font-display font-bold text-xl text-[var(--ink)]">Your Orders & Quotes</h1>
        <p className="text-sm text-[var(--text-muted)]">Sign in to track deliveries, review quotations and reorder.</p>
        <Link href="/auth?next=/orders" className="inline-flex items-center justify-center w-full h-11 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold">
          Sign in
        </Link>
      </div>
    );
  }

  const orders = await prisma.order.findMany({
    where: { organisationId: actor.organisationId },
    include: { lines: true, deliveries: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)]">Orders</h1>
        <Link
          href="/quotes"
          className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-full border border-[var(--border-strong)] bg-white text-xs font-bold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
        >
          <FileText className="w-3.5 h-3.5 text-[var(--brand-orange-action)]" />
          View Quotes & RFQs
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[var(--border)] p-8 text-center space-y-3">
          <p className="font-semibold text-[var(--ink)]">No orders placed yet.</p>
          <Link href="/" className="inline-block px-5 py-2.5 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold">
            Browse materials
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/orders/${o.id}`}
              className="block bg-white rounded-2xl border border-[var(--border)] p-4 hover:border-[var(--brand-orange-border)] transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-base text-[var(--ink)] tabular-nums">
                    {o.reference}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    {o.lines.length} line(s) · PIN {o.pinCodeSnapshot} · {o.createdAt.toLocaleDateString("en-IN")}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display font-bold text-base text-[var(--ink)] tabular-nums">
                    {formatInrFromPaise(o.totalPaise)}
                  </div>
                  <div className="text-[11px] font-bold text-[var(--text-muted)]">
                    {o.status.replace(/_/g, " ")} · {o.paymentStatus}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
