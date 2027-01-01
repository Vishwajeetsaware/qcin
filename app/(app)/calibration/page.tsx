import { Gauge as GaugeIcon, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { GaugeForm } from "@/components/gauge-form";
import { Card, CardTitle } from "@/components/ui/card";
import { dueState, type Gauge } from "@/lib/calibration";
import { getTenant } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Calibration" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const { q = "", f = "all" } = await searchParams;
  const { supabase, companyId } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  const [{ data }, { data: plants }] = await Promise.all([
    supabase.from("gauges").select("*").eq("company_id", companyId).order("next_due", { ascending: true, nullsFirst: true }),
    supabase.from("plants").select("id,name").order("name"),
  ]);
  const gauges = (data ?? []) as Gauge[];
  const withState = gauges.map((g) => ({ g, s: dueState(g) }));
  const count = (k: string) => withState.filter((x) => x.s.key === k).length;
  const term = q.trim().toLowerCase();
  const rows = withState
    .filter(({ g }) => !term || `${g.code} ${g.name} ${g.serial ?? ""} ${g.location ?? ""}`.toLowerCase().includes(term))
    .filter(({ g, s }) => f === "all" || (f === "quarantine" ? g.status === "quarantine" : f === "soon" ? s.key === "soon" : f === "overdue" ? ["overdue", "unknown"].includes(s.key) : s.key === "inactive" && g.status !== "quarantine"));

  const stats: [string, number, string?][] = [
    ["In service", gauges.filter((g) => g.status === "in_service").length],
    ["Overdue", count("overdue") + count("unknown"), "text-destructive"],
    ["Due in 30 days", count("soon"), "text-amber-500"],
    ["Quarantined", gauges.filter((g) => g.status === "quarantine").length, "text-destructive"],
  ];
  const tabs: [string, string][] = [["all", "All"], ["overdue", "Overdue"], ["soon", "Due soon"], ["quarantine", "Quarantined"], ["inactive", "Out of service"]];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Calibration</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every gauge calibrated on time — and blocked from inspections the moment it isn&apos;t.</p>
        </div>
        <GaugeForm companyId={companyId} plants={plants ?? []} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v, tone]) => <Card key={l}><CardTitle>{l}</CardTitle><p className={cn("mt-2 text-2xl font-semibold tabular-nums sm:text-3xl", v > 0 && tone)}>{v}</p></Card>)}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <form className="glass flex min-w-64 flex-1 items-center gap-2 rounded-lg px-4">
          <Search className="size-4 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="Search ID, description, serial, location…" className="h-11 flex-1 bg-transparent text-sm outline-none" />
          <input type="hidden" name="f" value={f} />
        </form>
        <nav className="flex gap-1 overflow-x-auto" aria-label="Filter gauges">
          {tabs.map(([k, l]) => (
            <Link key={k} href={`/calibration?f=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={cn("whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition", f === k ? "bg-primary/15 text-primary ring-1 ring-primary/30" : "text-muted-foreground hover:bg-muted")}>{l}</Link>
          ))}
        </nav>
      </div>
      {rows.length === 0 ? (
        <Card className="py-16 text-center">
          <GaugeIcon className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">{gauges.length ? "Nothing here — nicely done" : "Register your first gauge"}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Calipers, micrometers, CMMs, torque wrenches — track intervals, certificates and out-of-tolerance impact.</p>
        </Card>
      ) : (
        <Card className="divide-y p-0">
          {rows.map(({ g, s }) => (
            <Link key={g.id} href={`/calibration/${g.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-muted/50">
              <span className="w-24 shrink-0 font-mono text-sm font-semibold">{g.code}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{g.name}</p>
                <p className="truncate text-xs text-muted-foreground">{[g.type, g.serial && `S/N ${g.serial}`, g.location, g.external && "External lab"].filter(Boolean).join(" · ") || "—"}</p>
              </div>
              <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", s.tone)}>{s.label}</span>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
