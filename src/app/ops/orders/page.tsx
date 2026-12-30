import { prisma } from "@/server/db";
import { OpsClientTools } from "@/components/ops-client";

export const dynamic = "force-dynamic";

export default async function OpsOrdersPage() {
  const [orders, discrepancies] = await Promise.all([
    prisma.order.findMany({ include: { lines: true }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.discrepancy.findMany({ include: { order: { select: { reference: true } } }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  return (
    <div className="space-y-5">
      <h1 className="font-display font-bold text-2xl text-[var(--ink)]">Orders & Fulfilment</h1>
      <OpsClientTools
        orders={orders.map((o) => ({
          id: o.id,
          reference: o.reference,
          status: o.status,
          lines: o.lines.map((l) => ({
            id: l.id,
            skuSnapshot: l.skuSnapshot,
            unit: l.unit,
            qtyOrdered: l.qtyOrdered.toString(),
            qtyDelivered: l.qtyDelivered.toString(),
          })),
        }))}
        rfqs={[]}
      />
      {discrepancies.length > 0 && (
        <section className="bg-white rounded-2xl border border-amber-200 p-4 space-y-2 text-xs">
          <h2 className="font-display font-bold text-base text-[var(--warning)]">Open Discrepancies</h2>
          {discrepancies.map((d) => (
            <div key={d.id} className="border-t pt-2 first:border-0 first:pt-0">
              <strong>{d.order.reference}</strong> · {d.kind} ({d.status}) — {d.notes}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
