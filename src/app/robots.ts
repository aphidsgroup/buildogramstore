import type { MetadataRoute } from "next";
import { serverEnv } from "@/server/env";

export default function robots(): MetadataRoute.Robots {
  if (process.env.APP_ENV !== "production") {
    return {
      rules: { userAgent: "*", disallow: "/" },
    };
  }
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/categories", "/c/", "/p/"],
      disallow: ["/api/", "/ops", "/orders", "/quotes", "/cart", "/checkout", "/account", "/sites", "/auth", "/search"],
    },
    sitemap: `${serverEnv.appOrigin}/sitemap.xml`,
  };
}
