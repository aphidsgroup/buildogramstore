import Link from "next/link";
import { Mail, MapPin, ShieldCheck, FileText, Calculator, Truck, ChevronDown } from "lucide-react";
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
    <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800 mt-8 sm:mt-10 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0 sm:gap-8">
        {/* Brand Column (Always visible, compact on mobile) */}
        <div className="space-y-2.5 pb-4 sm:pb-0 border-b sm:border-b-0 border-slate-800">
          <div className="flex items-center gap-2.5">
            <BuildogramMark size={28} />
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
            IS-grade material specifications, exact selling units, and per-site landed quotes for Chennai builders and homeowners.
          </p>
          <div className="flex flex-col gap-1 text-xs text-slate-300 pt-0.5">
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

        {/* Mobile Accordions (< sm) — Keeps SSR SEO links while cutting mobile height ~55% */}
        <div className="sm:hidden divide-y divide-slate-800">
          <details className="group py-3">
            <summary className="flex items-center justify-between list-none cursor-pointer font-display font-bold text-sm text-white [&::-webkit-details-marker]:hidden">
              <span>Materials</span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs pt-3">
              {categories.slice(0, 12).map((c) => (
                <li key={c.slug}>
                  <Link href={`/c/${c.slug}`} className="hover:text-[#FC6E20] transition-colors">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>

          <details className="group py-3">
            <summary className="flex items-center justify-between list-none cursor-pointer font-display font-bold text-sm text-white [&::-webkit-details-marker]:hidden">
              <span>Procurement Tools</span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="space-y-2 text-xs pt-3">
              <li>
                <Link href="/quotes/new" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
                  <FileText className="w-3.5 h-3.5 text-[#FC6E20]" /> Submit BOQ / Request Quote
                </Link>
              </li>
              <li>
                <Link href="/p/tata-tiscon-550sd-tmt-bars" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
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
          </details>

          <details className="group py-3">
            <summary className="flex items-center justify-between list-none cursor-pointer font-display font-bold text-sm text-white [&::-webkit-details-marker]:hidden">
              <span>Chennai Coverage</span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>
            <p className="text-xs text-slate-300 leading-relaxed pt-3">{serviceAreasText}</p>
          </details>

          <div className="py-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
            <Link href="/info/about" className="hover:text-[#FC6E20]">About</Link>
            <Link href="/info/returns-policy" className="hover:text-[#FC6E20]">Returns</Link>
            <Link href="/info/privacy" className="hover:text-[#FC6E20]">Privacy</Link>
            <a href="/llms.txt" className="text-slate-400 hover:text-white">/llms.txt</a>
            <a href="/sitemap.xml" className="text-slate-400 hover:text-white">/sitemap.xml</a>
            <a href="https://www.buildogram.in" target="_blank" rel="noreferrer" className="text-slate-400 hover:text-white">
              buildogram.in ↗
            </a>
          </div>
        </div>

        {/* Desktop Columns (sm+) */}
        <div className="hidden sm:block space-y-3">
          <h3 className="font-display font-bold text-sm text-white">Materials</h3>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            {categories.slice(0, 12).map((c) => (
              <li key={c.slug}>
                <Link href={`/c/${c.slug}`} className="hover:text-[#FC6E20] transition-colors">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="hidden sm:block space-y-3">
          <h3 className="font-display font-bold text-sm text-white">Procurement Tools</h3>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/quotes/new" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
                <FileText className="w-3.5 h-3.5 text-[#FC6E20]" /> Submit BOQ / Request Quote
              </Link>
            </li>
            <li>
              <Link href="/p/tata-tiscon-550sd-tmt-bars" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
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

        <div className="hidden sm:block space-y-3">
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] text-slate-400 text-center">
          <span>© {new Date().getFullYear()} Buildogram.store</span>
          <span>IS-grade specs · English & தமிழ்</span>
        </div>
      </div>
    </footer>
  );
}
