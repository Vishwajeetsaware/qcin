import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site-chrome";
import { BUSINESS } from "@/lib/business";
import { POLICIES } from "@/lib/policies";

export const dynamicParams = false;
export const generateStaticParams = () => POLICIES.map((p) => ({ policy: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ policy: string }> }): Promise<Metadata> {
  const { policy } = await params;
  const p = POLICIES.find((x) => x.slug === policy);
  if (!p) return {};
  return { title: p.title, description: p.description, alternates: { canonical: `/${p.slug}` }, openGraph: { title: `${p.title} | QCIN`, description: p.description, url: `/${p.slug}` } };
}

export default async function PolicyPage({ params }: { params: Promise<{ policy: string }> }) {
  const { policy } = await params;
  const p = POLICIES.find((x) => x.slug === policy);
  if (!p) notFound();
  return (
    <>
      <Breadcrumbs items={[[p.title, `/${p.slug}`]]} />
      <article className="mx-auto max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05]">{p.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated {BUSINESS.policiesUpdated}</p>
        <p className="mt-6 text-lg text-muted-foreground">{p.intro}</p>
        <div className="mt-10 space-y-9 leading-relaxed">
          {p.sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-sans text-xl font-semibold">{s.h}</h2>
              {s.p?.map((t) => <p key={t} className="mt-3 text-muted-foreground">{t}</p>)}
              {s.list && <ul className="mt-3 list-disc space-y-2 pl-6 text-muted-foreground">{s.list.map((t) => <li key={t}>{t}</li>)}</ul>}
            </section>
          ))}
        </div>
      </article>
    </>
  );
}
