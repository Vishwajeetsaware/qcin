import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, CtaBand } from "@/components/site-chrome";
import { INDUSTRIES } from "@/lib/industries";

export const metadata: Metadata = {
  title: "Quality Management Software by Industry",
  description: "How QCIN supports automotive (IATF 16949), aerospace (AS9100), medical device and electronics manufacturers — including what is and is not built in.",
  alternates: { canonical: "/industries" },
};

export default function Industries() {
  return (
    <>
      <Breadcrumbs items={[["Industries", "/industries"]]} />
      <section className="max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Quality software for regulated, high-mix manufacturing</h1>
        <p className="mt-6 text-lg text-muted-foreground">Every industry page explains the specific quality pressures, how QCIN&apos;s modules map to them, and — honestly — which industry-specific tools are not built in.</p>
      </section>
      <ul className="grid gap-4 sm:grid-cols-2">
        {INDUSTRIES.map((x) => (
          <li key={x.slug}>
            <Link href={`/industries/${x.slug}`} className="glass block h-full rounded-2xl p-6 transition hover:-translate-y-0.5 hover:border-primary/40">
              <h2 className="font-sans text-lg font-semibold">{x.name}</h2>
              <p className="text-xs uppercase tracking-wide text-primary">{x.keyword}</p>
              <p className="mt-2 text-sm text-muted-foreground">{x.description}</p>
            </Link>
          </li>
        ))}
      </ul>
      <CtaBand />
    </>
  );
}
