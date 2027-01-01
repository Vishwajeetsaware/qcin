import { Calculator, FileSpreadsheet, FileText, Globe, Receipt, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { PRODUCTS, SERVICES } from "@/lib/business-helper";
import { CONTACT_EMAIL } from "@/lib/utils";
import { sendEnquiry } from "./actions";

export const metadata: Metadata = {
  title: "Business Helper – Free Invoice Generator, Profit Calculator & Small-Business Templates",
  description: "Free invoice and quotation generator, business profit calculator and expense calculator, affordable invoice templates for small businesses in India, and simple website services.",
  alternates: { canonical: "/business-helper" },
};

const TOOLS = [
  { id: "profit", icon: Calculator, t: "Profit & selling-price calculator", d: "Cost + expenses → profit, margin and markup, with the working shown." },
  { id: "invoice", icon: Receipt, t: "Invoice & quotation generator", d: "Fill in your details and items, then download a PDF. No sign-up." },
  { id: "expenses", icon: Wallet, t: "Business expense calculator", d: "List revenue and expenses, see the net result and print a summary." },
];
const card = "glass rounded-2xl p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0";
const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm";

export default async function BusinessHelper({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const { sent, error } = await searchParams;
  return (
    <>
      <Breadcrumbs items={[["Business Helper", "/business-helper"]]} />
      <section className="relative overflow-hidden py-16 text-center">
        <div className="absolute inset-x-0 top-0 -z-10 mx-auto size-[28rem] rounded-full bg-gradient-to-br from-teal-400/25 via-cyan-500/15 to-blue-600/20 blur-3xl" aria-hidden />
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">QCIN Business Helper</p>
        <h1 className="mx-auto mt-4 max-w-3xl text-5xl leading-[1.05] sm:text-6xl">Tools, templates and services to run your small business</h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">An independent helper for individuals, students, freelancers, entrepreneurs and small businesses across India: free calculators and an invoice generator, low-cost templates, and simple website services.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild><Link href="/business-helper/tools">Use the free tools</Link></Button>
          <Button variant="outline" asChild><a href="#products">Browse templates</a></Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Separate from QCIN&apos;s manufacturing quality software. <Link href="/business-helper/status" className="text-primary hover:underline">Check an existing order</Link></p>
      </section>

      <section id="tools" aria-labelledby="h-tools" className="scroll-mt-28">
        <h2 id="h-tools" className="text-3xl">Free business tools</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {TOOLS.map(({ id, icon: Icon, t, d }) => (
            <Link key={id} href={`/business-helper/tools#${id}`} className={card}>
              <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
              <h3 className="mt-4 font-sans font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p>
              <span className="mt-3 inline-block text-sm font-medium text-primary">Open free tool →</span>
            </Link>
          ))}
        </div>
      </section>

      <section id="products" aria-labelledby="h-products" className="mt-20 scroll-mt-28">
        <h2 id="h-products" className="text-3xl">Digital products</h2>
        <p className="mt-2 text-muted-foreground">Original QCIN templates. Download links unlock after your UPI payment is verified.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {PRODUCTS.map((p, i) => (
            <article key={p.id} className={`${card} flex flex-col`}>
              <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">{i === 2 ? <FileText className="size-5" /> : <FileSpreadsheet className="size-5" />}</span>
              <h3 className="mt-4 font-sans font-semibold">{p.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p.summary}</p>
              <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm">{p.includes.map((x) => <li key={x}>{x}</li>)}</ul>
              <div className="mt-5 flex items-center justify-between"><p className="text-2xl font-semibold">₹{p.price}</p><Button size="sm" asChild><Link href={`/business-helper/checkout/${p.id}`}>Buy</Link></Button></div>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">Looking for free templates? See the <Link href="/business-starter" className="text-primary hover:underline">Business Starter Hub</Link> and the <Link href="/templates" className="text-primary hover:underline">checklist template library</Link>.</p>
      </section>

      <section id="services" aria-labelledby="h-services" className="mt-20 scroll-mt-28">
        <h2 id="h-services" className="text-3xl">Website & digital services</h2>
        <p className="mt-2 text-muted-foreground">Indicative starting prices. Work starts after payment verification and once we have your content.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {SERVICES.map((s) => (
            <article key={s.id} className={`${card} flex flex-col`}>
              <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">{s.id === "digital-setup" ? <Smartphone className="size-5" /> : <Globe className="size-5" />}</span>
              <h3 className="mt-4 font-sans font-semibold">{s.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.summary}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{s.deliverables.map((x) => <li key={x}>{x}</li>)}</ul>
              <p className="mt-3 text-xs"><strong>Delivery:</strong> {s.delivery}</p>
              <ul className="mt-1 flex-1 space-y-0.5 text-xs text-muted-foreground">{s.limits.map((x) => <li key={x}>• {x}</li>)}</ul>
              <div className="mt-5 flex items-center justify-between"><p className="text-2xl font-semibold"><span className="text-sm font-normal text-muted-foreground">from </span>₹{s.price.toLocaleString("en-IN")}</p><Button size="sm" asChild><Link href={`/business-helper/checkout/${s.id}`}>Order</Link></Button></div>
            </article>
          ))}
        </div>

        <form action={sendEnquiry} className="glass mt-8 grid gap-4 rounded-2xl p-6 sm:grid-cols-2">
          <h3 className="font-sans text-lg font-semibold sm:col-span-2">Not sure? Send an enquiry</h3>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          <div><Label htmlFor="e-service">Service</Label><select id="e-service" name="service" required className={sel}>{SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div><Label htmlFor="e-name">Your name</Label><Input id="e-name" name="name" required minLength={2} maxLength={100} /></div>
          <div><Label htmlFor="e-email">Email</Label><Input id="e-email" name="email" type="email" required /></div>
          <div><Label htmlFor="e-phone">Phone (optional)</Label><Input id="e-phone" name="phone" type="tel" pattern="[0-9+\s\-]{7,20}" /></div>
          <div className="sm:col-span-2"><Label htmlFor="e-msg">What do you need?</Label><textarea id="e-msg" name="message" required minLength={10} maxLength={2000} rows={4} className="w-full rounded-md border bg-background/50 p-3 text-sm" /></div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button type="submit">Send enquiry</Button>
            <span className="text-xs text-muted-foreground">Or email <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">{CONTACT_EMAIL}</a></span>
            {sent && <span className="text-sm text-primary" role="status">Thank you — we&apos;ll reply by email.</span>}
            {error && <span className="text-sm text-destructive" role="alert">{error}</span>}
          </div>
        </form>
      </section>

      <section id="payments" aria-labelledby="h-pay" className="mt-20 scroll-mt-28">
        <h2 id="h-pay" className="text-3xl">How payments work</h2>
        <ol className="mt-6 grid gap-3 md:grid-cols-4">
          {["Choose a product or service and enter your name and email.", "You get a unique order reference and a UPI QR with the exact amount.", "Pay in any UPI app, then submit the UPI transaction ID (and optionally a screenshot).", "We check our bank records manually. Once verified, downloads unlock or your service starts."].map((s, i) => (
            <li key={s} className="rounded-2xl border p-5 text-sm"><span className="mb-2 grid size-8 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>{s}</li>
          ))}
        </ol>
        <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />QR payments are verified manually — they are not detected automatically. We will never ask for your UPI PIN, OTP, bank password or card details.</p>
        <nav aria-label="Policies" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {[["Terms", "/terms"], ["Privacy", "/privacy"], ["Refund & cancellation", "/refund-policy"], ["Delivery & timelines", "/service-delivery"], ["Contact & support", "/contact"], ["My orders", "/business-helper/status"]].map(([l, h]) => <Link key={h} href={h} className="text-primary hover:underline">{l}</Link>)}
        </nav>
      </section>
    </>
  );
}
