import { ArrowRight, CheckCircle2, ClipboardList, FileSpreadsheet, MailWarning, ShieldCheck, Sparkles, TrendingDown, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { CurvedTimeline, FeatureBlocks } from "@/components/landing";
import SceneLazy from "@/components/scene-lazy";
import { DEMO_MAIL, Faq, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { ARTICLES } from "@/lib/articles";
import { INDUSTRIES } from "@/lib/industries";
import { PLANS, TRIAL_DAYS, inr } from "@/lib/pricing";
import { SEO_PAGES } from "@/lib/seo-pages";
import { SITE_URL } from "@/lib/utils";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const STARTER = PLANS.find((p) => p.id === "starter")!.monthly!;
const PROBLEMS: [typeof ClipboardList, string, string][] = [
  [ClipboardList, "Paper checklists and late data", "Inspection results sit on clipboards until someone types them up — by then the bad batch may already have shipped."],
  [FileSpreadsheet, "Spreadsheets that don't talk", "NCR logs, CAPA trackers, supplier lists and gauge registers live in separate files nobody fully trusts."],
  [MailWarning, "Corrective actions lost in email", "Root causes, owners and due dates scatter across inboxes, so the same defect comes back next quarter."],
];

const HOME_FAQ: [string, string][] = [
  ["What is QCIN?", "QCIN is cloud quality management software for manufacturers. It connects digital inspections, SPC, NCR and CAPA, lot traceability, supplier quality, customer complaints, document control, calibration, audits and training in one platform."],
  ["Who is QCIN for?", "Quality managers, quality engineers, inspectors and customer-quality teams in discrete manufacturing — from a single plant to multi-plant groups."],
  ["Does QCIN work on phones and tablets?", "Yes. QCIN runs in any modern browser and can be installed to the home screen as a web app. Inspections can be captured offline and sync when the device reconnects."],
  ["Is QCIN ISO 9001 certified?", "Software cannot be ISO 9001 certified — organisations are. QCIN gives you the processes and records (document control, calibration, audits, nonconformity and corrective action) that certification audits typically review."],
  ["How much does QCIN cost?", `There is a free ${TRIAL_DAYS}-day trial. Paid plans start at ${inr(STARTER)} per month, with two months free on annual billing. See the pricing page for details.`],
];

export default function Home() {
  return (
    <>
      <SiteHeader overlay />

      <main>
        <section className="relative isolate flex min-h-dvh items-center overflow-hidden">
          <div className="grid-bg absolute inset-0 -z-10" />
          <div className="absolute -left-40 top-1/3 -z-10 size-[30rem] rounded-full bg-primary/20 blur-[120px]" aria-hidden />
          <SceneLazy className="absolute inset-0 -z-10 opacity-90 md:left-1/3" />
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 pb-16 pt-32 lg:grid-cols-[1.15fr_1fr]">
            <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000">
              <p className="glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs text-muted-foreground">
                <span className="size-1.5 animate-pulse rounded-full bg-accent" /> Quality Control Intelligence Network
              </p>
              <h1 className="mt-6 text-5xl leading-[1.04] sm:text-7xl">
                Manufacturing quality, <span className="text-gradient italic">beautifully</span> under control.
              </h1>
              <p className="mt-6 max-w-xl text-lg text-muted-foreground">
                QCIN connects inspections, SPC, CAPA, NCR, traceability, supplier quality and customer quality in one real-time manufacturing quality platform — built for the shop floor and the quality office.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Button size="lg" asChild><Link href="/signup">Start free trial <ArrowRight /></Link></Button>
                <Button size="lg" variant="outline" asChild><a href={DEMO_MAIL}>Book a demo</a></Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {[`${TRIAL_DAYS}-day free trial`, "No card required", "Works offline on the shop floor"].map((t) => <li key={t} className="flex items-center gap-1.5"><CheckCircle2 className="size-4 text-accent" />{t}</li>)}
              </ul>
            </div>
            <div className="relative hidden h-[26rem] lg:block" aria-hidden>
              <p className="absolute -bottom-4 right-0 text-[11px] text-muted-foreground">Illustrative dashboard data</p>
              {[
                { cls: "left-4 top-6", icon: TrendingDown, label: "PPM this month", value: "412", sub: "Trending down", delay: "0s" },
                { cls: "right-0 top-36", icon: Zap, label: "Open CAPAs", value: "7", sub: "2 due this week", delay: "-2s" },
                { cls: "bottom-4 left-16", icon: ShieldCheck, label: "First pass yield", value: "98.7%", sub: "Plant A · Shift B · live", delay: "-4s" },
              ].map(({ cls, icon: Icon, label, value, sub, delay }) => (
                <div key={label} className={`glass absolute ${cls} w-56 animate-float rounded-2xl p-4 shadow-2xl`} style={{ animationDelay: delay }}>
                  <p className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className="size-4 text-primary" />{label}</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
                  <p className="text-xs text-accent">{sub}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-label="Industries" className="border-y bg-background/40 py-6 backdrop-blur">
          <ul className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-6 text-sm font-medium text-muted-foreground">
            <li className="text-xs uppercase tracking-widest">Built for</li>
            {INDUSTRIES.map((x) => <li key={x.slug}><Link href={`/industries/${x.slug}`} className="transition hover:text-primary">{x.name}</Link></li>)}
          </ul>
        </section>

        <section aria-labelledby="problems-title" className="mx-auto max-w-6xl px-6 pt-28">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">The problem</p>
            <h2 id="problems-title" className="mt-3 text-4xl sm:text-5xl">Quality data is everywhere — except where decisions happen.</h2>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {PROBLEMS.map(([Icon, t, d]) => (
              <article key={t} className="glass rounded-2xl p-6"><Icon className="size-6 text-primary" /><h3 className="mt-3 font-sans text-base font-semibold">{t}</h3><p className="mt-2 text-sm text-muted-foreground">{d}</p></article>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-2xl text-center text-muted-foreground">Read our guide on <Link href="/resources/replace-paper-excel-quality-processes" className="text-primary hover:underline">replacing paper and Excel quality processes</Link>.</p>
        </section>

        <section id="journey" aria-labelledby="journey-title" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-28">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">The QCIN journey</p>
            <h2 id="journey-title" className="mt-3 text-4xl sm:text-5xl">Everything quality needs, <span className="text-muted-foreground">in one connected flow.</span></h2>
            <p className="mt-4 text-muted-foreground">Follow the path from the first inspection to a verified fix — every step shares the same data.</p>
          </div>
          <div className="mt-16"><CurvedTimeline /></div>
        </section>

        <section id="platform" aria-labelledby="platform-title" className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-28">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Platform tour</p>
            <h2 id="platform-title" className="mt-3 text-4xl sm:text-5xl">Powerful where it matters most.</h2>
          </div>
          <FeatureBlocks />
        </section>

        <section aria-labelledby="solutions-title" className="mx-auto max-w-6xl px-6 pb-28">
          <h2 id="solutions-title" className="text-4xl sm:text-5xl">Explore QCIN by solution</h2>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SEO_PAGES.map((p) => (
              <li key={p.slug}><Link href={`/solutions/${p.slug}`} className="glass block h-full rounded-xl p-5 transition hover:-translate-y-0.5 hover:border-primary/40">
                <span className="font-medium first-letter:uppercase">{p.keyword}</span><span className="mt-1 block text-sm text-muted-foreground">{p.intro}</span>
              </Link></li>
            ))}
          </ul>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-6 pb-28 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl">Built for demanding industries</h2>
            <ul className="mt-6 space-y-3">
              {INDUSTRIES.map((x) => <li key={x.slug}><Link href={`/industries/${x.slug}`} className="group flex items-center justify-between rounded-xl border p-4 transition hover:border-primary/40"><span><span className="font-medium">{x.name}</span><span className="block text-sm text-muted-foreground first-letter:uppercase">{x.keyword}</span></span><ArrowRight className="size-4 text-primary transition group-hover:translate-x-1" /></Link></li>)}
            </ul>
          </div>
          <div>
            <h2 className="text-4xl">Guides for quality teams</h2>
            <ul className="mt-6 space-y-3">
              {ARTICLES.slice(0, 5).map((a) => <li key={a.slug}><Link href={`/resources/${a.slug}`} className="block rounded-xl border p-4 transition hover:border-primary/40"><span className="font-medium">{a.title}</span><span className="block text-sm text-muted-foreground">{a.readMinutes} min read</span></Link></li>)}
            </ul>
            <Link href="/resources" className="mt-4 inline-flex items-center gap-1 text-sm text-primary hover:underline">All guides and free templates <ArrowRight className="size-4" /></Link>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-28">
          <div className="glass flex flex-col items-start justify-between gap-6 rounded-2xl p-8 md:flex-row md:items-center">
            <div><h2 className="text-3xl">Transparent pricing in INR</h2><p className="mt-2 text-muted-foreground">Free {TRIAL_DAYS}-day trial, then plans from {inr(STARTER)}/month. Save two months with annual billing.</p></div>
            <Button size="lg" variant="outline" asChild><Link href="/pricing">See pricing <ArrowRight /></Link></Button>
          </div>
          <Faq items={HOME_FAQ} />
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-28">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-600 via-cyan-700 to-blue-800 p-10 text-center text-white shadow-2xl sm:p-16">
            <div className="grid-bg absolute inset-0 opacity-30" aria-hidden />
            <Sparkles className="relative mx-auto size-10" />
            <h2 className="relative mt-4 text-4xl sm:text-5xl">Your plant, finally speaking one language.</h2>
            <p className="relative mx-auto mt-3 max-w-lg text-white/80">Multi-plant, multi-tenant, role-based and compliance-ready from day one.</p>
            <Button size="lg" className="relative mt-8 bg-white text-teal-800 shadow-none hover:bg-white/90" asChild><Link href="/signup">Start your free trial <ArrowRight /></Link></Button>
          </div>
        </section>
      </main>

      <SiteFooter />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "SoftwareApplication", name: "QCIN", applicationCategory: "BusinessApplication", applicationSubCategory: "Quality management software",
        operatingSystem: "Web browser", url: SITE_URL, description: "Manufacturing quality platform connecting inspections, SPC, CAPA, NCR, traceability, supplier quality and customer quality.",
        publisher: { "@id": `${SITE_URL}/#organization` },
        offers: { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: 0, highPrice: PLANS.find((p) => p.id === "professional")!.monthly, offerCount: 3, url: `${SITE_URL}/pricing` },
      }} />
    </>
  );
}
