import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, CtaBand, DEMO_MAIL, Faq } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { INDUSTRIES } from "@/lib/industries";
import { SEO_PAGES } from "@/lib/seo-pages";

export const dynamicParams = false;
export const generateStaticParams = () => INDUSTRIES.map((x) => ({ slug: x.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const x = INDUSTRIES.find((i) => i.slug === slug);
  if (!x) return {};
  return {
    title: { absolute: `${x.title} | QCIN` },
    description: x.description,
    alternates: { canonical: `/industries/${x.slug}` },
    openGraph: { title: x.title, description: x.description, url: `/industries/${x.slug}`, type: "website" },
  };
}

export default async function IndustryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const x = INDUSTRIES.find((i) => i.slug === slug);
  if (!x) notFound();
  const solutions = SEO_PAGES.filter((p) => x.solutions.includes(p.slug));

  return (
    <>
      <Breadcrumbs items={[["Industries", "/industries"], [x.name, `/industries/${x.slug}`]]} />
      <section className="max-w-3xl py-14">
        <p className="text-xs font-medium uppercase tracking-widest text-primary">{x.keyword}</p>
        <h1 className="mt-4 text-5xl leading-[1.05] sm:text-6xl">{x.h1}</h1>
        <p className="mt-6 text-lg text-muted-foreground">{x.intro}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" asChild><Link href="/signup">Start free trial <ArrowRight /></Link></Button>
          <Button size="lg" variant="outline" asChild><a href={DEMO_MAIL}>Book a demo</a></Button>
        </div>
      </section>

      <section aria-labelledby="challenges">
        <h2 id="challenges" className="text-4xl">{x.name} quality challenges</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {x.challenges.map(([t, d]) => <article key={t} className="rounded-2xl border p-6"><h3 className="font-sans text-base font-semibold">{t}</h3><p className="mt-2 text-sm text-muted-foreground">{d}</p></article>)}
        </div>
      </section>

      <section aria-labelledby="fit" className="mt-20">
        <h2 id="fit" className="text-4xl">How QCIN supports {x.name.toLowerCase()} teams</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {x.fit.map(([t, d]) => (
            <article key={t} className="glass rounded-2xl p-6">
              <h3 className="flex items-center gap-2 font-sans text-base font-semibold"><CheckCircle2 className="size-5 text-primary" />{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="limits" className="mt-14 max-w-3xl rounded-2xl border border-dashed p-6">
        <h2 id="limits" className="flex items-center gap-2 font-sans text-lg font-semibold"><Info className="size-5 text-primary" />What QCIN does not do (yet)</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">{x.limits.map((l) => <li key={l}>{l}</li>)}</ul>
      </section>

      <section aria-labelledby="modules" className="mt-20">
        <h2 id="modules" className="text-3xl">Relevant QCIN modules</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {solutions.map((p) => <li key={p.slug}><Link href={`/solutions/${p.slug}`} className="glass block rounded-xl px-4 py-3 text-sm transition hover:text-primary">{p.title} <ArrowRight className="inline size-3.5" /></Link></li>)}
        </ul>
      </section>

      <Faq items={x.faq} />
      <CtaBand title={`Run a ${x.name.toLowerCase()} quality pilot in QCIN.`} />
    </>
  );
}
