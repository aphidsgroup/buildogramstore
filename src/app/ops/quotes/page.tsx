import { prisma } from "@/server/db";
import { OpsClientTools } from "@/components/ops-client";

export const dynamic = "force-dynamic";

export default async function OpsQuotesPage() {
  const rfqs = await prisma.quoteRequest.findMany({
    include: { lines: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-5">
      <h1 className="font-display font-bold text-2xl text-[var(--ink)]">RFQs & Quotations</h1>
      <OpsClientTools
        orders={[]}
        rfqs={rfqs.map((r) => ({
          id: r.id,
          reference: r.reference,
          status: r.status,
          lines: r.lines.map((l) => ({
            customName: l.customName,
            unit: l.unit,
            qty: l.qty.toString(),
          })),
        }))}
      />
    </div>
  );
}
