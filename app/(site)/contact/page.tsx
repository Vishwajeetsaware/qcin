import { Building2, Clock, LifeBuoy, Mail, MapPin, MessageSquareText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, DEMO_MAIL, SALES_MAIL } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { BUSINESS as B } from "@/lib/business";

export const metadata: Metadata = {
  title: "Contact & Support",
  description: "Contact QCIN for product support, demos, sales and billing questions: email qcintechnology@gmail.com or SMS 9016670755. Based in Silvassa, Dadra & Nagar Haveli, India.",
  alternates: { canonical: "/contact" },
};

const ROWS: [typeof Mail, string, React.ReactNode][] = [
  [Mail, "Email", <a key="e" href={`mailto:${B.email}`} className="text-primary hover:underline">{B.email}</a>],
  [MessageSquareText, "SMS", <><a key="s" href={`sms:+91${B.phone.replace(/\D/g, "").slice(-10)}`} className="text-primary hover:underline">{B.phone}</a> <span className="text-sm text-muted-foreground">({B.phoneNote})</span></>],
  [MapPin, "Location", B.address],
  [Clock, "Support hours", B.supportHours],
  [Building2, "Business", B.legalName],
];

export default function Contact() {
  return (
    <>
      <Breadcrumbs items={[["Contact & Support", "/contact"]]} />
      <section className="max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Contact & support</h1>
        <p className="mt-6 text-lg text-muted-foreground">Questions about QCIN, a demo for your team, or help with your workspace — we reply within one business day.</p>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <dl className="glass divide-y rounded-2xl">
          {ROWS.map(([Icon, label, value]) => (
            <div key={label} className="flex gap-4 p-5">
              <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-0.5">{value}</dd></div>
            </div>
          ))}
        </dl>
        <div className="space-y-4">
          {[
            ["Sales & demos", "See QCIN with your own parts and processes, or discuss Enterprise.", [["Book a demo", DEMO_MAIL], ["Contact sales", SALES_MAIL]]],
            ["Product support", "Signed-in customers: include your company name and a screenshot if possible.", [["Email support", `mailto:${B.email}?subject=${encodeURIComponent("QCIN support request")}`]]],
          ].map(([t, d, links]) => (
            <div key={t as string} className="rounded-2xl border p-5">
              <h2 className="flex items-center gap-2 font-sans font-semibold"><LifeBuoy className="size-4 text-primary" />{t as string}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{d as string}</p>
              <div className="mt-4 flex flex-wrap gap-2">{(links as string[][]).map(([l, h], i) => <Button key={l} size="sm" variant={i ? "outline" : "default"} asChild><a href={h}>{l}</a></Button>)}</div>
            </div>
          ))}
          <p className="text-sm text-muted-foreground">Complaints: see <Link href="/grievance-redressal" className="text-primary hover:underline">Grievance Redressal</Link>. Billing: see <Link href="/refund-policy" className="text-primary hover:underline">Refund & Cancellation</Link>.</p>
        </div>
      </div>
    </>
  );
}
