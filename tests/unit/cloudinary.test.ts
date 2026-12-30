import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { createPublicCatalogueUploadIntent } from "@/server/cloudinary";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const eq = line.indexOf("=");
    if (eq > 0) {
      const k = line.slice(0, eq).trim();
      const v = line.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

describe("Cloudinary server-side signed upload intent", () => {
  it("generates a valid scoped signature without exposing apiSecret", () => {
    loadEnvLocal();
    const res = createPublicCatalogueUploadIntent({
      opaqueAssetId: "bgs_test_asset_01",
      mimeType: "image/webp",
      sizeBytes: 120_000,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.intent.cloudName).toBe("dloekcfdq");
      expect(res.intent.folder).toBe("buildogram-store/catalog");
      expect(res.intent.signature).toMatch(/^[a-f0-9]{40}$/);
      expect(JSON.stringify(res.intent)).not.toContain(process.env.CLOUDINARY_API_SECRET || "NEVER");
    }
  });

  it("rejects unsupported mime types and oversized images", () => {
    loadEnvLocal();
    const badMime = createPublicCatalogueUploadIntent({
      opaqueAssetId: "bgs_bad_01",
      mimeType: "application/pdf",
      sizeBytes: 1000,
    });
    expect(badMime.ok).toBe(false);

    const tooBig = createPublicCatalogueUploadIntent({
      opaqueAssetId: "bgs_big_01",
      mimeType: "image/jpeg",
      sizeBytes: 10 * 1024 * 1024,
    });
    expect(tooBig.ok).toBe(false);
  });
});
