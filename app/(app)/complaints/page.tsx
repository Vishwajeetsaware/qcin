import { Headset } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CsNav } from "@/components/cs-nav";
import { Card, CardTitle } from "@/components/ui/card";
import { C_STATUS, CHANNELS, fmtDur, sla, TONE, type Complaint } from "@/lib/customer";
import { SEVERITY } from "@/lib/ncr";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Customer complaints" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "active" } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("complaints")
    .select("id,number,channel,subject,severity,status,serial,created_at,first_response_at,sla_due_at,customers(name),lots(code)")
    .order("created_at", { ascending: false })
    .limit(300);
  const all = (data ?? []) as unknown as Complaint[];
  const active = all.filter((c) => c.status !== "closed" && c.status !== "cancelled");
  const rows = status === "all" ? all : status === "active" ? active : status === "breached" ? all.filter((c) => sla(c).met === false && c.status !== "closed") : all.filter((c) => c.status === status);
  const judged = all.map((c) => sla(c).met).filter((m) => m !== null);
  const responded = all.filter((c) => c.first_response_at);
  const avg = responded.length ? responded.reduce((s, c) => s + (+new Date(c.first_response_at!) - +new Date(c.created_at)), 0) / responded.length : 0;

  const stats = [
    ["Open complaints", active.length.toLocaleString()],
    ["SLA breached", active.filter((c) => sla(c).met === false).length.toLocaleString()],
    ["SLA compliance", judged.length ? `${((judged.filter(Boolean).length / judged.length) * 100).toFixed(0)}%` : "—"],
    ["Avg first response", avg ? fmtDur(avg) : "—"],
  ];
  const tabs: [string, string][] = [["active", "Active"], ["breached", "SLA breached"], ...(Object.entries(C_STATUS) as [string, string][]), ["all", "All"]];

  return (
    <div className="space-y-6">
      <CsNav active="/complaints" title="Customer quality" subtitle="Every complaint answered on time, traced to the lot and closed with evidence." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v]) => <Card key={l}><CardTitle>{l}</CardTitle><p className="mt-2 text-2xl font-semibold tabular-nums sm:text-3xl">{v}</p></Card>)}
      </div>
      <nav className="flex gap-1 overflow-x-auto" aria-label="Filter complaints">
        {tabs.map(([k, l]) => (
          <Link key={k} href={`/complaints?status=${k}`} className={cn("whitespace-nowrap rounded-full px-3 py-1 text-xs transition", status === k ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}>{l}</Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Card className="py-16 text-center">
          <Headset className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">{all.length ? "All clear here" : "No complaints. Long may it last."}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Log complaints from any channel — or let customers submit them through their secure portal.</p>
        </Card>
      ) : (
        <Card className="divide-y p-0">
          {rows.map((c) => {
            const s = sla(c);
            return (
              <Link key={c.id} href={`/complaints/${c.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-muted/50">
                <span className={cn("hidden w-20 shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-medium capitalize sm:block", SEVERITY[c.severity])}>{c.severity}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.subject}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className="font-mono">{c.number}</span> · {c.customers?.name} · {CHANNELS[c.channel as keyof typeof CHANNELS]}{c.lots && ` · lot ${c.lots.code}`}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-medium">{C_STATUS[c.status]}</p>
                  {c.status !== "closed" && <p className={cn("mt-0.5 rounded-full px-2 py-0.5", TONE[s.tone])}>{s.label}</p>}
                </div>
              </Link>
            );
          })}
        </Card>
      )}
    </div>
  );
}
