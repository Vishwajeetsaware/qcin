import type { Metadata } from "next";
import Link from "next/link";
import { ReportView } from "@/components/report-view";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { buildReport, CATALOG, type ReportKey } from "@/lib/reports";
import { getMembers, getTenant } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };

export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const key = (sp.r && sp.r in CATALOG ? sp.r : "kpi") as ReportKey;
  const to = sp.to || new Date().toISOString().slice(0, 10);
  const from = sp.from || new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  const { supabase, companyId } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  const [members, { data: company }] = await Promise.all([getMembers(supabase, companyId), supabase.from("companies").select("name").eq("id", companyId).single()]);
  const report = await buildReport(key, { supabase, companyId, from, to, members });
  const qs = (r: string) => `/reports?r=${r}&from=${from}&to=${to}`;
  const presets: [string, number][] = [["30 days", 30], ["90 days", 90], ["12 months", 365]];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl sm:text-5xl">Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">Audit-ready reports across every module — export to Excel, PDF or CSV in one click.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        <nav className="space-y-1" aria-label="Report catalogue">
          {(Object.entries(CATALOG) as [ReportKey, (typeof CATALOG)[ReportKey]][]).map(([k, c]) => (
            <Link key={k} href={qs(k)} className={cn("block rounded-lg px-3 py-2.5 transition", key === k ? "glass ring-1 ring-primary/40" : "hover:bg-muted")}>
              <p className={cn("text-sm font-medium", key === k && "text-primary")}>{c.title}</p>
              <p className="text-xs text-muted-foreground">{c.hint}</p>
            </Link>
          ))}
        </nav>
        <div className="min-w-0 space-y-5">
          <Card className="flex flex-wrap items-end gap-3">
            <div className="mr-auto">
              <h2 className="text-3xl">{report.title}</h2>
              <p className="text-xs text-muted-foreground">{company?.name} · {from} → {to}</p>
            </div>
            <form className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="r" value={key} />
              <label className="space-y-1 text-xs text-muted-foreground">From<Input type="date" name="from" defaultValue={from} className="h-9" /></label>
              <label className="space-y-1 text-xs text-muted-foreground">To<Input type="date" name="to" defaultValue={to} className="h-9" /></label>
              <Button size="sm" className="h-9">Apply</Button>
            </form>
            <div className="flex gap-1">
              {presets.map(([l, days]) => (
                <Link key={l} href={`/reports?r=${key}&from=${new Date(Date.now() - days * 864e5).toISOString().slice(0, 10)}&to=${new Date().toISOString().slice(0, 10)}`}
                  className="rounded-full px-2.5 py-1 text-xs text-muted-foreground transition hover:bg-muted">{l}</Link>
              ))}
            </div>
          </Card>
          <ReportView report={report} company={company?.name ?? "QCIN"} period={`${from} → ${to}`} />
        </div>
      </div>
    </div>
  );
}
