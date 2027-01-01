import { Mail, Menu } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { JsonLd } from "@/components/json-ld";
import { LanguageSelect, T } from "@/components/lang";
import { Logo } from "@/components/logo";
import { SiteAccount } from "@/components/profile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { LEGAL_LINKS } from "@/lib/business";
import type { Key } from "@/lib/i18n";
import { INDUSTRIES } from "@/lib/industries";
import { SEO_PAGES } from "@/lib/seo-pages";
import { CONTACT_EMAIL, CONTACT_LOCATION, CONTACT_SMS, SITE_URL, cn } from "@/lib/utils";

export const DEMO_MAIL = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("QCIN demo request")}`;
export const SALES_MAIL = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("QCIN sales enquiry")}`;

const NAV: [Key, string][] = [["nav.solutions", "/solutions"], ["nav.industries", "/industries"], ["nav.pricing", "/pricing"], ["nav.resources", "/resources"], ["nav.contact", "/contact"]];

export { JsonLd };

export function SiteHeader({ overlay }: { overlay?: boolean }) {
  return (
    <header className={cn("inset-x-0 top-0 z-30 px-4", overlay ? "fixed" : "sticky")}>
      <nav className="glass mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-full px-5 py-2.5" aria-label="Main">
        <Logo />
        <div className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          {NAV.map(([l, h]) => <Link key={h} href={h} className="transition hover:text-foreground"><T k={l} /></Link>)}
        </div>
        <div className="flex items-center gap-1">
          <LanguageSelect />
          <ThemeToggle />
          <SiteAccount />
          <details className="relative md:hidden">
            <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-md hover:bg-muted [&::-webkit-details-marker]:hidden" aria-label="Open menu"><Menu className="size-4" /></summary>
            <div className="glass absolute right-0 top-11 grid w-48 gap-1 rounded-xl p-2 text-sm shadow-xl">
              {[...NAV, ["nav.signin", "/login"] as [Key, string]].map(([l, h]) => <Link key={h} href={h} className="rounded-md px-3 py-2 hover:bg-muted"><T k={l} /></Link>)}
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}

export function Breadcrumbs({ items }: { items: [string, string][] }) {
  const all: [string, string][] = [["Home", "/"], ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <ol className="flex flex-wrap gap-1">
          {all.map(([name, href], i) => (
            <li key={href} className="flex gap-1">
              {i < all.length - 1 ? <><Link href={href} className="hover:text-primary">{name}</Link><span aria-hidden>/</span></> : <span aria-current="page">{name}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: all.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${href === "/" ? "" : href}` })),
      }} />
    </>
  );
}

export async function SiteFooter() {
  const qr = await QRCode.toString(SITE_URL, { type: "svg", margin: 1, color: { dark: "#050b1a", light: "#ffffff" } });
  const col = "space-y-2.5 text-sm";
  const link = "block text-muted-foreground transition hover:text-primary";
  return (
    <footer id="contact" className="relative mt-8 border-t bg-gradient-to-b from-background to-primary/5">
      <div className="absolute inset-x-0 -top-px mx-auto h-px max-w-4xl bg-gradient-to-r from-transparent via-primary to-transparent" aria-hidden />
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">QCIN connects inspections, SPC, CAPA, NCR, traceability, supplier quality and customer quality in one real-time manufacturing quality platform.</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition hover:text-primary"><Mail className="size-4 text-primary" />{CONTACT_EMAIL}</a>
          <p className="text-sm text-muted-foreground">SMS: <a href={`sms:+91${CONTACT_SMS}`} className="hover:text-primary">{CONTACT_SMS}</a> (SMS only, no calls)<br />{CONTACT_LOCATION}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" asChild><a href={DEMO_MAIL}>Book a demo</a></Button>
            <Button size="sm" variant="outline" asChild><a href={SALES_MAIL}>Contact sales</a></Button>
          </div>
        </div>
        <nav aria-label="Solutions" className={col}>
          <p className="font-semibold">Solutions</p>
          {SEO_PAGES.map((p) => <Link key={p.slug} href={`/solutions/${p.slug}`} className={cn(link, "first-letter:uppercase")}>{p.keyword}</Link>)}
        </nav>
        <nav aria-label="Industries and resources" className={col}>
          <p className="font-semibold">Industries</p>
          {INDUSTRIES.map((x) => <Link key={x.slug} href={`/industries/${x.slug}`} className={link}>{x.name} quality software</Link>)}
          <p className="pt-3 font-semibold">Company</p>
          <Link href="/pricing" className={link}>Pricing</Link>
          <Link href="/getting-started" className={link}>Guidelines</Link>
          <Link href="/demo" className={link}>Interactive demo</Link>
          <Link href="/learn" className={link}>Quality Learning Centre</Link>
          <Link href="/business-starter" className={link}>Business Starter Hub</Link>
          <Link href="/business-helper" className={link}>Business Helper — free invoice & profit tools</Link>
          <Link href="/resources" className={link}>Guides & templates</Link>
          <Link href="/templates" className={link}>Checklist template library</Link>
          <Link href="/roi-calculator" className={link}>ROI / COPQ calculator</Link>
          <Link href="/about" className={link}>About Us</Link>
          <Link href="/contact" className={link}>Contact & Support</Link>
          <Link href="/portal" className={link}>Customer portal</Link>
        </nav>
        <div className="hidden space-y-3 lg:block">
          <p className="text-sm font-semibold">Scan to use QCIN</p>
          <div className="w-32 overflow-hidden rounded-xl bg-white p-1.5" role="img" aria-label={`QR code linking to ${SITE_URL}`} dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="max-w-[12rem] text-xs text-muted-foreground">Opens QCIN in your phone&apos;s browser — add it to your home screen to use it like an app.</p>
        </div>
      </div>
      <nav aria-label="Legal" className="mx-auto max-w-6xl border-t px-6 py-5">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          {LEGAL_LINKS.map(([l, h]) => <li key={h}><Link href={h} className="transition hover:text-primary">{l}</Link></li>)}
        </ul>
      </nav>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t px-6 py-5 text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} QCIN – Quality Control Intelligence Network</p>
        <p>Multi-tenant · Role-based access · Built around ISO 9001 processes</p>
      </div>
    </footer>
  );
}

export function Faq({ items, title = "Frequently asked questions" }: { items: [string, string][]; title?: string }) {
  return (
    <section aria-labelledby="faq" className="mt-20 max-w-3xl">
      <h2 id="faq" className="text-4xl">{title}</h2>
      <div className="mt-8 divide-y rounded-2xl border">
        {items.map(([q, a]) => (
          <details key={q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">{q}<span className="text-primary transition group-open:rotate-45" aria-hidden>+</span></summary>
            <p className="mt-2 text-muted-foreground">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function CtaBand({ title = "See QCIN with your own parts and processes." }: { title?: string }) {
  return (
    <section className="relative mt-24 overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-600 via-cyan-700 to-blue-800 p-10 text-center text-white shadow-2xl sm:p-14">
      <div className="grid-bg absolute inset-0 opacity-30" aria-hidden />
      <h2 className="relative text-3xl sm:text-4xl">{title}</h2>
      <p className="relative mx-auto mt-3 max-w-lg text-white/80">Start a free 14-day trial — no card required — or book a walkthrough with our team.</p>
      <div className="relative mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" className="bg-white text-teal-800 shadow-none hover:bg-white/90" asChild><Link href="/signup">Start free trial</Link></Button>
        <Button size="lg" variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10" asChild><a href={DEMO_MAIL}>Book a demo</a></Button>
      </div>
    </section>
  );
}
