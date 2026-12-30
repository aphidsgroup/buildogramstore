import Link from "next/link";
import { Mail, MapPin, ShieldCheck, FileText, Calculator, Truck } from "lucide-react";
import { BuildogramMark } from "./buildogram-mark";

export function SiteFooter({
  brandName,
  sellerAddress,
  supportEmail,
  supportPhone,
  serviceAreasText,
  categories,
}: {
  brandName: string;
  sellerAddress: string;
  supportEmail: string;
  supportPhone: string;
  serviceAreasText: string;
  categories: { slug: string; name: string }[];
}) {
  return (
    <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800 mt-10 pb-20 lg:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Brand Column */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <BuildogramMark size={32} />
            <div className="leading-none">
              <div className="font-display font-bold text-base text-white tracking-tight">
                {brandName.replace(".store", "")}
                <span className="text-[#FC6E20]">.store</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Engineer-led Construction Store
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            Transparent unit pricing, IS-grade material specifications, and per-site landed quotations for Chennai homeowners, site engineers, contractors and builders.
          </p>
          <div className="flex flex-col gap-1.5 text-xs text-slate-300 pt-1">
            <span className="inline-flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#FC6E20] shrink-0 mt-0.5" />
              <span>{sellerAddress}</span>
            </span>
            {supportEmail && (
              <a href={`mailto:${supportEmail}`} className="inline-flex items-center gap-2 hover:text-white">
                <Mail className="w-3.5 h-3.5 text-[#FC6E20] shrink-0" />
                <span>{supportEmail}</span>
              </a>
            )}
            {supportPhone && (
              <span className="inline-flex items-center gap-2">
                <span>Phone: {supportPhone}</span>
              </span>
            )}
          </div>
        </div>

        {/* Material Categories */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-sm text-white">Materials</h3>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            {categories.slice(0, 10).map((c) => (
              <li key={c.slug}>
                <Link href={`/c/${c.slug}`} className="hover:text-[#FC6E20] transition-colors">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Buyer Tools & Accounts */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-sm text-white">Procurement Tools</h3>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/quotes/new" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
                <FileText className="w-3.5 h-3.5 text-[#FC6E20]" /> Submit BOQ / Request Quote
              </Link>
            </li>
            <li>
              <Link href="/p/sample-tmt-fe500d-steel" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
                <Calculator className="w-3.5 h-3.5 text-[#FC6E20]" /> TMT Steel Weight Estimator
              </Link>
            </li>
            <li>
              <Link href="/orders" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
                <Truck className="w-3.5 h-3.5 text-[#FC6E20]" /> Track Orders & Deliveries
              </Link>
            </li>
            <li>
              <Link href="/sites" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
                <MapPin className="w-3.5 h-3.5 text-[#FC6E20]" /> Saved Chennai Sites
              </Link>
            </li>
            <li>
              <Link href="/info/delivery-coverage" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FC6E20]" /> Delivery & Freight Policy
              </Link>
            </li>
          </ul>
        </div>

        {/* Service Areas & Info */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-sm text-white">Chennai Coverage</h3>
          <p className="text-xs text-slate-300 leading-relaxed">{serviceAreasText}</p>
          <div className="pt-2 border-t border-slate-800 space-y-1.5 text-xs">
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              <Link href="/info/about" className="hover:text-[#FC6E20]">About</Link>
              <Link href="/info/returns-policy" className="hover:text-[#FC6E20]">Returns & Cancels</Link>
              <Link href="/info/privacy" className="hover:text-[#FC6E20]">Privacy Policy</Link>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
              <a href="/llms.txt" className="hover:text-white">/llms.txt</a>
              <a href="/sitemap.xml" className="hover:text-white">/sitemap.xml</a>
              <a href="https://www.buildogram.in" target="_blank" rel="noreferrer" className="hover:text-white">
                buildogram.in ↗
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800 bg-[#020617]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>© {new Date().getFullYear()} Buildogram.store — Independent Storefront</span>
          <span>Exact INR pricing · IS-grade specs · English & தமிழ்</span>
        </div>
      </div>
    </footer>
  );
}
