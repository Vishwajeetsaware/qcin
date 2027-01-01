import { Plus, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { isOverdue, SEVERITY, STAGES, stageLabel, type Ncr } from "@/lib/ncr";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "NCR & CAPA" };

type Row = Pick<Ncr, "id" | "number" | "title" | "severity" | "status" | "due_date" | "cost" | "created_at" | "lots" | "customers">;

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "active" } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("ncrs")
    .select("id,number,title,severity,status,due_date,cost,created_at,lots(code),customers(name)")
    .order("created_at", { ascending: false })
    .limit(300);
  const all = (data ?? []) as unknown as Row[];
  const active = all.filter((n) => !["closed", "cancelled"].includes(n.status));
  const rows = status === "all" ? all : status === "active" ? active : all.filter((n) => n.status === status);

  const stats = [
    ["Open NCRs", active.length.toLocaleString()],
    ["Overdue", active.filter((n) => isOverdue(n.due_date, n.status)).length.toLocaleString()],
    ["Critical open", active.filter((n) => n.severity === "critical").length.toLocaleString()],
    ["Cost of poor quality", `$${all.reduce((s, n) => s + (n.cost ?? 0), 0).toLocaleString()}`],
  ];
  const tabs: [string, string, number][] = [
    ["active", "Active", active.length],
    ...STAGES.map((s) => [s.status, s.label, all.filter((n) => n.status === s.status).length] as [string, string, number]),
    ["all", "All", all.length],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">NCR & CAPA</h1>
          <p className="mt-1 text-sm text-muted-foreground">From detection to verified fix — containment, root cause, 8D and effectiveness in one flow.</p>
        </div>
        <Button asChild><Link href="/ncr/new"><Plus />Raise NCR</Link></Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v]) => <Card key={l}><CardTitle>{l}</CardTitle><p className="mt-2 text-2xl font-semibold tabular-nums sm:text-3xl">{v}</p></Card>)}
      </div>

      <nav className="flex gap-1 overflow-x-auto" aria-label="Filter by stage">
        {tabs.map(([k, l, c]) => (
          <Link key={k} href={`/ncr?status=${k}`} className={cn("whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition", status === k ? "bg-primary/15 text-primary ring-1 ring-primary/30" : "text-muted-foreground hover:bg-muted")}>
            {l} <span className="ml-1 tabular-nums opacity-60">{c}</span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <Card className="py-16 text-center">
          <ShieldCheck className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">{all.length ? "Nothing in this stage" : "Zero non-conformances. Beautiful."}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">When something slips through, raise an NCR here — or straight from a failed inspection.</p>
        </Card>
      ) : (
        <Card className="divide-y p-0">
          {rows.map((n) => {
            const overdue = isOverdue(n.due_date, n.status);
            return (
              <Link key={n.id} href={`/ncr/${n.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-muted/50">
                <span className={cn("hidden w-20 shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-medium capitalize sm:block", SEVERITY[n.severity])}>{n.severity}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{n.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className="font-mono">{n.number}</span>{[n.lots?.code, n.customers?.name].filter(Boolean).map((x) => ` · ${x}`)}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-medium">{stageLabel(n.status)}</p>
                  <p className={cn("tabular-nums", overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
                    {n.due_date ? `${overdue ? "Overdue · " : "Due "}${new Date(n.due_date).toLocaleDateString()}` : new Date(n.created_at).toLocaleDateString()}
                  </p>
                </div>
              </Link>
            );
          })}
        </Card>
      )}
    </div>
  );
}
