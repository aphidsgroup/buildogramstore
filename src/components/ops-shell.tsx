"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  MapPin,
  ClipboardList,
  FileText,
  Newspaper,
  SearchCheck,
  Users,
  DatabaseZap,
  ExternalLink,
  LogOut,
} from "lucide-react";
import { BuildogramMark } from "./buildogram-mark";
import { signOut } from "@/lib/auth-client";
import { useStore } from "./store-provider";

const NAV = [
  { href: "/ops", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/ops/products", label: "Products", icon: Package },
  { href: "/ops/imports", label: "Catalogue Import", icon: DatabaseZap },
  { href: "/ops/categories", label: "Categories", icon: FolderTree },
  { href: "/ops/zones", label: "PINs & CSV", icon: MapPin },
  { href: "/ops/orders", label: "Orders", icon: ClipboardList },
  { href: "/ops/quotes", label: "RFQs & Quotes", icon: FileText },
  { href: "/ops/cms", label: "Content CMS", icon: Newspaper },
  { href: "/ops/seo", label: "SEO / AEO / GEO", icon: SearchCheck },
  { href: "/ops/users", label: "Users & Audit", icon: Users },
];

export function OpsShell({
  children,
  actorEmail,
  actorRole,
}: {
  children: React.ReactNode;
  actorEmail: string;
  actorRole: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { syncActiveUser } = useStore();

  const handleSignOut = async () => {
    await signOut();
    syncActiveUser(null);
    router.push("/auth");
    router.refresh();
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[#F1F5F9]">
      {/* Dedicated Full-Height Admin Sidebar (Desktop) / Compact Top Header (Mobile) */}
      <aside className="w-full lg:w-64 lg:shrink-0 lg:min-h-dvh lg:sticky lg:top-0 lg:h-dvh bg-[#0F172A] text-white flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800">
        {/* Brand Header */}
        <div className="px-4 py-3.5 flex items-center justify-between gap-2 border-b border-slate-800">
          <Link href="/ops" className="flex items-center gap-2.5 min-w-0">
            <BuildogramMark size={30} />
            <div className="leading-none min-w-0">
              <div className="font-display font-bold text-sm tracking-tight text-white truncate">
                BUILDOGRAM <span className="text-[#FC6E20]">ADMIN</span>
              </div>
              <div className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">
                {actorRole}
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Admin dashboard navigation"
          className="flex lg:flex-col overflow-x-auto no-scrollbar p-2 gap-1 flex-1"
        >
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? "bg-[#FC6E20] text-[#0F172A]"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Utility Links (Desktop) */}
        <div className="hidden lg:flex flex-col gap-2 px-3.5 py-3.5 border-t border-slate-800 text-[11px] font-semibold text-slate-300">
          <div className="text-slate-400 truncate text-[11px]">{actorEmail}</div>
          <div className="flex flex-col gap-1 pt-1">
            <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
              View Live Store <ExternalLink className="w-3 h-3" />
            </a>
            <a href="/llms.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
              /llms.txt (GEO/AIO) <ExternalLink className="w-3 h-3" />
            </a>
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-[#FC6E20]">
              /sitemap.xml (SEO) <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-2 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-red-900/60 text-xs font-bold text-slate-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Dedicated Admin Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="hidden lg:flex items-center justify-between px-6 h-14 bg-white border-b border-[var(--border)] sticky top-0 z-30">
          <div className="text-xs font-semibold text-[var(--text-muted)]">
            Buildogram.store • Operations, CMS & SEO Workspace
          </div>
          <div className="flex items-center gap-3 text-xs font-bold">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-white hover:bg-[var(--surface-subtle)] text-[var(--ink)] inline-flex items-center gap-1.5"
            >
              Open Storefront <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">{children}</main>
      </div>
    </div>
  );
}
