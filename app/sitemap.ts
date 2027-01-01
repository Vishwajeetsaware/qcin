import type { MetadataRoute } from "next";
import { ARTICLES } from "@/lib/articles";
import { INDUSTRIES } from "@/lib/industries";
import { POLICIES } from "@/lib/policies";
import { SEO_PAGES } from "@/lib/seo-pages";
import { SITE_URL } from "@/lib/utils";

// Update when marketing content changes materially so lastModified stays truthful
const CONTENT_UPDATED = new Date("2026-10-08");

const GUIDE_LANGS = { en: `${SITE_URL}/getting-started`, hi: `${SITE_URL}/hi/getting-started`, gu: `${SITE_URL}/gu/getting-started` };

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number, lastModified = CONTENT_UPDATED) => ({ url: `${SITE_URL}${path}`, lastModified, priority });
  return [
    page("", 1),
    page("/pricing", 0.9),
    page("/solutions", 0.8),
    ...SEO_PAGES.map((p) => page(`/solutions/${p.slug}`, 0.9)),
    page("/industries", 0.7),
    ...INDUSTRIES.map((x) => page(`/industries/${x.slug}`, 0.8)),
    page("/resources", 0.7),
    ...ARTICLES.map((a) => page(`/resources/${a.slug}`, 0.7, new Date(a.published))),
    { ...page("/getting-started", 0.8, new Date("2026-10-13")), alternates: { languages: GUIDE_LANGS } },
    { ...page("/hi/getting-started", 0.6, new Date("2026-10-13")), alternates: { languages: GUIDE_LANGS } },
    { ...page("/gu/getting-started", 0.6, new Date("2026-10-13")), alternates: { languages: GUIDE_LANGS } },
    page("/demo", 0.8, new Date("2026-10-13")),
    page("/learn", 0.8, new Date("2026-10-13")),
    page("/business-starter", 0.6, new Date("2026-10-13")),
    page("/business-helper", 0.8, new Date("2026-10-13")),
    page("/business-helper/tools", 0.8, new Date("2026-10-13")),
    page("/templates", 0.7),
    page("/roi-calculator", 0.7),
    page("/about", 0.5),
    page("/contact", 0.5),
    ...POLICIES.map((p) => page(`/${p.slug}`, 0.3)),
    page("/signup", 0.5),
  ];
}
