import { ClipboardCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CoaPanel } from "@/components/coa-panel";
import { SupplierEditor, SupplierGrid } from "@/components/supplier-manager";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { getTenant } from "@/lib/supabase/server";
import { supplierScore, type Coa, type Supplier, type SupInspection, type SupNcr } from "@/lib/supplier";

export const metadata: Metadata = { title: "Supplier quality" };

export default async function Page() {
  const { supabase, companyId } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  const since = new Date(Date.now() - 365 * 864e5).toISOString();
  const [su, ins, nc, co] = await Promise.all([
    supabase.from("suppliers").select("id,name,code,email,category,status,cert_expiry").eq("company_id", companyId).order("name"),
    supabase.from("inspections").select("created_at,passed,inspected_qty,defect_qty,lots!inner(supplier_id)").eq("company_id", companyId).not("lots.supplier_id", "is", null).gte("created_at", since),
    supabase.from("ncrs").select("supplier_id,cost,status").eq("company_id", companyId).not("supplier_id", "is", null).gte("created_at", since),
    supabase.from("coas").select("id,supplier_id,lot_id,file_path,file_name,notes,values,status,reviewed_at,created_at,lots(code),suppliers(name)").eq("company_id", companyId).gte("created_at", since).order("created_at", { ascending: false }),
  ]);
  const inspections = (ins.data ?? []) as unknown as SupInspection[];
  const ncrs = (nc.data ?? []) as SupNcr[];
  const coas = (co.data ?? []) as unknown as Coa[];
  const suppliers = (su.data ?? []) as Supplier[];
  const rows = suppliers
    .map((supplier) => ({
      supplier,
      stats: supplierScore(inspections.filter((i) => i.lots?.supplier_id === supplier.id), ncrs.filter((n) => n.supplier_id === supplier.id), coas.filter((c) => c.supplier_id === supplier.id)),
    }))
    .sort((a, b) => a.stats.score - b.stats.score);
  const all = supplierScore(inspections, ncrs, coas);
  const stats = [
    ["Approved suppliers", `${suppliers.filter((s) => s.status === "approved").length} / ${suppliers.length}`],
    ["Incoming acceptance", inspections.length ? `${all.acceptance.toFixed(1)}%` : "—"],
    ["Supplier PPM", inspections.length ? all.ppm.toLocaleString() : "—"],
    ["Supplier-caused COPQ", `$${all.cost.toLocaleString()}`],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Supplier quality</h1>
          <p className="mt-1 text-sm text-muted-foreground">Incoming inspection, CoA control and live scorecards for every supplier.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link href="/inspections/new?type=incoming"><ClipboardCheck />Incoming inspection</Link></Button>
          <SupplierEditor companyId={companyId} trigger="add" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v]) => <Card key={l}><CardTitle>{l}</CardTitle><p className="mt-2 text-2xl font-semibold tabular-nums sm:text-3xl">{v}</p></Card>)}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <SupplierGrid rows={rows} />
        <CoaPanel coas={coas.filter((c) => c.status === "pending")} title="CoAs awaiting review" />
      </div>
    </div>
  );
}
