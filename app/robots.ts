import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/utils";

const PRIVATE = ["/business-helper/order/", "/business-helper/checkout/", "/business-helper/status", "/api/", "/auth/", "/portal", "/launchpad", "/lite", "/billing", "/dashboard", "/inspections", "/ncr", "/complaints", "/traceability", "/suppliers", "/documents", "/calibration", "/audits", "/training", "/reports", "/settings"];
// Only the production deployment is indexable; previews and local builds are blocked.
const indexable = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : true;

export default function robots(): MetadataRoute.Robots {
  if (!indexable) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: PRIVATE }, sitemap: `${SITE_URL}/sitemap.xml`, host: SITE_URL };
}
