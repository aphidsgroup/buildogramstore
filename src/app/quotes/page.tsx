import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { getOptionalActor } from "@/server/context";
import { prisma } from "@/server/db";
import { formatInrFromPaise } from "@/modules/pricing/domain/money";
import { QuoteAcceptButton } from "@/components/quote-accept-btn";

export const dynamic = "force-dynamic";

export default async function QuotesPage() {
  const actor = await getOptionalActor();
  if (!actor) {
    return (
      <div className="max-w-md mx-auto mt-6 bg-white rounded-2xl border border-[var(--border)] p-6 text-center space-y-3">
        <FileText className="w-10 h-10 text-[var(--text-muted)] mx-auto" />
        <h1 className="font-display font-bold text-xl text-[var(--ink)]">Quotes & BOQ Requests</h1>
        <p className="text-sm text-[var(--text-muted)]">Sign in to request bulk quotations and accept revisions.</p>
        <Link href="/auth?next=/quotes" className="inline-flex items-center justify-center w-full h-11 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold">
          Sign in
        </Link>
      </div>
    );
  }

  const rfqs = await prisma.quoteRequest.findMany({
    where: { organisationId: actor.organisationId },
    include: {
      site: { select: { id: true, label: true, pinCode: true } },
      lines: true,
      customerQuotes: {
        include: {
          revisions: {
            include: { lines: true },
            orderBy: { revisionNo: "desc" },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)]">Quotes & RFQs</h1>
        <Link
          href="/quotes/new"
          className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-xl bg-[var(--brand-orange-action)] text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          New RFQ
        </Link>
      </div>

      {rfqs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[var(--border)] p-8 text-center space-y-3">
          <p className="text-sm text-[var(--text-muted)]">No quote requests submitted yet.</p>
          <Link href="/quotes/new" className="inline-block px-5 py-2.5 rounded-xl bg-[var(--ink)] text-white text-sm font-bold">
            Submit BOQ / material list
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {rfqs.map((r) => {
            const cq = r.customerQuotes[0];
            const latestRev = cq?.revisions[0];
            return (
              <div key={r.id} className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-base text-[var(--ink)] tabular-nums">
                      {r.reference}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {r.site.label} ({r.site.pinCode}) · {r.lines.length} line(s)
                    </div>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--ink)]">
                    {r.status}
                  </span>
                </div>

                <ul className="text-xs text-[var(--text)] space-y-1 border-t border-[var(--border)] pt-2">
                  {r.lines.map((l) => (
                    <li key={l.id}>
                      • <strong>{l.customName}</strong> — {l.qty.toString()} {l.unit}
                    </li>
                  ))}
                </ul>

                {cq && latestRev && (
                  <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-xs font-bold text-[var(--ink)]">
                        {cq.reference} · Rev #{latestRev.revisionNo} ({latestRev.status})
                      </div>
                      <div className="font-display font-bold text-base text-[var(--ink)] tabular-nums">
                        {formatInrFromPaise(latestRev.totalPaise)}
                      </div>
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Valid until {latestRev.validUntil.toLocaleString("en-IN")} · Freight {formatInrFromPaise(latestRev.freightPaise)}
                    </div>
                    {cq.status === "OPEN" && latestRev.status === "ISSUED" && (
                      <QuoteAcceptButton
                        customerQuoteId={cq.id}
                        revisionNo={latestRev.revisionNo}
                        siteId={r.site.id}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
