import type { Metadata } from "next";
import Link from "next/link";
import { GuideChecklist, GuideTimeline } from "@/components/guide-timeline";
import { Breadcrumbs, CtaBand } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { GUIDES } from "@/lib/guide-content";
import { t, type Locale } from "@/lib/i18n";

const path = (l: Locale) => (l === "en" ? "/getting-started" : `/${l}/getting-started`);

// Localized metadata + hreflang alternates for the three Guidelines routes
export function guideMetadata(lang: Locale): Metadata {
  const g = GUIDES[lang];
  return {
    title: { absolute: g.meta.title },
    description: g.meta.description,
    alternates: { canonical: path(lang), languages: { en: path("en"), hi: path("hi"), gu: path("gu"), "x-default": path("en") } },
    openGraph: { title: g.meta.title, description: g.meta.description, url: path(lang), locale: { en: "en_IN", hi: "hi_IN", gu: "gu_IN" }[lang] },
  };
}

export function GuidePage({ lang, children }: { lang: Locale; children?: React.ReactNode }) {
  const g = GUIDES[lang];
  return (
    <div lang={lang}>
      <Breadcrumbs items={[[t(lang, "nav.guide"), path(lang)]]} />
      <section className="mx-auto max-w-3xl py-14 text-center">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">{g.h1}</h1>
        <p className="mt-6 text-lg text-muted-foreground">{g.intro}</p>
        <nav aria-label="Language" className="mt-4 flex justify-center gap-3 text-sm">
          {(["en", "hi", "gu"] as const).map((l) => (
            <Link key={l} href={path(l)} hrefLang={l} lang={l} aria-current={l === lang ? "page" : undefined}
              className={l === lang ? "font-semibold text-primary" : "text-muted-foreground hover:text-primary"}>{{ en: "English", hi: "हिन्दी", gu: "ગુજરાતી" }[l]}</Link>
          ))}
        </nav>
      </section>
      <GuideTimeline guide={g} />
      <GuideChecklist guide={g} />
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {g.cta.map(([l, h], i) => <Button key={h} variant={i ? "outline" : "default"} asChild><Link href={h}>{l}</Link></Button>)}
      </div>
      {children}
      <p className="mx-auto mt-16 max-w-3xl rounded-2xl border p-5 text-center text-sm text-muted-foreground">{g.help}</p>
      <CtaBand />
    </div>
  );
}
