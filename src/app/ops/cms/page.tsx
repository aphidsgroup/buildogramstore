import { getSiteConfig } from "@/lib/cms";
import { prisma } from "@/server/db";
import { OpsCmsClient } from "@/components/ops-cms-client";

export const dynamic = "force-dynamic";

export default async function OpsCmsPage() {
  const [config, pages] = await Promise.all([
    getSiteConfig(),
    prisma.cmsPage.findMany({ orderBy: { slug: "asc" } }),
  ]);
  return (
    <OpsCmsClient
      initialConfig={{
        brandName: config.brandName,
        taglineEn: config.taglineEn,
        taglineTa: config.taglineTa,
        announcementEnabled: config.announcementEnabled,
        announcementEn: config.announcementEn,
        announcementTa: config.announcementTa,
        sellerLegalName: config.sellerLegalName,
        sellerGstin: config.sellerGstin,
        sellerAddress: config.sellerAddress,
        supportPhone: config.supportPhone,
        supportEmail: config.supportEmail,
        serviceCity: config.serviceCity,
        serviceAreasText: config.serviceAreasText,
      }}
      initialPages={pages.map((p) => ({
        slug: p.slug,
        titleEn: p.titleEn,
        titleTa: p.titleTa,
        summaryEn: p.summaryEn,
        summaryTa: p.summaryTa,
        bodyEn: p.bodyEn,
        bodyTa: p.bodyTa,
        published: p.published,
      }))}
    />
  );
}
