import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getZoneCoverage } from "@/modules/catalog/application/catalog-service";
import { PIN_COOKIE_NAME, LOCALE_COOKIE_NAME } from "@/server/context";
import { apiError, verifySameOrigin } from "@/server/http";

const PinSchema = z.object({
  pinCode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code."),
  locale: z.enum(["en", "ta"]).optional(),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return apiError("FORBIDDEN", "Cross-origin request denied.", 403);
  }
  const body = await req.json().catch(() => null);
  const parsed = PinSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_PIN", parsed.error.issues[0]?.message ?? "Invalid PIN.", 422);
  }

  const locale = parsed.data.locale ?? (req.cookies.get(LOCALE_COOKIE_NAME)?.value === "ta" ? "ta" : "en");
  const coverage = await getZoneCoverage(parsed.data.pinCode, locale);

  const res = NextResponse.json(
    { coverage },
    { headers: { "Cache-Control": "no-store" } },
  );
  res.cookies.set(PIN_COOKIE_NAME, parsed.data.pinCode, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    secure: process.env.APP_ORIGIN?.startsWith("https://") ?? false,
  });
  return res;
}
