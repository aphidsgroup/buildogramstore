import Link from "next/link";
import { ArrowRight, Package, ClipboardList, FileText, MapPin, AlertTriangle, SearchCheck, Newspaper } from "lucide-react";
import { prisma } from "@/server/db";
import { formatInrFromPaise } from "@/modules/pricing/domain/money";

export const dynamic = "force-dynamic";

export default async function OpsOverviewPage() {
  const [
    productCount,
    variantCount,
    categoryCount,
    pinCount,
    orderCount,
    openRfqCount,
    openDiscrepancyCount,
    orderSum,
    cmsPageCount,
    auditEvents,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.variant.count(),
    prisma.category.count({ where: { active: true } }),
    prisma.zonePin.count({ where: { active: true } }),
    prisma.order.count(),
    prisma.quoteRequest.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
    prisma.discrepancy.count({ where: { status: "OPEN" } }),
    prisma.order.aggregate({ _sum: { totalPaise: true }, where: { status: { not: "CANCELLED" } } }),
    prisma.cmsPage.count(),
    prisma.auditEvent.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
  ]);

  const gmvPaise = orderSum._sum.totalPaise ?? 0;

  const kpis = [
    { label: "Products / SKUs", value: `${productCount} / ${variantCount}`, href: "/ops/products", icon: Package },
    { label: "Orders", value: String(orderCount), href: "/ops/orders", icon: ClipboardList },
    { label: "Order Value (Excl. Cancel)", value: formatInrFromPaise(gmvPaise), href: "/ops/orders", icon: ClipboardList },
    { label: "Pending RFQs", value: String(openRfqCount), href: "/ops/quotes", icon: FileText },
    { label: "Active Chennai PINs", value: String(pinCount), href: "/ops/zones", icon: MapPin },
    { label: "Open Discrepancies", value: String(openDiscrepancyCount), href: "/ops/orders", icon: AlertTriangle },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-2xl text-[var(--ink)]">Dashboard Overview</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Live store operations, CMS content, SEO / AEO / GEO / AIO control center.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link
              key={k.label}
              href={k.href}
              className="bg-white rounded-2xl border border-[var(--border)] p-4 hover:border-[var(--brand-orange-border)] transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                <span>{k.label}</span>
                <Icon className="w-4 h-4 text-[var(--brand-orange-action)]" />
              </div>
              <div className="font-display font-bold text-2xl text-[var(--ink)] tabular-nums mt-1.5">
                {k.value}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Link href="/ops/products" className="bg-[var(--ink)] text-white rounded-2xl p-4 flex flex-col justify-between gap-3 hover:bg-[var(--ink-soft)]">
          <div>
            <Package className="w-5 h-5 text-[var(--brand-orange)] mb-2" />
            <div className="font-display font-bold text-base">Add or Edit Products</div>
            <p className="text-xs text-slate-300 mt-0.5">Manage prices, stock, Tamil copy, Cloudinary images, aliases & FAQs.</p>
          </div>
          <span className="text-xs font-bold text-[var(--brand-orange)] inline-flex items-center gap-1">
            Open Products <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link href="/ops/cms" className="bg-white rounded-2xl border border-[var(--border)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--brand-orange-border)]">
          <div>
            <Newspaper className="w-5 h-5 text-[var(--brand-orange-action)] mb-2" />
            <div className="font-display font-bold text-base text-[var(--ink)]">Website Content CMS</div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {cmsPageCount} pages · {categoryCount} categories · announcement banner & seller info.
            </p>
          </div>
          <span className="text-xs font-bold text-[var(--brand-orange-action)] inline-flex items-center gap-1">
            Edit Content <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link href="/ops/seo" className="bg-white rounded-2xl border border-[var(--border)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--brand-orange-border)]">
          <div>
            <SearchCheck className="w-5 h-5 text-[var(--success)] mb-2" />
            <div className="font-display font-bold text-base text-[var(--ink)]">SEO / AEO / GEO / AIO</div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Meta tags, SERP preview, FAQPage JSON-LD schema & live /llms.txt editor.
            </p>
          </div>
          <span className="text-xs font-bold text-[var(--success)] inline-flex items-center gap-1">
            Open SEO Studio <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>

      {/* Audit Log */}
      <section className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-[var(--ink)]">Recent Audit Activity</h2>
          <Link href="/ops/users" className="text-xs font-bold text-[var(--brand-orange-action)] hover:underline">
            View all →
          </Link>
        </div>
        <div className="divide-y divide-[var(--border)] text-xs">
          {auditEvents.map((e) => (
            <div key={e.id} className="px-4 py-2.5 flex items-start justify-between gap-2">
              <div>
                <strong className="text-[var(--ink)]">{e.action}</strong> — {e.summary}
              </div>
              <span className="text-[var(--text-muted)] shrink-0 tabular-nums">
                {e.createdAt.toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
