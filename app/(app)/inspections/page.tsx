import { CheckCircle2, ClipboardCheck, ListChecks, Plus, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SyncBar } from "@/components/sync-bar";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Inspections" };

type Row = {
  id: string; created_at: string; type: string; passed: boolean | null; inspected_qty: number; defect_qty: number; shift: string | null;
  checklist_templates: { name: string } | null; lots: { code: string } | null; plants: { name: string } | null;
};

export default async function Page({ searchParams }: { searchParams: Promise<{ queued?: string }> }) {
  const { queued } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("inspections")
    .select("id,created_at,type,passed,inspected_qty,defect_qty,shift,checklist_templates(name),lots(code),plants(name)")
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as Row[];
  const today = rows.filter((r) => r.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10));
  const judged = rows.filter((r) => r.passed != null);
  const stats = [
    ["Today", today.length.toString()],
    ["Pass rate", judged.length ? `${((judged.filter((r) => r.passed).length / judged.length) * 100).toFixed(1)}%` : "—"],
    ["Units inspected", rows.reduce((s, r) => s + r.inspected_qty, 0).toLocaleString()],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Inspections</h1>
          <p className="mt-1 text-sm text-muted-foreground">Guided, signed and traceable — every check, every lot.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link href="/inspections/templates"><ListChecks />Checklists</Link></Button>
          <Button asChild><Link href="/inspections/new"><Plus />New inspection</Link></Button>
        </div>
      </div>

      {queued && <p className="glass rounded-lg px-4 py-3 text-sm">Saved on this device. It will sync as soon as you&apos;re back online.</p>}
      <SyncBar />

      <div className="grid grid-cols-3 gap-4">
        {stats.map(([l, v]) => (
          <Card key={l}><CardTitle>{l}</CardTitle><p className="mt-2 text-2xl font-semibold tabular-nums sm:text-3xl">{v}</p></Card>
        ))}
      </div>

      {rows.length === 0 ? (
        <Card className="py-16 text-center">
          <ClipboardCheck className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">Your first inspection is one tap away</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Pick a checklist, scan a lot, capture evidence and sign. Results flow straight into your dashboard.</p>
          <Button className="mt-6" asChild><Link href="/inspections/new"><Plus />Start inspecting</Link></Button>
        </Card>
      ) : (
        <Card className="divide-y p-0">
          {rows.map((r) => (
            <Link key={r.id} href={`/inspections/${r.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-muted/50">
              {r.passed ? <CheckCircle2 className="size-5 shrink-0 text-accent" /> : <XCircle className="size-5 shrink-0 text-destructive" />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{r.checklist_templates?.name ?? "Inspection"}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[r.lots?.code, r.plants?.name, r.shift && `Shift ${r.shift}`, r.type.replace("_", "-")].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="hidden text-right text-xs tabular-nums text-muted-foreground sm:block">
                <p>{r.defect_qty}/{r.inspected_qty} defective</p>
                <p>{new Date(r.created_at).toLocaleString()}</p>
              </div>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
