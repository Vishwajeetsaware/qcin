import { GitBranch, PauseCircle, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LotForm } from "@/components/lot-form";
import { Card, CardTitle } from "@/components/ui/card";
import { fieldsFor, getSettings } from "@/lib/settings";
import { getTenant } from "@/lib/supabase/server";
import { KIND, type Lot, type LotKind } from "@/lib/trace";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Traceability" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; kind?: string }> }) {
  const { q = "", kind = "all" } = await searchParams;
  const { supabase, companyId } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;

  let query = supabase.from("lots").select("id,code,kind,qty,supplier_lot,produced_at,hold,products(name),suppliers(name),plants(name)").order("produced_at", { ascending: false }).limit(200);
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`code.ilike.%${term}%,supplier_lot.ilike.%${term}%`);
  if (kind === "hold") query = query.eq("hold", true);
  else if (kind !== "all") query = query.eq("kind", kind);

  const [{ data }, counts, holds, pr, su, pl, li] = await Promise.all([
    query,
    supabase.from("lots").select("id", { count: "exact", head: true }),
    supabase.from("lots").select("id", { count: "exact", head: true }).eq("hold", true),
    supabase.from("products").select("id,name").order("name"),
    supabase.from("suppliers").select("id,name").order("name"),
    supabase.from("plants").select("id,name").order("name"),
    supabase.from("lines").select("id,name,plant_id").order("name"),
  ]);
  const lots = (data ?? []) as unknown as Lot[];
  const lotFields = fieldsFor(await getSettings(supabase, companyId), "lots");
  const tabs: [string, string][] = [["all", "All"], ...(Object.keys(KIND) as LotKind[]).map((k) => [k, KIND[k].label] as [string, string]), ["hold", "On hold"]];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Traceability</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every lot, batch and serial — traced forward to customers and back to supplier material in one click.</p>
        </div>
        <LotForm companyId={companyId} products={pr.data ?? []} suppliers={su.data ?? []} plants={pl.data ?? []} lines={li.data ?? []} customFields={lotFields} />
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto]">
        <form className="glass flex items-center gap-2 rounded-lg px-4">
          <Search className="size-4 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="Search lot, serial or supplier lot…" className="h-12 flex-1 bg-transparent text-sm outline-none" />
          {kind !== "all" && <input type="hidden" name="kind" value={kind} />}
        </form>
        <Card className="flex items-center gap-3 py-3"><CardTitle>Tracked</CardTitle><span className="text-xl font-semibold tabular-nums">{(counts.count ?? 0).toLocaleString()}</span></Card>
        <Card className="flex items-center gap-3 py-3"><CardTitle>On hold</CardTitle><span className={cn("text-xl font-semibold tabular-nums", holds.count && "text-amber-500")}>{(holds.count ?? 0).toLocaleString()}</span></Card>
      </div>

      <nav className="flex gap-1 overflow-x-auto" aria-label="Filter lots">
        {tabs.map(([k, l]) => (
          <Link key={k} href={`/traceability?kind=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={cn("whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition", kind === k ? "bg-primary/15 text-primary ring-1 ring-primary/30" : "text-muted-foreground hover:bg-muted")}>{l}</Link>
        ))}
      </nav>

      {lots.length === 0 ? (
        <Card className="py-16 text-center">
          <GitBranch className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">{q ? `Nothing matches “${q}”` : "Start your genealogy"}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Register supplier material and production lots, link them together, and trace any part in seconds. Lots scanned during inspections appear here automatically.</p>
        </Card>
      ) : (
        <Card className="divide-y p-0">
          {lots.map((l) => (
            <Link key={l.id} href={`/traceability/${l.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-muted/50">
              <span className={cn("w-16 shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-medium", KIND[l.kind].tone)}>{KIND[l.kind].label}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono font-medium">{l.code}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[l.products?.name, l.suppliers?.name, l.supplier_lot && `Supplier lot ${l.supplier_lot}`, l.plants?.name].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              {l.hold && <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-500"><PauseCircle className="size-3" />Hold</span>}
              <div className="hidden text-right text-xs text-muted-foreground sm:block">
                <p className="tabular-nums">{l.qty != null ? `${l.qty.toLocaleString()} pcs` : "—"}</p>
                <p>{l.produced_at ? new Date(l.produced_at).toLocaleDateString() : ""}</p>
              </div>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
