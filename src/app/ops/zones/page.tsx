import { prisma } from "@/server/db";
import { OpsZonesClient } from "@/components/ops-zones-client";

export const dynamic = "force-dynamic";

export default async function OpsZonesPage() {
  const [zones, pins] = await Promise.all([
    prisma.zone.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.zonePin.findMany({ include: { zone: true }, orderBy: { pinCode: "asc" } }),
  ]);
  return <OpsZonesClient zones={zones} pins={pins} />;
}
