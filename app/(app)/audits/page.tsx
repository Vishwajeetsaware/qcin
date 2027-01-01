import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuditForm } from "@/components/audit-form";
import { Card, CardTitle } from "@/components/ui/card";
import { A_TYPE, aStage, type Audit } from "@/lib/audit";
import { getMembers, getTenant } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Audits" };

const TONE: Record<string, string> = { open: "bg-sky-500/80", in_progress: "bg-amber-500/80", pending_review: "bg-violet-500/80", closed: "bg-accent/80", cancelled: "bg-muted-foreground/40" };

export default async function Page({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const year = Number((await searchParams).year) || new Date().getFullYear();
  const { supabase, companyId } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  const [{ data }, { data: findings }, members, { data: plants }, { data: suppliers }] = await Promise.all([
    supabase.from("audits").select("id,number,title,type,status,scheduled_at,auditor_id,area,suppliers(name),plants(name)").eq("company_id", companyId)
      .gte("scheduled_at", `${year}-01-01`).lte("scheduled_at", `${year}-12-31`).order("scheduled_at"),
    supabase.from("audit_findings").select("kind,status").eq("company_id", companyId).eq("status", "open"),
    getMembers(supabase, companyId),
    supabase.from("plants").select("id,name").order("name"),
    supabase.from("suppliers").select("id,name").order("name"),
  ]);
  const audits = (data ?? []) as unknown as Audit[];
  const today = new Date().toISOString().slice(0, 10);
  const overdue = audits.filter((a) => a.status === "open" && a.scheduled_at! < today);
  const open = findings ?? [];
  const stats: [string, string | number, string?][] = [
    ["Planned this year", audits.length],
    ["Completed", `${audits.filter((a) => a.status === "closed").length} / ${audits.length}`],
    ["Overdue to start", overdue.length, overdue.length ? "text-destructive" : undefined],
    ["Open findings", `${open.length}${open.some((f) => f.kind === "major") ? ` · ${open.filter((f) => f.kind === "major").length} major` : ""}`, open.some((f) => f.kind === "major") ? "text-destructive" : undefined],
  ];
  const months = Array.from({ length: 12 }, (_, m) => ({ m, label: new Date(year, m, 1).toLocaleString(undefined, { month: "short" }), items: audits.filter((a) => new Date(a.scheduled_at!).getMonth() === m) }));
  const name = (id: string | null) => members.find((x) => x.id === id)?.name ?? "—";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Audit programme</h1>
          <p className="mt-1 text-sm text-muted-foreground">Plan, conduct and close internal, process, supplier and certification audits — ISO 9001 clause 9.2 covered.</p>
        </div>
        <AuditForm companyId={companyId} members={members} plants={plants ?? []} suppliers={suppliers ?? []} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v, tone]) => <Card key={l}><CardTitle>{l}</CardTitle><p className={cn("mt-2 text-2xl font-semibold tabular-nums sm:text-3xl", tone)}>{v}</p></Card>)}
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <CardTitle>{year} schedule</CardTitle>
          <div className="flex gap-1 text-sm">
            <Link href={`/audits?year=${year - 1}`} className="rounded-md px-2 py-1 text-muted-foreground hover:bg-muted">← {year - 1}</Link>
            <Link href={`/audits?year=${year + 1}`} className="rounded-md px-2 py-1 text-muted-foreground hover:bg-muted">{year + 1} →</Link>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 xl:grid-cols-12">
          {months.map(({ m, label, items }) => (
            <div key={m} className={cn("min-h-28 rounded-lg border bg-background/40 p-2", year === new Date().getFullYear() && m === new Date().getMonth() && "ring-1 ring-primary/50")}>
              <p className="text-xs font-medium text-muted-foreground">{label}</p>
              <div className="mt-1.5 space-y-1">
                {items.map((a) => (
                  <Link key={a.id} href={`/audits/${a.id}`} title={a.title} className="flex items-center gap-1.5 rounded px-1 py-0.5 text-[11px] transition hover:bg-muted">
                    <span className={cn("size-1.5 shrink-0 rounded-full", TONE[a.status])} /><span className="truncate">{a.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          {Object.entries(TONE).slice(0, 4).map(([s, c]) => <span key={s} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", c)} />{aStage(s as Audit["status"])}</span>)}
        </div>
      </Card>

      {audits.length === 0 ? (
        <Card className="py-16 text-center">
          <BookOpen className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">Plan your {year} audit programme</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Schedule audits with ready-made ISO 9001, layered process and supplier checklists.</p>
        </Card>
      ) : (
        <Card className="divide-y p-0">
          {audits.map((a) => (
            <Link key={a.id} href={`/audits/${a.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-muted/50">
              <span className="w-24 shrink-0 text-sm tabular-nums text-muted-foreground">{new Date(a.scheduled_at!).toLocaleDateString()}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{a.title}</p>
                <p className="truncate text-xs text-muted-foreground"><span className="font-mono">{a.number}</span> · {A_TYPE[a.type]}{(a.suppliers?.name ?? a.area) && ` · ${a.suppliers?.name ?? a.area}`} · {name(a.auditor_id)}</p>
              </div>
              {overdue.includes(a) && <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs text-destructive">Overdue</span>}
              <span className="flex items-center gap-1.5 text-xs"><span className={cn("size-2 rounded-full", TONE[a.status])} />{aStage(a.status)}</span>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
