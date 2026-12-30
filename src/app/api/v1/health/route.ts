import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { serverEnv } from "@/server/env";

export async function GET() {
  const t0 = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        dbLatencyMs: Date.now() - t0,
        cloudinaryConfigured: serverEnv.hasCloudinary,
        flags: {
          demoData: serverEnv.enableDemoData,
          privateUploads: serverEnv.enablePrivateUploads,
          livePayments: serverEnv.enableLivePayments,
          externalMessages: serverEnv.enableExternalMessages,
          civilTracker: serverEnv.enableCivilTracker,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { status: "degraded", dbLatencyMs: Date.now() - t0 },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
