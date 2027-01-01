import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, CtaBand } from "@/components/site-chrome";
import { STEP_TYPES } from "@/lib/inspection";
import { INDUSTRY_PACKS, templatesFor } from "@/lib/template-library";

export const metadata: Metadata = {
  title: "Free Inspection Checklist Template Library",
  description: "Free digital inspection checklist templates for machining, automotive, electronics, plastics, food packaging and pharma — use them in QCIN in one click.",
  alternates: { canonical: "/templates" },
};

export default function TemplateLibrary() {
  return (
    <>
      <Breadcrumbs items={[["Template library", "/templates"]]} />
      <section className="max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Inspection checklist template library</h1>
        <p className="mt-6 text-lg text-muted-foreground">Ready-made digital checklists with measurements, tolerances, photo evidence and barcode steps. Open one in QCIN and edit it to match your drawings.</p>
      </section>

      {INDUSTRY_PACKS.map((pack) => (
        <section key={pack.id} aria-labelledby={`pack-${pack.id}`} className="mb-12">
          <h2 id={`pack-${pack.id}`} className="text-3xl">{pack.name}</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {templatesFor(pack.id).map((t) => (
              <li key={t.slug} className="glass flex flex-col rounded-2xl p-6">
                <h3 className="font-sans text-base font-semibold">{t.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{t.description}</p>
                <ol className="mt-4 flex-1 list-decimal space-y-1 pl-5 text-sm">
                  {t.steps.map((s) => (
                    <li key={s.title}>{s.title} <span className="text-xs text-muted-foreground">· {STEP_TYPES[s.type]}{s.type === "measure" ? ` ${s.lsl}–${s.usl} ${s.unit}` : ""}</span></li>
                  ))}
                </ol>
                <Link href={`/inspections/templates?use=${t.slug}`} className="mt-5 text-sm font-medium text-primary hover:underline">Use this template in QCIN →</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <CtaBand />
    </>
  );
}
