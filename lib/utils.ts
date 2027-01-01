import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
// Canonical origin for metadata, sitemap, JSON-LD and QR codes. Set NEXT_PUBLIC_SITE_URL to the custom domain once it is live.
// Canonical production origin. A *.vercel.app value (preview/old env) is ignored so canonicals, sitemap and OG URLs always use the real domain.
const envUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/+$/, "");
export const SITE_URL = envUrl && !/\.vercel\.app$/.test(envUrl) ? envUrl : "https://www.qcin.in";
export const CONTACT_EMAIL = "qcintechnology@gmail.com";
// SMS only — no voice calls
export const CONTACT_SMS = "9016670755";
export const CONTACT_LOCATION = "Silvassa, Dadra & Nagar Haveli, India";
