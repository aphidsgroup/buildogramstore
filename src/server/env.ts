/**
 * Safe server-only environment access and feature flag checks.
 * Never import this file from Client Components.
 */
function boolFlag(name: string, defaultValue = false): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return defaultValue;
  return raw === "true" || raw === "1";
}

export const serverEnv = {
  get appEnv(): string {
    return process.env.APP_ENV || (process.env.NODE_ENV === "production" ? "production" : "development");
  },
  get isProduction(): boolean {
    return this.appEnv === "production" || process.env.NODE_ENV === "production";
  },
  get appOrigin(): string {
    if (process.env.APP_ORIGIN) return process.env.APP_ORIGIN;
    if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
    if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
    return "http://localhost:3000";
  },
  get databaseUrl(): string {
    return process.env.DATABASE_URL || "";
  },
  get directUrl(): string {
    return process.env.DIRECT_URL || "";
  },
  get expectedNonProdDb(): string {
    return process.env.EXPECTED_NONPROD_DATABASE || "";
  },
  get betterAuthSecret(): string {
    return process.env.BETTER_AUTH_SECRET || "";
  },
  get cloudinaryCloudName(): string {
    return process.env.CLOUDINARY_CLOUD_NAME || "";
  },
  get cloudinaryApiKey(): string {
    return process.env.CLOUDINARY_API_KEY || "";
  },
  get cloudinaryApiSecret(): string {
    return process.env.CLOUDINARY_API_SECRET || "";
  },
  get hasCloudinary(): boolean {
    return Boolean(this.cloudinaryCloudName && this.cloudinaryApiKey && this.cloudinaryApiSecret);
  },
  get enablePrivateUploads(): boolean {
    return boolFlag("ENABLE_PRIVATE_UPLOADS", false) && this.hasCloudinary;
  },
  get enableLivePayments(): boolean {
    return boolFlag("ENABLE_LIVE_PAYMENTS", false);
  },
  get enableExternalMessages(): boolean {
    return boolFlag("ENABLE_EXTERNAL_MESSAGES", false);
  },
  get enableCivilTracker(): boolean {
    return boolFlag("ENABLE_CIVIL_TRACKER", false);
  },
  get enableDemoData(): boolean {
    // Hard guard: demo fixtures are ALWAYS disabled in production mode (B20).
    if (process.env.APP_ENV === "production") return false;
    return boolFlag("ENABLE_DEMO_DATA", false);
  },
} as const;
