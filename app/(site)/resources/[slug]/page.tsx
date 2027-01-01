import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { Breadcrumbs, CtaBand } from "@/components/site-chrome";
import { ARTICLES } from "@/lib/articles";
import { SEO_PAGES } from "@/lib/seo-pages";
import { SITE_URL } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) return {};
  return {
    title: a.title,
    description: a.description,
    alternates: { canonical: `/resources/${a.slug}` },
    openGraph: { type: "article", title: a.title, description: a.description, url: `/resources/${a.slug}`, publishedTime: a.published },
  };
}

const date = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) notFound();
  const related = SEO_PAGES.filter((p) => a.related.includes(p.slug));
  const more = ARTICLES.filter((x) => x.slug !== a.slug).slice(0, 3);

  return (
    <>
      <Breadcrumbs items={[["Resources", "/resources"], [a.title, `/resources/${a.slug}`]]} />
      <article className="mx-auto max-w-3xl py-14">
        <header>
          <p className="text-xs font-medium uppercase tracking-widest text-primary">{a.keyword}</p>
          <h1 className="mt-4 text-4xl leading-[1.1] sm:text-5xl">{a.title}</h1>
          <p className="mt-4 text-sm text-muted-foreground">By the <Link href="/about" className="hover:text-primary">QCIN team</Link> · <time dateTime={a.published}>{date(a.published)}</time> · {a.readMinutes} min read</p>
          <p className="mt-6 rounded-2xl border-l-4 border-primary bg-primary/5 p-5 text-muted-foreground"><strong className="text-foreground">In short: </strong>{a.summary}</p>
        </header>
        <div className="mt-10 space-y-10 leading-relaxed">
          {a.sections.map((s) => (
            <section key={s.h}>
              <h2 className="text-3xl">{s.h}</h2>
              {s.p?.map((t, i) => <p key={i} className="mt-4 text-muted-foreground">{t}</p>)}
              {s.list && <ul className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">{s.list.map((t) => <li key={t}>{t}</li>)}</ul>}
              {s.table && (
                <div className="mt-5 overflow-x-auto rounded-xl border">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b bg-muted/40 text-left">{s.table.head.map((h) => <th key={h} scope="col" className="p-3 font-medium">{h}</th>)}</tr></thead>
                    <tbody className="divide-y">{s.table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="p-3 align-top text-muted-foreground">{c}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>
        {related.length > 0 && (
          <aside className="mt-14 rounded-2xl border p-6">
            <h2 className="font-sans font-semibold">Related QCIN solutions</h2>
            <ul className="mt-3 space-y-1.5 text-sm">{related.map((p) => <li key={p.slug}><Link href={`/solutions/${p.slug}`} className="text-primary hover:underline">{p.title}</Link></li>)}</ul>
          </aside>
        )}
        <nav aria-label="More guides" className="mt-10">
          <h2 className="font-sans font-semibold">More guides</h2>
          <ul className="mt-3 space-y-1.5 text-sm">{more.map((x) => <li key={x.slug}><Link href={`/resources/${x.slug}`} className="text-muted-foreground hover:text-primary">{x.title}</Link></li>)}</ul>
        </nav>
      </article>
      <CtaBand />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.description, datePublished: a.published, dateModified: a.published,
        mainEntityOfPage: `${SITE_URL}/resources/${a.slug}`, image: `${SITE_URL}/opengraph-image`,
        author: { "@type": "Organization", name: "QCIN", url: `${SITE_URL}/about` }, publisher: { "@id": `${SITE_URL}/#organization` },
      }} />
    </>
  );
}
