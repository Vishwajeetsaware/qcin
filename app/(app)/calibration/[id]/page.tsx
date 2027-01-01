import { AlertTriangle, ArrowLeft, CheckCircle2, ShieldAlert, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalibrationForm } from "@/components/calibration-form";
import { CertLink, GaugeLabel } from "@/components/gauge-extras";
import { GaugeForm } from "@/components/gauge-form";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { dueState, pointOk, RESULT_TONE, type CalRecord, type Gauge } from "@/lib/calibration";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Gauge" };

type Impacted = { id: string; created_at: string; passed: boolean | null; checklist_templates: { name: string } | null; lots: { code: string } | null };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, { data: recs }, { data: plants }] = await Promise.all([
    supabase.from("gauges").select("*").eq("id", id).maybeSingle(),
    supabase.from("calibration_records").select("*").eq("gauge_id", id).order("calibrated_at", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("plants").select("id,name").order("name"),
  ]);
  if (!data) notFound();
  const g = data as Gauge;
  const records = (recs ?? []) as CalRecord[];
  const s = dueState(g);

  // Out-of-tolerance impact: inspections using this gauge since its last good calibration
  const latest = records[0];
  let impacted: Impacted[] = [];
  if (latest?.result === "fail") {
    const lastGood = records.find((r) => r.result !== "fail");
    let q = supabase.from("inspections").select("id,created_at,passed,checklist_templates(name),lots(code)").contains("gauge_ids", [id]).order("created_at", { ascending: false });
    if (lastGood) q = q.gte("created_at", lastGood.calibrated_at);
    impacted = ((await q).data ?? []) as unknown as Impacted[];
  }
  const meta = [
    ["Type", g.type], ["Manufacturer", g.manufacturer], ["Serial", g.serial], ["Range", g.range], ["Resolution", g.resolution],
    ["Accuracy", g.tolerance != null && `± ${g.tolerance}`], ["Location", g.location], ["Interval", `${g.interval_days} days`],
    ["Last calibrated", g.last_calibrated && new Date(g.last_calibrated).toLocaleDateString()], ["Calibrated by", g.external ? "External lab" : "In-house"],
  ];

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild><Link href="/calibration"><ArrowLeft />All gauges</Link></Button>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", s.tone)}>{s.label}</span>
          <h1 className="text-4xl sm:text-5xl"><span className="font-mono">{g.code}</span> <span className="text-muted-foreground">·</span> {g.name}</h1>
        </div>
        <GaugeForm companyId={g.company_id} plants={plants ?? []} gauge={g} />
      </header>

      {latest?.result === "fail" && (
        <Card className="space-y-3 ring-1 ring-destructive/40">
          <CardTitle className="flex items-center gap-2 text-destructive"><AlertTriangle className="size-4" />Out of tolerance — impact review</CardTitle>
          <p className="text-sm">{impacted.length
            ? `${impacted.length} inspection(s) used this gauge since its last good calibration. Review results and raise NCRs where product may be affected.`
            : "No recorded inspections used this gauge since its last good calibration."}</p>
          {impacted.length > 0 && (
            <ul className="divide-y rounded-md border">
              {impacted.map((i) => (
                <li key={i.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                  {i.passed ? <CheckCircle2 className="size-4 text-accent" /> : <XCircle className="size-4 text-destructive" />}
                  <Link href={`/inspections/${i.id}`} className="flex-1 truncate hover:text-primary">{i.checklist_templates?.name ?? "Inspection"}{i.lots && <span className="font-mono text-muted-foreground"> · {i.lots.code}</span>}</Link>
                  <span className="text-xs text-muted-foreground">{new Date(i.created_at).toLocaleDateString()}</span>
                  <Button variant="ghost" size="sm" asChild><Link href={`/ncr/new?inspection=${i.id}`}><ShieldAlert />NCR</Link></Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              {meta.map(([l, v]) => <div key={l as string}><dt className="text-xs text-muted-foreground">{l}</dt><dd className="mt-0.5 truncate text-sm font-medium">{v || "—"}</dd></div>)}
            </dl>
          </Card>
          <Card className="space-y-4">
            <CardTitle>Calibration history</CardTitle>
            {records.length === 0 ? <p className="text-sm text-muted-foreground">No calibrations recorded yet.</p> : (
              <ol className="relative space-y-5 border-l pl-6">
                {records.map((r) => (
                  <li key={r.id} className="relative">
                    <span className={cn("absolute -left-[31px] top-1 size-3 rounded-full ring-4 ring-background", r.result === "fail" ? "bg-destructive" : "bg-accent")} />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{new Date(r.calibrated_at).toLocaleDateString()}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium capitalize", RESULT_TONE[r.result])}>{r.result}</span>
                      {r.performed_by && <span className="text-xs text-muted-foreground">by {r.performed_by}</span>}
                      {r.certificate_path && <CertLink path={r.certificate_path} />}
                    </div>
                    {r.points.length > 0 && (
                      <table className="mt-2 w-full max-w-lg text-xs tabular-nums">
                        <thead className="text-muted-foreground"><tr><th className="text-left font-normal">Nominal</th><th className="text-left font-normal">As found</th><th className="text-left font-normal">As left</th><th className="text-left font-normal">± Tol.</th></tr></thead>
                        <tbody>
                          {r.points.map((p, i) => (
                            <tr key={i}>
                              <td>{p.nominal}</td>
                              <td className={cn(pointOk(p) === false && "font-semibold text-destructive")}>{p.as_found}</td>
                              <td>{p.as_left || "—"}</td><td>{p.tolerance}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    {r.notes && <p className="mt-1 text-xs text-muted-foreground">{r.notes}</p>}
                    {r.next_due && <p className="mt-1 text-xs text-muted-foreground">Next due {new Date(r.next_due).toLocaleDateString()}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
        <div className="space-y-4">
          <GaugeLabel code={g.code} name={g.name} due={g.next_due} />
          {!["retired", "lost"].includes(g.status) && <CalibrationForm gauge={g} />}
        </div>
      </div>
    </div>
  );
}
