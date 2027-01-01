import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, CtaBand } from "@/components/site-chrome";
import { ARTICLES, TEMPLATES } from "@/lib/articles";

export const metadata: Metadata = {
  title: "Manufacturing Quality Guides & Free Templates",
  description: "Practical guides on SPC, CAPA vs NCR, 8D problem solving, lot traceability, supplier quality and ISO 9001 — plus free 8D, NCR, inspection and audit templates.",
  alternates: { canonical: "/resources" },
};

export default function Resources() {
  return (
    <>
      <Breadcrumbs items={[["Resources", "/resources"]]} />
      <section className="max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Manufacturing quality guides & templates</h1>
        <p className="mt-6 text-lg text-muted-foreground">Practical, vendor-neutral explanations of the methods quality teams use every day. Free to read, share and link to.</p>
      </section>

      <section aria-labelledby="guides">
        <h2 id="guides" className="text-3xl">Guides</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.map((a) => (
            <li key={a.slug}>
              <Link href={`/resources/${a.slug}`} className="glass flex h-full flex-col rounded-2xl p-6 transition hover:-translate-y-0.5 hover:border-primary/40">
                <p className="text-xs uppercase tracking-wide text-primary">{a.keyword}</p>
                <h3 className="mt-2 font-sans text-base font-semibold">{a.title}</h3>
                <p className="mt-2 flex-1 text-sm text-muted-foreground">{a.summary}</p>
                <p className="mt-4 text-xs text-muted-foreground">{a.readMinutes} min read</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="templates" className="mt-20">
        <h2 id="templates" className="text-3xl">Free templates</h2>
        <p className="mt-2 text-muted-foreground">Spreadsheet templates you can use as-is — no sign-up required.</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {TEMPLATES.map((t) => (
            <li key={t.file} className="flex items-start justify-between gap-4 rounded-2xl border p-5">
              <div><h3 className="font-sans font-semibold">{t.title}</h3><p className="mt-1 text-sm text-muted-foreground">{t.description}</p><p className="mt-1 text-xs text-muted-foreground">{t.format}</p></div>
              <a href={t.file} download className="glass inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm hover:text-primary" aria-label={`Download ${t.title}`}><Download className="size-4" />Download</a>
            </li>
          ))}
        </ul>
      </section>
      <CtaBand title="Ready to move these templates into a live system?" />
    </>
  );
}
