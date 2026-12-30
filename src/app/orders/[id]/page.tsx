import Link from "next/link";
import { notFound } from "next/navigation";
import { getOptionalActor } from "@/server/context";
import { prisma } from "@/server/db";
import { isStaffRole } from "@/modules/orders/domain/lifecycle";
import { formatInrFromPaise } from "@/modules/pricing/domain/money";
import { OrderActionsClient } from "@/components/order-actions-client";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await getOptionalActor();
  if (!actor) {
    return (
      <div className="max-w-md mx-auto mt-6 bg-white rounded-2xl border p-6 text-center space-y-3">
        <p className="font-semibold text-[var(--ink)]">Sign in to view this order.</p>
        <Link href="/auth?next=/orders" className="inline-block px-5 py-2.5 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold">
          Sign in
        </Link>
      </div>
    );
  }

  const { id } = await params;
  const order = await prisma.order.findFirst({
    where: {
      id,
      ...(isStaffRole(actor.globalRole) ? {} : { organisationId: actor.organisationId }),
    },
    include: {
      lines: {
        include: {
          variant: {
            select: {
              minQty: true,
              stepQty: true,
              defaultMode: true,
              product: { select: { slug: true } },
            },
          },
        },
      },
      deliveries: { include: { lines: true }, orderBy: { createdAt: "desc" } },
      discrepancies: { orderBy: { createdAt: "desc" } },
      seller: { select: { legalName: true, address: true } },
    },
  });
  if (!order) notFound();

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <Link href="/orders" className="text-xs font-semibold text-[var(--brand-orange-action)] hover:underline">
            ← Back to Orders
          </Link>
          <h1 className="font-display font-bold text-2xl text-[var(--ink)] tabular-nums mt-1">
            {order.reference}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[var(--brand-orange-soft)] text-[var(--brand-orange-action)] text-xs font-bold">
            {order.status.replace(/_/g, " ")}
          </span>
          <span className="px-3 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--ink)] text-xs font-bold">
            {order.paymentMethod} • {order.paymentStatus}
          </span>
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-1 text-sm">
        <div className="text-xs font-bold text-[var(--text-muted)] uppercase">Delivery Address</div>
        <div className="font-semibold text-[var(--ink)]">{order.addressSnapshot}</div>
        <div className="text-xs text-[var(--text-muted)] pt-1">Seller: {order.seller.legalName}</div>
      </section>

      <section className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border)] font-display font-bold text-sm text-[var(--ink)]">
          Order Lines & Receipt Reconciliation
        </div>
        <div className="divide-y divide-[var(--border)]">
          {order.lines.map((l) => (
            <div key={l.id} className="p-3.5 flex items-start justify-between gap-3 text-sm">
              <div>
                <div className="font-bold text-[var(--ink)]">{l.nameSnapshot}</div>
                <div className="text-xs text-[var(--text-muted)]">{l.skuSnapshot}</div>
                <div className="text-xs mt-1 tabular-nums">
                  Ordered: <strong>{l.qtyOrdered.toString()}</strong> {l.unit} · Delivered:{" "}
                  <strong className="text-[var(--success)]">{l.qtyDelivered.toString()}</strong> {l.unit}
                </div>
              </div>
              <div className="text-right font-bold text-[var(--ink)] tabular-nums shrink-0">
                {formatInrFromPaise(l.lineTotalPaise)}
              </div>
            </div>
          ))}
        </div>
        <dl className="p-4 bg-[var(--canvas)] border-t border-[var(--border)] space-y-1.5 text-sm tabular-nums">
          <div className="flex justify-between">
            <dt className="text-[var(--text-muted)]">Items subtotal</dt>
            <dd className="font-semibold">{formatInrFromPaise(order.itemsSubtotalPaise)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--text-muted)]">Freight</dt>
            <dd className="font-semibold">{formatInrFromPaise(order.freightPaise)}</dd>
          </div>
          {order.taxPaise > 0 && (
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Tax</dt>
              <dd className="font-semibold">{formatInrFromPaise(order.taxPaise)}</dd>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-[var(--border)] font-bold text-base text-[var(--ink)]">
            <dt>Total payable</dt>
            <dd>{formatInrFromPaise(order.totalPaise)}</dd>
          </div>
        </dl>
      </section>

      {order.deliveries.length > 0 && (
        <section className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-2">
          <h2 className="font-display font-bold text-sm text-[var(--ink)]">Delivery Movements</h2>
          {order.deliveries.map((d) => (
            <div key={d.id} className="text-xs border-t border-[var(--border)] pt-2 first:border-0 first:pt-0">
              <strong className="text-[var(--ink)] tabular-nums">{d.reference}</strong>
              {d.vehicleNo && ` · Vehicle ${d.vehicleNo}`} · {d.createdAt.toLocaleString("en-IN")}
              <div className="text-[var(--text-muted)] mt-0.5">
                {d.lines.map((dl) => `${dl.qtyDelivered.toString()} received`).join(", ")}
              </div>
            </div>
          ))}
        </section>
      )}

      {order.discrepancies.length > 0 && (
        <section className="bg-white rounded-2xl border border-amber-200 p-4 space-y-2">
          <h2 className="font-display font-bold text-sm text-[var(--warning)]">Reported Discrepancies</h2>
          {order.discrepancies.map((disc) => (
            <div key={disc.id} className="text-xs border-t border-[var(--border)] pt-2 first:border-0 first:pt-0">
              <strong className="text-[var(--ink)]">{disc.kind}</strong> · {disc.status}
              {disc.qtyAffected && ` (${disc.qtyAffected.toString()})`} — {disc.notes}
            </div>
          ))}
        </section>
      )}

      <OrderActionsClient
        orderId={order.id}
        lines={order.lines.map((l) => ({
          variantId: l.variantId,
          sku: l.skuSnapshot,
          productSlug: l.variant?.product.slug ?? "",
          name: l.nameSnapshot,
          unit: l.unit,
          minQty: l.variant?.minQty.toString() ?? "1",
          stepQty: l.variant?.stepQty.toString() ?? "1",
          qty: l.qtyOrdered.toString(),
          mode: l.variant?.defaultMode ?? "RFQ",
        }))}
      />
    </div>
  );
}
