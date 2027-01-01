import { ArrowLeft, ClipboardCheck, Headset, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Genealogy } from "@/components/genealogy";
import { CustomFieldValues } from "@/components/custom-fields";
import { LotActions } from "@/components/lot-actions";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { fieldsFor, getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import { KIND, type Lot, type Trace } from "@/lib/trace";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Lot genealogy" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, { data: trace }, { data: customers }, { data: ins }, { data: ncrs }, { data: cmp }] = await Promise.all([
    supabase.from("lots").select("*, products(name,sku), suppliers(name), plants(name), lines(name)").eq("id", id).maybeSingle(),
    supabase.rpc("trace_graph", { root: id }),
    supabase.from("customers").select("id,name").order("name"),
    supabase.from("inspections").select("id,created_at,passed,type,checklist_templates(name)").eq("lot_id", id).order("created_at", { ascending: false }),
    supabase.from("ncrs").select("id,number,title,status").eq("lot_id", id).order("created_at", { ascending: false }),
    supabase.from("complaints").select("id,number,subject,status").eq("lot_id", id).order("created_at", { ascending: false }),
  ]);
  if (!data) notFound();
  const lot = data as Lot & { custom: Record<string, string> | null };
  const settings = await getSettings(supabase, lot.company_id);
  const t = (trace ?? { nodes: [], edges: [] }) as Trace;
  const meta = [
    ["Product", lot.products ? `${lot.products.name} (${lot.products.sku})` : null], ["Supplier", lot.suppliers?.name], ["Supplier lot", lot.supplier_lot],
    ["Quantity", lot.qty?.toLocaleString()], ["Plant / line", [lot.plants?.name, lot.lines?.name].filter(Boolean).join(" / ")], ["Shift", lot.shift],
    [lot.kind === "material" ? "Received" : "Produced", lot.produced_at && new Date(lot.produced_at).toLocaleDateString()],
  ];
  const related = [
    { icon: ClipboardCheck, title: "Inspections", items: ((ins ?? []) as unknown as { id: string; created_at: string; passed: boolean | null; checklist_templates: { name: string } | null }[])
      .map((i) => ({ href: `/inspections/${i.id}`, label: i.checklist_templates?.name ?? "Inspection", sub: new Date(i.created_at).toLocaleDateString(), bad: i.passed === false })) },
    { icon: ShieldAlert, title: "NCRs", items: (ncrs ?? []).map((n) => ({ href: `/ncr/${n.id}`, label: n.title as string, sub: n.number as string, bad: n.status !== "closed" })) },
    { icon: Headset, title: "Complaints", items: (cmp ?? []).map((c) => ({ href: `/complaints/${c.id}`, label: c.subject as string, sub: c.number as string, bad: c.status !== "closed" })) },
  ];

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild><Link href="/traceability"><ArrowLeft />All lots</Link></Button>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", KIND[lot.kind].tone)}>{KIND[lot.kind].label}</span>
          {lot.hold && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-500">On hold</span>}
        </div>
        <h1 className="font-mono text-4xl sm:text-5xl">{lot.code}</h1>
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          {meta.filter(([, v]) => v).map(([l, v]) => <div key={l}><dt className="text-xs text-muted-foreground">{l}</dt><dd className="text-sm font-medium">{v}</dd></div>)}
        </dl>
        <CustomFieldValues fields={fieldsFor(settings, "lots")} values={lot.custom} />
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Genealogy</CardTitle>
              <p className="text-xs text-muted-foreground">← backward to materials · forward to products →</p>
            </div>
            <Genealogy trace={t} rootId={lot.id} />
          </Card>
          <div className="grid gap-4 md:grid-cols-3">
            {related.map(({ icon: Icon, title, items }) => (
              <Card key={title} className="space-y-3">
                <CardTitle className="flex items-center gap-2"><Icon className="size-4" />{title} <span className="opacity-60">({items.length})</span></CardTitle>
                {items.length ? (
                  <ul className="space-y-1">
                    {items.map((x) => (
                      <li key={x.href}>
                        <Link href={x.href} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition hover:bg-muted">
                          <span className={cn("size-1.5 shrink-0 rounded-full", x.bad ? "bg-destructive" : "bg-accent")} />
                          <span className="flex-1 truncate">{x.label}</span><span className="shrink-0 font-mono text-[11px] text-muted-foreground">{x.sub}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-xs text-muted-foreground">None recorded.</p>}
              </Card>
            ))}
          </div>
        </div>
        <LotActions lot={lot} trace={t} customers={customers ?? []} />
      </div>
    </div>
  );
}
