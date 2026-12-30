import { NextRequest, NextResponse } from "next/server";
import { getZoneCoverage, listCatalogProducts } from "@/modules/catalog/application/catalog-service";
import { PIN_COOKIE_NAME } from "@/server/context";
import { apiError } from "@/server/http";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const query = sp.get("q") ?? undefined;
    const category = sp.get("category") ?? undefined;
    const mode = sp.get("mode") === "DIRECT" || sp.get("mode") === "RFQ" ? sp.get("mode")! : undefined;
    const locale = sp.get("locale") === "ta" ? "ta" : "en";
    const pin = sp.get("pin") ?? req.cookies.get(PIN_COOKIE_NAME)?.value ?? "600089";
    const rawLimit = Number(sp.get("limit"));
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(Math.floor(rawLimit), 50) : 50;

    const coverage = await getZoneCoverage(pin, locale);
    const products = await listCatalogProducts({
      locale,
      zoneId: coverage.supported ? coverage.zoneId : null,
      categorySlug: category,
      query,
      mode: mode as "DIRECT" | "RFQ" | undefined,
      limit,
    });

    return NextResponse.json(
      { coverage, products },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  } catch (err) {
    console.error("GET /api/v1/catalog error:", err instanceof Error ? err.message : err);
    return apiError("CATALOG_ERROR", "Unable to load catalogue.", 500);
  }
}
