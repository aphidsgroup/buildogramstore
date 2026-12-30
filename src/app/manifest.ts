import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Buildogram.store — Construction Materials",
    short_name: "Buildogram",
    description:
      "Chennai-first construction materials store by Buildogram. Search cement, TMT Fe500D steel, M-Sand, P-Sand, jalli, AAC blocks & finishing items with transparent per-site pricing.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F8FAFC",
    theme_color: "#0F172A",
    lang: "en-IN",
    categories: ["shopping", "business", "productivity"],
    icons: [
      {
        src: "/icons/icon-mark.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Search materials",
        short_name: "Search",
        url: "/search",
      },
      {
        name: "Orders & Quotes",
        short_name: "Orders",
        url: "/orders",
      },
      {
        name: "Cart & Draft List",
        short_name: "Cart",
        url: "/cart",
      },
    ],
  };
}
