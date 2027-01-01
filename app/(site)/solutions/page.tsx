import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, CtaBand } from "@/components/site-chrome";
import { SEO_PAGES } from "@/lib/seo-pages";

export const metadata: Metadata = {
  title: "Quality Management Software Solutions for Manufacturing",
  description: "Explore QCIN solutions: QMS, SPC, digital inspection, NCR, CAPA and 8D, lot traceability, supplier quality, customer complaints, dashboards and ISO 9001 software.",
  alternates: { canonical: "/solutions" },
};

export default function Solutions() {
  return (
    <>
      <Breadcrumbs items={[["Solutions", "/solutions"]]} />
      <section className="max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Quality management software, one connected platform</h1>
        <p className="mt-6 text-lg text-muted-foreground">Each QCIN module solves a specific quality problem — and shares its data with the others, so an inspection result can become an NCR, a CAPA, a supplier score or a customer answer without re-typing.</p>
      </section>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SEO_PAGES.map((p) => (
          <li key={p.slug}>
            <Link href={`/solutions/${p.slug}`} className="glass block h-full rounded-2xl p-6 transition hover:-translate-y-0.5 hover:border-primary/40">
              <h2 className="font-sans text-base font-semibold first-letter:uppercase">{p.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{p.intro}</p>
            </Link>
          </li>
        ))}
      </ul>
      <CtaBand />
    </>
  );
}
