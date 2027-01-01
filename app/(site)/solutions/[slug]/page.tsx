import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, CtaBand, DEMO_MAIL, Faq } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { ARTICLES } from "@/lib/articles";
import { INDUSTRIES } from "@/lib/industries";
import { SEO_PAGES } from "@/lib/seo-pages";

export const dynamicParams = false;
export const generateStaticParams = () => SEO_PAGES.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = SEO_PAGES.find((x) => x.slug === slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: `/solutions/${page.slug}` },
    openGraph: { title: `${page.title} | QCIN`, description: page.description, url: `/solutions/${page.slug}`, type: "website" },
    twitter: { card: "summary_large_image", title: `${page.title} | QCIN`, description: page.description },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = SEO_PAGES.find((x) => x.slug === slug);
  if (!p) notFound();
  const industries = INDUSTRIES.filter((x) => p.industries.includes(x.slug));
  const articles = ARTICLES.filter((a) => p.articles.includes(a.slug));

  return (
    <>
      <Breadcrumbs items={[["Solutions", "/solutions"], [p.title, `/solutions/${p.slug}`]]} />
      <section className="max-w-3xl py-14">
        <p className="text-xs font-medium uppercase tracking-widest text-primary">{p.keyword}</p>
        <h1 className="mt-4 text-5xl leading-[1.05] sm:text-6xl">{p.h1}</h1>
        <p className="mt-6 text-lg text-muted-foreground">{p.description}</p>
        <p className="mt-3 text-muted-foreground">{p.intro}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" asChild><Link href="/signup">Start free trial <ArrowRight /></Link></Button>
          <Button size="lg" variant="outline" asChild><a href={DEMO_MAIL}>Book a demo</a></Button>
        </div>
      </section>

      <section aria-labelledby="problems">
        <h2 id="problems" className="text-4xl">The problems it solves</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {p.problems.map(([t, d]) => <article key={t} className="rounded-2xl border p-6"><h3 className="font-sans text-base font-semibold">{t}</h3><p className="mt-2 text-sm text-muted-foreground">{d}</p></article>)}
        </div>
      </section>

      <section aria-labelledby="workflow" className="mt-20">
        <h2 id="workflow" className="text-4xl">How it works in QCIN</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {p.workflow.map(([t, d], i) => (
            <li key={t} className="glass rounded-2xl p-6">
              <span className="grid size-8 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary">{i + 1}</span>
              <h3 className="mt-3 font-sans text-base font-semibold">{t}</h3><p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="features" className="mt-20">
        <h2 id="features" className="text-4xl">Key capabilities</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {p.features.map(([t, d]) => (
            <article key={t} className="glass rounded-2xl p-6">
              <h3 className="flex items-center gap-2 font-sans text-base font-semibold"><CheckCircle2 className="size-5 text-primary" />{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </article>
          ))}
        </div>
      </section>

      <Faq items={p.faq} />

      <section aria-labelledby="related" className="mt-20 grid gap-10 lg:grid-cols-3">
        <h2 id="related" className="sr-only">Related pages</h2>
        {industries.length > 0 && (
          <div><h3 className="font-sans font-semibold">Industries</h3>
            <ul className="mt-3 space-y-2 text-sm">{industries.map((x) => <li key={x.slug}><Link href={`/industries/${x.slug}`} className="text-muted-foreground hover:text-primary">{x.keyword}</Link></li>)}</ul></div>
        )}
        {articles.length > 0 && (
          <div><h3 className="font-sans font-semibold">Guides</h3>
            <ul className="mt-3 space-y-2 text-sm">{articles.map((a) => <li key={a.slug}><Link href={`/resources/${a.slug}`} className="text-muted-foreground hover:text-primary">{a.title}</Link></li>)}</ul></div>
        )}
        <div><h3 className="font-sans font-semibold">More solutions</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {SEO_PAGES.filter((x) => x.slug !== p.slug).slice(0, 6).map((x) => <li key={x.slug}><Link href={`/solutions/${x.slug}`} className="text-muted-foreground first-letter:uppercase hover:text-primary">{x.keyword}</Link></li>)}
            <li><Link href="/pricing" className="text-muted-foreground hover:text-primary">QCIN pricing and plans</Link></li>
          </ul></div>
      </section>
      <CtaBand />
    </>
  );
}
