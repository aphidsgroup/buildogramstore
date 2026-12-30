import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/server/db";
import { serverEnv } from "@/server/env";

export const auth = betterAuth({
  secret: serverEnv.betterAuthSecret || undefined,
  baseURL: serverEnv.appOrigin,
  trustedOrigins: [
    serverEnv.appOrigin,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
    ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
      : []),
  ],
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh daily
    cookieCache: {
      enabled: false, // database-backed session validation on every privileged read
    },
  },
  user: {
    additionalFields: {
      globalRole: {
        type: "string",
        required: false,
        defaultValue: "USER",
        input: false, // NEVER allow client signup to set role
      },
      locale: {
        type: "string",
        required: false,
        defaultValue: "en",
      },
      phone: {
        type: "string",
        required: false,
      },
    },
  },
  advanced: {
    useSecureCookies: serverEnv.appOrigin.startsWith("https://"),
    cookiePrefix: "buildogram_store",
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
