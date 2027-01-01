import { Check, Gift, Minus, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Breadcrumbs, CtaBand, DEMO_MAIL, Faq, SALES_MAIL } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { ANNUAL_MONTHS_CHARGED, FEATURES, LAUNCH_OFFER_LAST_DAY, PLANS, TRIAL_DAYS, UPGRADE_LOCK_DAYS, annualSaving, inr, isPaidPlan, launchOfferActive, priceFor } from "@/lib/pricing";
import { SITE_URL, cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing & Subscription Plans – QMS Software in INR",
  description: `QCIN pricing for manufacturing quality control software: free ${TRIAL_DAYS}-day trial, Starter ₹2,499/month, Professional ₹6,999/month, annual savings and Enterprise plans.`,
  alternates: { canonical: "/pricing" },
};

export const revalidate = 3600; // launch-offer banner switches off on time

const taxNote = "Prices in INR. Applicable taxes are charged as required by law.";

const FAQ: [string, string][] = [
  ["Do I need a card to start the trial?", `No. Every new company starts on Starter with a ${TRIAL_DAYS}-day free trial and needs only an email address.`],
  ["When can I upgrade to Professional or Enterprise?", `After your first ${UPGRADE_LOCK_DAYS} days on Starter. This gives every team time to set up inspections and see the core workflow before adding more modules.`],
  ["What is the launch offer?", `Companies that register on or before ${LAUNCH_OFFER_LAST_DAY} get the Starter plan free for their first 2 months. One offer per company.`],
  ["How does annual billing work?", `Annual plans are charged ${ANNUAL_MONTHS_CHARGED} × the monthly price for 12 months of access — two months free compared with paying monthly.`],
  ["How do I pay?", "Online payment through Instamojo is being set up and is pending verification, so checkout is not live yet. To buy or upgrade now, contact sales and we will send an invoice."],
  ["Do plans renew automatically?", "No. Plans are prepaid for one month or one year and never renew without your action."],
  ["Can I pay from outside India?", "Checkout is in INR. If you need to pay in another currency or by bank transfer, contact sales and we will arrange an invoice."],
  ["What counts as a plant or user?", "A plant is a manufacturing site set up in QCIN; a user is anyone with a login to your workspace. Customer portal users are not counted as workspace users."],
];

export default function Pricing() {
  const paid = PLANS.filter((p) => isPaidPlan(p.id));
  return (
    <>
      <Breadcrumbs items={[["Pricing", "/pricing"]]} />
      <section className="mx-auto max-w-3xl py-14 text-center">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Simple pricing for manufacturing quality teams</h1>
        <p className="mt-6 text-lg text-muted-foreground">Every company starts on Starter with a free trial. Pay monthly, or save two months with annual billing. {taxNote}</p>
      </section>
      {launchOfferActive() && (
        <p className="mx-auto mb-10 flex max-w-3xl items-start gap-3 rounded-2xl border border-primary/30 bg-primary/10 p-4 text-sm">
          <Gift className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <span><strong>Website launch offer:</strong> register your company on or before {LAUNCH_OFFER_LAST_DAY} and Starter is free for your first 2 months.</span>
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {PLANS.map((p) => (
          <article key={p.id} className={cn("glass relative flex flex-col rounded-2xl p-6", p.highlight && "ring-2 ring-primary")} aria-labelledby={`plan-${p.id}`}>
            {p.highlight && <p className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-primary-foreground">Most complete</p>}
            <h2 id={`plan-${p.id}`} className="font-sans text-lg font-semibold">{p.name}</h2>
            <p className="mt-1 min-h-[3.75rem] text-sm text-muted-foreground">{p.tagline}</p>
            <div className="mt-5 min-h-[5.5rem]">
              {p.monthly === null ? <p className="text-3xl font-semibold">Custom</p>
                : p.monthly === 0 ? <p className="text-3xl font-semibold">₹0 <span className="text-sm font-normal text-muted-foreground">{p.id === "free" ? "forever" : `for ${TRIAL_DAYS} days`}</span></p>
                : isPaidPlan(p.id) && (
                  <>
                    <p className="text-3xl font-semibold">{inr(p.monthly)} <span className="text-sm font-normal text-muted-foreground">/ month</span></p>
                    <p className="mt-1 text-sm text-muted-foreground">or {inr(priceFor(p.id, "annual"))} / year — <span className="text-accent">save {inr(annualSaving(p.id))}</span></p>
                  </>
                )}
            </div>
            <ul className="mt-4 space-y-1.5 text-sm">
              <li>{p.plants}</li><li>{p.users}</li><li className="text-muted-foreground">{p.support}</li>
            </ul>
            <div className="mt-auto grid gap-2 pt-6">
              {p.id === "free" && <Button asChild variant="outline"><Link href="/signup?plan=free">Start free</Link></Button>}
              {p.id === "trial" && <Button asChild><Link href="/signup?plan=starter">Start free trial</Link></Button>}
              {p.id === "starter" && <Button asChild variant="outline"><Link href="/signup?plan=starter">{launchOfferActive() ? "Start free — launch offer" : "Start on Starter"}</Link></Button>}
              {p.id === "professional" && (
                <>
                  <Button asChild><Link href="/signup?plan=starter">Start on Starter</Link></Button>
                  <p className="text-center text-xs text-muted-foreground">Upgrade available after {UPGRADE_LOCK_DAYS} days · <a href={SALES_MAIL} className="hover:text-primary">Contact sales</a></p>
                </>
              )}
              {p.id === "enterprise" && (
                <>
                  <Button asChild><a href={SALES_MAIL}>Contact sales</a></Button>
                  <Button asChild variant="ghost"><a href={DEMO_MAIL}>Book a demo</a></Button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>

      <section aria-labelledby="compare" className="mt-20">
        <h2 id="compare" className="text-4xl">Compare plans</h2>
        <div className="mt-8 overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[40rem] text-sm">
            <caption className="sr-only">Features included in each QCIN plan</caption>
            <thead><tr className="border-b bg-muted/40 text-left">
              <th scope="col" className="p-4 font-medium">Feature</th>
              {PLANS.map((p) => <th key={p.id} scope="col" className="p-4 text-center font-medium">{p.name}</th>)}
            </tr></thead>
            <tbody className="divide-y">
              <tr><th scope="row" className="p-4 text-left font-normal">Plants</th>{PLANS.map((p) => <td key={p.id} className="p-4 text-center">{p.plants}</td>)}</tr>
              <tr><th scope="row" className="p-4 text-left font-normal">Users</th>{PLANS.map((p) => <td key={p.id} className="p-4 text-center">{p.users}</td>)}</tr>
              {FEATURES.map((f) => (
                <tr key={f.name}>
                  <th scope="row" className="p-4 text-left font-normal">{f.name}</th>
                  {PLANS.map((p) => (
                    <td key={p.id} className="p-4 text-center">
                      {f.plans.includes(p.id) ? <Check className="mx-auto size-4 text-primary" aria-label="Included" /> : <Minus className="mx-auto size-4 text-muted-foreground/50" aria-label="Not included" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{taxNote} The free trial runs on Starter features. Enterprise limits and terms are agreed in writing.</p>
      </section>

      <section aria-labelledby="payments" className="mt-14 flex max-w-3xl items-start gap-3 rounded-2xl border border-dashed p-5 text-sm">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div>
          <h2 id="payments" className="font-sans font-semibold">Payments</h2>
          <p className="mt-1 text-muted-foreground">Online payments will be processed by Instamojo — merchant verification is pending, so checkout is not active yet. Until then, <a href={SALES_MAIL} className="text-primary hover:underline">contact sales</a> to purchase by invoice. See our <Link href="/refund-policy" className="text-primary hover:underline">Refund & Cancellation Policy</Link> and <Link href="/service-delivery" className="text-primary hover:underline">Service Delivery Policy</Link>.</p>
        </div>
      </section>

      <Faq items={FAQ} title="Pricing questions" />
      <p className="mt-10 text-sm text-muted-foreground">Not sure which plan fits? Read how QCIN covers <Link href="/solutions/quality-management-system-manufacturing" className="text-primary hover:underline">quality management for manufacturing</Link> or browse <Link href="/industries" className="text-primary hover:underline">industry use cases</Link>.</p>
      <CtaBand />

      <JsonLd data={{
        "@context": "https://schema.org", "@type": "SoftwareApplication", name: "QCIN", applicationCategory: "BusinessApplication", operatingSystem: "Web browser",
        url: `${SITE_URL}/pricing`, publisher: { "@id": `${SITE_URL}/#organization` },
        offers: paid.flatMap((p) => (["monthly", "annual"] as const).map((c) => ({
          "@type": "Offer", name: `${p.name} (${c})`, price: priceFor(p.id as "starter" | "professional", c), priceCurrency: "INR", url: `${SITE_URL}/pricing`,
        }))),
      }} />
    </>
  );
}
