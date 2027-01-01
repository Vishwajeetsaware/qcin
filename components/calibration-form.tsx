"use client";
import { CheckCircle2, Loader2, Plus, Trash2, Upload, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { pointOk, type CalPoint, type CalRecord, type Gauge } from "@/lib/calibration";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const RESULTS: [CalRecord["result"], string, string][] = [
  ["pass", "Pass", "As found within tolerance"], ["adjusted", "Adjusted", "Out, adjusted back in"], ["fail", "Fail", "Cannot be brought into tolerance"],
];

export function CalibrationForm({ gauge }: { gauge: Gauge }) {
  const router = useRouter();
  const tol = gauge.tolerance != null ? String(gauge.tolerance) : "";
  const blank = (): CalPoint => ({ nominal: "", as_found: "", as_left: "", tolerance: tol });
  const [points, setPoints] = useState<CalPoint[]>([blank(), blank(), blank()]);
  const [form, setForm] = useState({ calibrated_at: new Date().toISOString().slice(0, 10), performed_by: "", notes: "" });
  const [result, setResult] = useState<CalRecord["result"] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const filled = points.filter((p) => p.nominal && p.as_found);
  const found = filled.map((p) => pointOk(p));
  const left = filled.filter((p) => p.as_left).map((p) => pointOk(p, "as_left"));
  const suggested: CalRecord["result"] | null = !filled.length ? null : found.every(Boolean) ? "pass" : left.length === filled.length && left.every(Boolean) ? "adjusted" : "fail";
  const final = result ?? suggested;

  const save = async () => {
    if (!final) return setError("Enter readings or choose a result.");
    setBusy(true);
    setError("");
    const supabase = createClient();
    let certificate_path: string | null = null;
    if (file) {
      certificate_path = `${gauge.company_id}/calibration/${gauge.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("documents").upload(certificate_path, file);
      if (error) return (setBusy(false), setError(error.message));
    }
    const { error } = await supabase.from("calibration_records").insert({
      company_id: gauge.company_id, gauge_id: gauge.id, result: final, points: filled, certificate_path,
      calibrated_at: form.calibrated_at, performed_by: form.performed_by || null, notes: form.notes || null,
    });
    setBusy(false);
    if (error) return setError(error.message);
    setPoints([blank(), blank(), blank()]);
    setResult(null);
    setFile(null);
    setForm({ ...form, performed_by: "", notes: "" });
    router.refresh();
  };

  return (
    <Card className="space-y-4">
      <CardTitle>Record calibration</CardTitle>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5"><Label htmlFor="cdate">Date</Label><Input id="cdate" type="date" className="h-10" value={form.calibrated_at} onChange={(e) => setForm({ ...form, calibrated_at: e.target.value })} /></div>
        <div className="space-y-1.5"><Label htmlFor="cby">{gauge.external ? "Laboratory" : "Performed by"}</Label><Input id="cby" className="h-10" value={form.performed_by} onChange={(e) => setForm({ ...form, performed_by: e.target.value })} /></div>
      </div>
      <div className="space-y-1.5">
        <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1.5rem_2rem] gap-1.5 text-[11px] text-muted-foreground"><span>Nominal</span><span>As found</span><span>As left</span><span>± Tol.</span></div>
        {points.map((p, i) => {
          const ok = pointOk(p);
          return (
            <div key={i} className="grid grid-cols-[1fr_1fr_1fr_1fr_1.5rem_2rem] items-center gap-1.5">
              {(["nominal", "as_found", "as_left", "tolerance"] as const).map((k) => (
                <Input key={k} type="number" step="any" className="h-9 px-2 text-xs tabular-nums" value={p[k]} onChange={(e) => setPoints(points.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />
              ))}
              {ok == null ? <span /> : ok ? <CheckCircle2 className="size-4 text-accent" /> : <XCircle className="size-4 text-destructive" />}
              <Button variant="ghost" size="icon" className="size-8" disabled={points.length === 1} onClick={() => setPoints(points.filter((_, j) => j !== i))} aria-label="Remove point"><Trash2 /></Button>
            </div>
          );
        })}
        <button onClick={() => setPoints([...points, blank()])} className="flex items-center gap-1 text-xs text-primary hover:underline"><Plus className="size-3" />Add check point</button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {RESULTS.map(([v, l, hint]) => (
          <button key={v} type="button" onClick={() => setResult(v)} title={hint}
            className={cn("rounded-md border px-2 py-2 text-sm font-medium transition", final === v ? (v === "fail" ? "border-destructive bg-destructive/15 text-destructive" : "border-accent bg-accent/15 text-accent") : "text-muted-foreground hover:bg-muted")}>
            {l}{suggested === v && !result && <span className="block text-[10px] font-normal opacity-70">suggested</span>}
          </button>
        ))}
      </div>
      {final === "fail" && <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">The gauge will be quarantined and inspections that used it since its last good calibration will be listed for review.</p>}
      <label className={cn("glass flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm transition hover:text-primary", file && "text-primary")}>
        <Upload className="size-4" /><span className="flex-1 truncate">{file?.name ?? "Attach calibration certificate"}</span>
        <input type="file" accept="application/pdf,image/*" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <Input className="h-10" placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      <Button className="w-full" disabled={busy || !final} onClick={save}>{busy ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}Save calibration</Button>
    </Card>
  );
}
