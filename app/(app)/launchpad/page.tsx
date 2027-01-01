import { CheckCircle2, Circle, Rocket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { t, type Key } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { getTenant } from "@/lib/supabase/server";
import { INDUSTRY_PACKS } from "@/lib/template-library";
import { cn } from "@/lib/utils";
import { installPack } from "./actions";

export const metadata: Metadata = { title: "Quality Launchpad" };
export const dynamic = "force-dynamic";

// 15-minute Quality Launchpad: each step is ticked automatically from real workspace data.
export default async function Launchpad({ searchParams }: { searchParams: Promise<{ installed?: string; error?: string }> }) {
  const { installed, error } = await searchParams;
  const [{ supabase, companyId, role }, lang] = await Promise.all([getTenant(), getLocale()]);
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  const count = (t: string) => supabase.from(t).select("*", { count: "exact", head: true }).eq("company_id", companyId).then((r) => r.count ?? 0);
  const [plants, templates, inspections, ncrs, members, integ, push] = await Promise.all([
    count("plants"), count("checklist_templates"), count("inspections"), count("ncrs"), count("memberships"),
    supabase.from("integrations").select("company_id").eq("company_id", companyId).maybeSingle().then((r) => (r.data ? 1 : 0)),
    supabase.from("push_subscriptions").select("id", { count: "exact", head: true }).then((r) => r.count ?? 0), // RLS: own devices only
  ]);
  const founder = role === "company_admin";

  const L = (k: Key, v?: Record<string, string | number>) => t(lang, k, v);
  const steps = [
    { done: plants > 0, min: 2, title: L("lp.s1"), body: L("lp.s1b"), href: "/settings?tab=plants", cta: L("lp.s1c") },
    { done: templates > 0, min: 2, title: L("lp.s2"), body: L("lp.s2b"), pack: true },
    { done: inspections > 0, min: 4, title: L("lp.s3"), body: L("lp.s3b"), href: "/inspections/new", cta: L("lp.s3c") },
    { done: ncrs > 0, min: 2, title: L("lp.s4"), body: L("lp.s4b"), href: "/lite", cta: L("lp.s4c") },
    { done: members > 1, min: 2, title: L("lp.s5"), body: L("lp.s5b"), href: "/settings?tab=users", cta: L("lp.s5c"), founderOnly: true },
    { done: push > 0, min: 1, title: L("lp.s6"), body: L("lp.s6b"), href: "/settings?tab=preferences", cta: L("lp.s6c") },
    { done: integ > 0, min: 3, title: L("lp.s7"), body: L("lp.s7b"), href: "/settings?tab=integrations", cta: L("lp.s7c"), founderOnly: true },
  ];
  const done = steps.filter((s) => s.done).length;
  const minsLeft = steps.filter((s) => !s.done).reduce((a, s) => a + s.min, 0);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-3 text-4xl"><Rocket className="size-8 text-primary" />{L("lp.title")}</h1>
        <p className="mt-2 text-muted-foreground">{L("lp.sub")} {done === steps.length ? `${L("lp.done")} 🎉` : L("lp.left", { done, total: steps.length, min: minsLeft })}</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${(done / steps.length) * 100}%` }} /></div>
      </div>
      {installed && <p className="rounded-md border border-primary/40 p-3 text-sm">Installed {installed} checklist{installed === "1" ? "" : "s"}. <Link href="/inspections/templates" className="text-primary hover:underline">Review them</Link></p>}
      {error && <p className="text-sm text-destructive">{error}</p>}

      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.title}>
            <Card className={cn("flex gap-4 p-5", s.done && "opacity-70")}>
              {s.done ? <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-primary" /> : <Circle className="mt-0.5 size-6 shrink-0 text-muted-foreground" />}
              <div className="flex-1 space-y-2">
                <p className="font-medium">{i + 1}. {s.title} <span className="text-xs text-muted-foreground">· ~{s.min} {L("lp.min")}</span></p>
                <p className="text-sm text-muted-foreground">{s.body}</p>
                {s.pack ? (
                  <form action={installPack} className="flex flex-wrap gap-2">
                    {INDUSTRY_PACKS.map((p) => <button key={p.id} name="industry" value={p.id} className="rounded-full border px-3 py-1.5 text-sm transition hover:border-primary hover:text-primary">{p.name}</button>)}
                  </form>
                ) : s.founderOnly && !founder ? <p className="text-xs text-muted-foreground">{L("lp.ask")}</p>
                  : !s.done && <Link href={s.href!} className="inline-block text-sm font-medium text-primary hover:underline">{s.cta} →</Link>}
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">{L("lp.tip")}</p>
    </div>
  );
}
