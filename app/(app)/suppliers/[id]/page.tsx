import { ArrowLeft, CheckCircle2, ClipboardCheck, PauseCircle, ShieldAlert, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CoaPanel } from "@/components/coa-panel";
import { SupplierEditor } from "@/components/supplier-manager";
import { SupplierTrend } from "@/components/supplier-trend";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { stageLabel, type Status } from "@/lib/ncr";
import { getTenant } from "@/lib/supabase/server";
import { certState, monthlyTrend, SUP_STATUS, supplierScore, type Coa, type Supplier, type SupInspection, type SupNcr } from "@/lib/supplier";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Supplier" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, companyId } = await getTenant();
  const since = new Date(Date.now() - 365 * 864e5).toISOString();
  const [{ data }, { data: lots }, { data: ins }, { data: ncrs }, { data: coas }] = await Promise.all([
    supabase.from("suppliers").select("id,name,code,email,category,status,cert_expiry").eq("id", id).maybeSingle(),
    supabase.from("lots").select("id,code,supplier_lot,qty,hold,produced_at").eq("supplier_id", id).order("produced_at", { ascending: false }).limit(100),
    supabase.from("inspections").select("id,created_at,passed,inspected_qty,defect_qty,lots!inner(supplier_id,code)").eq("lots.supplier_id", id).gte("created_at", since).order("created_at", { ascending: false }),
    supabase.from("ncrs").select("id,number,title,status,cost,supplier_id").eq("supplier_id", id).order("created_at", { ascending: false }),
    supabase.from("coas").select("id,supplier_id,lot_id,file_path,file_name,notes,values,status,reviewed_at,created_at,lots(code)").eq("supplier_id", id).order("created_at", { ascending: false }),
  ]);
  if (!data || !companyId) notFound();
  const s = data as Supplier;
  const inspections = (ins ?? []) as unknown as (SupInspection & { id: string })[];
  const k = supplierScore(inspections, (ncrs ?? []) as SupNcr[], (coas ?? []) as unknown as Coa[]);
  const cert = certState(s.cert_expiry);
  const kpis = [
    ["Score", `${k.score} · ${k.grade}`], ["Receipts inspected", k.receipts], ["Acceptance", `${k.acceptance.toFixed(1)}%`], ["PPM", k.ppm.toLocaleString()],
    ["NCRs", `${k.ncrs} (${k.openNcrs} open)`], ["COPQ", `$${k.cost.toLocaleString()}`],
  ];
  const lotList = lots ?? [];

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild><Link href="/suppliers"><ArrowLeft />All suppliers</Link></Button>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={cn("rounded-full px-2 py-0.5 font-medium", SUP_STATUS[s.status].tone)}>{SUP_STATUS[s.status].label}</span>
            {s.code && <span className="font-mono text-muted-foreground">{s.code}</span>}
            {cert && <span className={cn("font-medium", cert.tone)}>{cert.label}</span>}
          </div>
          <h1 className="text-4xl sm:text-5xl">{s.name}</h1>
          <p className="text-sm text-muted-foreground">{[s.category, s.email].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SupplierEditor companyId={companyId} supplier={s} trigger="edit" />
          <Button variant="outline" size="sm" asChild><Link href={`/ncr/new?supplier=${s.id}`}><ShieldAlert />Supplier NCR</Link></Button>
          <Button size="sm" asChild><Link href={`/inspections/new?type=incoming${lotList[0] ? `&lot=${encodeURIComponent(lotList[0].code)}` : ""}`}><ClipboardCheck />Incoming inspection</Link></Button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([l, v]) => <Card key={l}><CardTitle className="text-xs">{l}</CardTitle><p className="mt-1.5 text-xl font-semibold tabular-nums">{v}</p></Card>)}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="min-w-0 space-y-6">
          <Card><CardTitle>Incoming quality trend</CardTitle><div className="mt-4"><SupplierTrend data={monthlyTrend(inspections)} /></div></Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="space-y-2">
              <CardTitle>Incoming inspections</CardTitle>
              {inspections.length ? (
                <ul className="max-h-80 space-y-0.5 overflow-y-auto">
                  {inspections.map((i) => (
                    <li key={i.id}>
                      <Link href={`/inspections/${i.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition hover:bg-muted">
                        {i.passed ? <CheckCircle2 className="size-4 text-accent" /> : <XCircle className="size-4 text-destructive" />}
                        <span className="flex-1 truncate font-mono">{i.lots?.code}</span>
                        <span className="text-xs tabular-nums text-muted-foreground">{i.defect_qty}/{i.inspected_qty} · {new Date(i.created_at).toLocaleDateString()}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-xs text-muted-foreground">No incoming inspections in the last 12 months.</p>}
            </Card>
            <Card className="space-y-2">
              <CardTitle>Material lots</CardTitle>
              {lotList.length ? (
                <ul className="max-h-80 space-y-0.5 overflow-y-auto">
                  {lotList.map((l) => (
                    <li key={l.id}>
                      <Link href={`/traceability/${l.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition hover:bg-muted">
                        <span className="flex-1 truncate font-mono">{l.code}</span>
                        {l.hold && <PauseCircle className="size-4 text-amber-500" />}
                        <span className="text-xs text-muted-foreground">{l.supplier_lot ?? ""}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-xs text-muted-foreground">Register material lots from this supplier in Traceability.</p>}
            </Card>
          </div>
          <Card className="space-y-2">
            <CardTitle>Supplier NCRs</CardTitle>
            {ncrs?.length ? (
              <ul className="space-y-0.5">
                {ncrs.map((n) => (
                  <li key={n.id}>
                    <Link href={`/ncr/${n.id}`} className="flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition hover:bg-muted">
                      <span className="font-mono text-xs text-muted-foreground">{n.number}</span><span className="flex-1 truncate">{n.title}</span>
                      <span className="text-xs text-muted-foreground">{stageLabel(n.status as Status)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="text-xs text-muted-foreground">No NCRs raised against this supplier. Excellent.</p>}
          </Card>
        </div>
        <CoaPanel coas={(coas ?? []) as unknown as Coa[]} upload={{ companyId, supplierId: s.id, lots: lotList.map((l) => ({ id: l.id, code: l.code })) }} />
      </div>
    </div>
  );
}
