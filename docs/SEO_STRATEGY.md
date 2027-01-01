# QCIN SEO & authority playbook (internal)

## Site architecture (one search intent per URL)
| Route | Intent | Source |
|---|---|---|
| `/` | Brand + "manufacturing quality platform" | `app/page.tsx` |
| `/solutions/*` (11) | Commercial, per module (QMS, SPC, CAPA/8D, NCR, inspection, traceability, supplier, customer, dashboard, ISO 9001) | `lib/seo-pages.ts` |
| `/industries/*` (4) | Automotive (IATF 16949), aerospace (AS9100), medical devices, electronics | `lib/industries.ts` |
| `/resources/*` (9) | Informational guides (top of funnel), link-earning | `lib/articles.ts` |
| `/resources/*.csv` (5) | Free templates (linkable assets) | `public/resources/` |
| `/pricing` | Transactional | `lib/pricing.ts` |

Rules: never create two pages targeting the same phrase; add new long-tail phrases to the closest page's `keywords` first, and only create a new page when the intent is genuinely different. Industry pages must keep their honest `limits` list.

## NEXT_PUBLIC_SITE_URL dependencies
Value: `https://qcin-taupe.vercel.app` (default in `lib/utils.ts`, set in `.env.local`). Used by: `metadataBase`/canonicals and Open Graph URLs (`app/layout.tsx`), `sitemap.xml` and `robots.txt` host, all JSON-LD URLs, the footer "Scan to use QCIN" QR code, and links inside notification emails (`app/api/cron/route.ts`). Supabase Auth → URL Configuration (Site URL + redirect URLs) must list the same origin, or email confirmation/magic links will point elsewhere.

## Launch checklist (manual)
1. Set `NEXT_PUBLIC_SITE_URL` in Vercel → Production to the final domain (canonical, sitemap, JSON-LD and footer QR use it). Redeploy.
2. Google Search Console → add a **Domain property** (DNS TXT) or URL-prefix property with `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`. Submit `https://<domain>/sitemap.xml`. Use URL Inspection on `/`, `/pricing` and one solution page.
3. Bing Webmaster Tools → import from Search Console or set `NEXT_PUBLIC_BING_SITE_VERIFICATION`.
4. GA4 → create a web stream and set `NEXT_PUBLIC_GA_MEASUREMENT_ID`. Mark `sign_up` / payment as key events. Add a consent banner if required by your privacy policy (India DPDP Act / GDPR for EU visitors).
5. Validate structured data with Rich Results Test and validator.schema.org (Organization, WebSite, SoftwareApplication, BreadcrumbList, Article). SoftwareApplication rich results need genuine reviews/ratings — do **not** add them until you have real, verifiable ones.
6. Preview deployments are auto-`noindex` via `robots.ts` (`VERCEL_ENV`). After moving to a custom domain, 301-redirect the `*.vercel.app` host to it (Vercel → Domains → Redirect).

## Earning links legitimately (no PBNs, paid links, directory spam or fake profiles)
**Linkable assets already in the repo:** the 5 CSV templates, the CAPA vs NCR comparison table, the Cpk worked example, the 8D walk-through.

**Outreach targets (categories):**
- Quality-professional communities: ASQ local sections, Quality Circle Forum of India (QCFI), CII / FICCI quality councils, LinkedIn quality groups — share templates, answer questions.
- Engineering colleges & polytechnic production/industrial-engineering departments — offer the templates as teaching material.
- Industry associations: ACMA (auto components), SIAM, SEPC, ELCINA (electronics), AIMED (medical devices), SME chambers — guest articles, webinar co-hosting.
- Consultants & certification trainers (ISO 9001 / IATF 16949 implementers) — partner programme, co-authored guides.
- Trade media: manufacturing and quality magazines/blogs — pitch data-free, practical how-to articles.
- Legitimate software listings with real moderation: G2, Capterra/GetApp, SaaSworthy, Product Hunt — complete profiles honestly; ask real customers for reviews only after they use the product.

**Tactics:** write one new guide per month from the backlog below; turn each into a LinkedIn carousel; offer guest posts that link back to the relevant guide (not the homepage); reclaim unlinked brand mentions; update guides annually (`published` date + sitemap).

## Content backlog (original, practitioner-level)
- PPM vs DPMO vs FPY: which quality KPI to report to whom
- Control plan basics for job shops
- Layered process audits: frequency, questions, follow-up
- Gauge calibration intervals: how to set and adjust them
- Writing a good problem statement (5W2H) before an 8D
- Incoming inspection sampling: AQL explained with examples
- Cost of poor quality: building a simple COPQ model
- Customer complaint SLAs: first response vs containment vs closure

## Technical notes
- Marketing routes are statically generated; middleware skips Supabase for public paths (faster TTFB).
- The 276 KB traced SVG logo was replaced by optimised PNGs (`public/logo-64.png`, PWA icons). Source kept in `brand/`.
- 3D hero scene is lazy-loaded (`components/scene-lazy.tsx`) — keep it that way to protect LCP.
- FAQ sections are visible content only; FAQPage schema was removed because Google no longer shows FAQ rich results for most sites.
