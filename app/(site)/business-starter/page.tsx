import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, CtaBand } from "@/components/site-chrome";
import { PricingWorksheet, TemplateDownload } from "@/components/starter-tools";
import { PLAN, PROPOSAL } from "@/lib/starter-templates";

export const metadata: Metadata = {
  title: "Business Starter Hub – Start a Quality Consulting Business",
  description: "Practical toolkit to start a quality consulting or manufacturing service business: roadmap, service packages, pricing worksheet, business-plan outline, proposal template and client acquisition guide.",
  alternates: { canonical: "/business-starter" },
};

const ROADMAP: [string, string][] = [
  ["Pick a niche", "Choose 1–2 industries you know (e.g. auto components, pharma packaging) and 2–3 problems you solve well: supplier PPAP, 8D for customer complaints, ISO 9001 readiness."],
  ["Set up the basics", "Register as a sole proprietor or LLP, open a business bank account, get GST registration once turnover requires it, and prepare a one-page profile."],
  ["Package your services", "Sell fixed-scope packages with clear deliverables instead of open-ended hours (see examples below)."],
  ["Price with a worksheet", "Work out a day rate that covers your income, costs, taxes and idle time — then price packages from it."],
  ["Win the first three clients", "Start with your network and local industrial associations; offer a short paid gap assessment as the entry product."],
  ["Deliver with a system", "Use one platform for checklists, NCR/CAPA, 8D reports and audits so every client gets consistent, documented results."],
  ["Ask for referrals & case studies", "After a measurable result (e.g. complaint closed with an 8D), ask for a referral and, with permission, a short case study."],
];

const PACKAGES = [
  { name: "Quality gap assessment", days: "2 days", deliverables: ["Shop-floor and document review", "Gap report against ISO 9001 or customer requirements", "Prioritised 90-day action plan"] },
  { name: "Customer complaint 8D support", days: "3 days", deliverables: ["Containment within 24 hours", "Root cause with 5 Whys / fishbone", "Customer-ready 8D report"] },
  { name: "Digital inspection set-up", days: "3–4 days", deliverables: ["Convert paper check sheets into digital checklists", "Train inspectors on phones/tablets", "FPY and PPM dashboard live"] },
  { name: "ISO 9001 readiness", days: "10–15 days", deliverables: ["Process map and documented information", "Internal audit and management review", "Certification audit support"] },
];


const ACQUISITION: [string, string][] = [
  ["Warm network first", "List 30 people from past employers, suppliers and customers. Tell them what you now offer and ask who is struggling with complaints or audits."],
  ["Industrial associations", "Attend local chamber, MSME and industrial-estate meetings; offer a short talk on 8D or reducing rejection."],
  ["LinkedIn, practically", "Post one short lesson per week from real work (with no client names). Comment on plant heads' and quality heads' posts."],
  ["Entry offer", "A fixed-price 2-day gap assessment is easy to approve and naturally leads to a larger project."],
  ["Follow-up rhythm", "Track leads in a simple sheet: contacted → meeting → proposal → won/lost. Follow up after 3, 7 and 14 days."],
];

export default function BusinessStarter() {
  return (
    <>
      <Breadcrumbs items={[["Business Starter Hub", "/business-starter"]]} />
      <section className="max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Business Starter Hub</h1>
        <p className="mt-6 text-lg text-muted-foreground">A practical toolkit for quality professionals starting a consulting or manufacturing-service business — from first package to first clients.</p>
        <nav aria-label="Sections" className="mt-6 flex flex-wrap gap-2 text-sm">
          {[["Roadmap", "roadmap"], ["Service packages", "packages"], ["Pricing worksheet", "pricing"], ["Business plan", "plan"], ["Proposal template", "proposal"], ["Finding clients", "clients"]].map(([l, id]) => (
            <a key={id} href={`#${id}`} className="rounded-full border px-3 py-1 transition hover:border-primary hover:text-primary">{l}</a>
          ))}
        </nav>
      </section>

      <section id="roadmap" className="scroll-mt-28">
        <h2 className="text-3xl">Startup roadmap</h2>
        <ol className="mt-6 grid gap-3 md:grid-cols-2">
          {ROADMAP.map(([t, d], i) => (
            <li key={t} className="flex gap-4 rounded-2xl border p-5">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>
              <div><h3 className="font-sans font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section id="packages" className="mt-16 scroll-mt-28">
        <h2 className="text-3xl">Sample service packages</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PACKAGES.map((p) => (
            <div key={p.name} className="glass rounded-2xl p-5">
              <h3 className="font-sans font-semibold">{p.name}</h3>
              <p className="text-xs text-muted-foreground">{p.days}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{p.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="mt-16 scroll-mt-28">
        <h2 className="text-3xl">Pricing worksheet</h2>
        <p className="mb-6 mt-2 text-muted-foreground">Change the numbers to see a day rate that covers your income and costs. It is a starting point — check what clients in your region pay.</p>
        <PricingWorksheet />
      </section>

      <section className="mt-16 grid gap-4 md:grid-cols-2">
        <div id="plan" className="scroll-mt-28 rounded-2xl border p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="font-sans text-xl font-semibold">Business-plan outline</h2><TemplateDownload name="business-plan-outline.txt" body={PLAN} /></div>
          <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap text-xs text-muted-foreground">{PLAN}</pre>
        </div>
        <div id="proposal" className="scroll-mt-28 rounded-2xl border p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="font-sans text-xl font-semibold">Client proposal template</h2><TemplateDownload name="client-proposal-template.txt" body={PROPOSAL} /></div>
          <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap text-xs text-muted-foreground">{PROPOSAL}</pre>
        </div>
      </section>

      <section id="clients" className="mt-16 scroll-mt-28">
        <h2 className="text-3xl">Client acquisition guide</h2>
        <dl className="mt-6 max-w-3xl divide-y rounded-2xl border">
          {ACQUISITION.map(([t, d]) => <div key={t} className="grid gap-1 p-4 sm:grid-cols-[12rem_1fr]"><dt className="font-medium">{t}</dt><dd className="text-sm text-muted-foreground">{d}</dd></div>)}
        </dl>
        <p className="mt-6 text-sm text-muted-foreground">Deliver consistently with QCIN: <Link href="/templates" className="text-primary hover:underline">checklist templates</Link>, <Link href="/learn" className="text-primary hover:underline">Learning Centre</Link> and the <Link href="/pricing" className="text-primary hover:underline">Free / Solo plan</Link> for a single consultant.</p>
      </section>
      <CtaBand />
    </>
  );
}
