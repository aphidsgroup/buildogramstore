import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Be_Vietnam_Pro, Noto_Sans_Tamil } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/store-provider";
import { AppShell } from "@/components/app-shell";
import { getActiveLocale, getOptionalActor, getSelectedPinCode } from "@/server/context";
import { getZoneCoverage, listActivePins, listCategories } from "@/modules/catalog/application/catalog-service";
import { getSiteConfig } from "@/lib/cms";
import { DEFAULT_WHATSAPP_PHONE } from "@/lib/whatsapp";
import { serverEnv } from "@/server/env";
import { isStaffRole } from "@/modules/orders/domain/lifecycle";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "600", "700"],
  variable: "--font-noto-tamil",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Buildogram.store — Construction Materials • Chennai",
    template: "%s | Buildogram.store",
  },
  description:
    "Engineer-led construction materials store for Chennai. Order cement, TMT Fe500D steel, M-Sand, P-Sand, jalli, AAC blocks, RMC & finishing items with transparent per-site pricing.",
  applicationName: "Buildogram.store",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-mark.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192" }],
  },
  robots: process.env.APP_ENV === "production" ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F172A",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, pinCode, actor] = await Promise.all([
    getActiveLocale(),
    getSelectedPinCode(),
    getOptionalActor(),
  ]);

  const [coverage, availablePins, categories, siteConfig] = await Promise.all([
    getZoneCoverage(pinCode, locale),
    listActivePins(locale),
    listCategories(locale),
    getSiteConfig(),
  ]);

  return (
    <html
      lang={locale}
      className={`${spaceGrotesk.variable} ${beVietnamPro.variable} ${notoTamil.variable}`}
    >
      <body>
        <StoreProvider
          initialPin={coverage.pinCode}
          initialLocality={coverage.locality ?? (locale === "ta" ? "வெளிப் பகுதி" : "Outside coverage")}
          initialSupported={coverage.supported}
          initialLocale={locale}
          initialUserId={actor?.userId ?? null}
          whatsappPhone={siteConfig.supportPhone || DEFAULT_WHATSAPP_PHONE}
        >
          <AppShell
            availablePins={availablePins}
            isDemo={serverEnv.enableDemoData}
            isStaff={isStaffRole(actor?.globalRole)}
            footerCategories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
            footerConfig={{
              brandName: siteConfig.brandName,
              sellerAddress: siteConfig.sellerAddress,
              supportEmail: siteConfig.supportEmail,
              supportPhone: siteConfig.supportPhone,
              serviceAreasText: siteConfig.serviceAreasText,
            }}
          >
            {children}
          </AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
