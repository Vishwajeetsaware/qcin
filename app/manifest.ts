import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "QCIN",
    short_name: "QCIN",
    description: "Manufacturing quality platform: digital inspections, SPC, NCR & CAPA, traceability, supplier and customer quality.",
    start_url: "/dashboard?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#050b1a",
    theme_color: "#050b1a",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "New inspection", url: "/inspections/new", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "NCR & CAPA", url: "/ncr", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
