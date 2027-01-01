"use client";

import { CheckCircle2, CircleAlert, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Interactive walkthrough with FICTIONAL data held only in React state — never written to any database.
const LOT = { company: "Demo Precision Parts (fictional)", part: "Shaft SH-101", lot: "DEMO-LOT-042", spec: { lsl: 24.97, usl: 25.03 } };
const BASE = { inspected: 480, defective: 6 }; // earlier inspections this week (fictional)
const ACTIONS = [
  { k: "containment", t: "Containment: quarantine lot DEMO-LOT-042 and 100% sort the bore diameter" },
  { k: "root", t: "Root cause (5 Whys): worn boring insert — tool-life counter was not reset after a changeover" },
  { k: "corrective", t: "Corrective: add insert change to the changeover checklist and set a tool-life alarm" },
  { k: "verify", t: "Effectiveness: next 3 lots measured — Cpk improved from 0.9 to 1.5" },
];

export function DemoFlow() {
  const [step, setStep] = useState(0);
  const [bore, setBore] = useState("25.06");
  const [visual, setVisual] = useState<"pass" | "fail">("pass");
  const [done, setDone] = useState<string[]>([]);
  const v = parseFloat(bore);
  const outOfSpec = isNaN(v) || v < LOT.spec.lsl || v > LOT.spec.usl;
  const failed = outOfSpec || visual === "fail";
  // KPI math shown openly: this inspection = 20 parts sampled, defects found if failed
  const sample = 20, found = failed ? 3 : 0, closed = done.length === ACTIONS.length;
  const inspected = BASE.inspected + sample, defective = BASE.defective + found;
  const fpy = ((inspected - defective) / inspected) * 100, ppm = Math.round((defective / inspected) * 1_000_000);
  const reset = () => { setStep(0); setBore("25.06"); setVisual("pass"); setDone([]); };
  const STEPS = ["Inspection", "Defect → NCR", "Corrective action", "KPI result"];

  return (
    <div className="space-y-6">
      <p className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Demo company: <strong>{LOT.company}</strong>. All data is fictional and stays in your browser.</p>
      <ol className="grid grid-cols-4 gap-2 text-center text-xs" aria-label="Demo steps">
        {STEPS.map((s, i) => (
          <li key={s}><button type="button" onClick={() => i <= step && setStep(i)} disabled={i > step} aria-current={i === step ? "step" : undefined}
            className={cn("w-full rounded-lg border px-2 py-2 transition", i === step ? "border-primary bg-primary/10 font-semibold text-primary" : i < step ? "text-foreground" : "text-muted-foreground")}>{i + 1}. {s}</button></li>
        ))}
      </ol>

      {step === 0 && (
        <Card className="space-y-4 p-6">
          <h2 className="font-sans text-xl font-semibold">Final inspection — {LOT.part}, lot {LOT.lot}</h2>
          <div className="max-w-xs space-y-1.5">
            <Label htmlFor="bore">Bore diameter (mm) · spec {LOT.spec.lsl} – {LOT.spec.usl}</Label>
            <Input id="bore" inputMode="decimal" value={bore} onChange={(e) => setBore(e.target.value)} className={cn(outOfSpec && "border-destructive")} />
            <p className={cn("flex items-center gap-1 text-xs", outOfSpec ? "text-destructive" : "text-primary")}>
              {outOfSpec ? <><CircleAlert className="size-3.5" />Out of specification</> : <><CheckCircle2 className="size-3.5" />Within specification</>}
            </p>
          </div>
          <fieldset className="space-y-1.5"><legend className="text-xs font-medium text-muted-foreground">Visual: no burrs or scratches</legend>
            <div className="flex gap-2">{(["pass", "fail"] as const).map((x) => <Button key={x} type="button" size="sm" variant={visual === x ? "default" : "outline"} onClick={() => setVisual(x)}>{x === "pass" ? "Pass" : "Fail"}</Button>)}</div>
          </fieldset>
          <p className="text-sm">Result: <strong className={failed ? "text-destructive" : "text-primary"}>{failed ? "FAILED" : "PASSED"}</strong> · sample of {sample} parts{failed && `, ${found} defective`}</p>
          <Button onClick={() => setStep(failed ? 1 : 3)}>{failed ? "Raise NCR from this failure" : "See the KPI result"}</Button>
          {!failed && <p className="text-xs text-muted-foreground">Tip: enter 25.06 to see what happens when a part is out of spec.</p>}
        </Card>
      )}

      {step === 1 && (
        <Card className="space-y-3 p-6">
          <p className="font-mono text-xs text-muted-foreground">NCR-DEMO-0007 · auto-created from the failed inspection</p>
          <h2 className="font-sans text-xl font-semibold">{outOfSpec ? `Bore diameter ${bore} mm outside ${LOT.spec.lsl}–${LOT.spec.usl}` : "Visual defect: burrs on shaft"}</h2>
          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {[["Part", LOT.part], ["Lot", LOT.lot], ["Qty affected", `${found} of ${sample} sampled`], ["Severity", "Major"]].map(([k, x]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd>{x}</dd></div>)}
          </dl>
          <p className="text-sm text-muted-foreground">In QCIN the lot is placed on hold, the owner is notified and the NCR follows Containment → Root cause → CAPA → Effectiveness → Closed.</p>
          <Button onClick={() => setStep(2)}>Work the corrective action</Button>
        </Card>
      )}

      {step === 2 && (
        <Card className="space-y-3 p-6">
          <h2 className="font-sans text-xl font-semibold">CAPA / 8D actions</h2>
          <p className="text-sm text-muted-foreground">Tick each action as the team completes it.</p>
          <ul className="space-y-2">
            {ACTIONS.map((a) => (
              <li key={a.k}><label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/50">
                <input type="checkbox" className="mt-1" checked={done.includes(a.k)} onChange={(e) => setDone(e.target.checked ? [...done, a.k] : done.filter((x) => x !== a.k))} />
                <span className="text-sm">{a.t}</span>
              </label></li>
            ))}
          </ul>
          <Button disabled={!closed} onClick={() => setStep(3)}>{closed ? "Close NCR and see the KPI" : `${done.length}/${ACTIONS.length} actions done`}</Button>
        </Card>
      )}

      {step === 3 && (
        <Card className="space-y-4 p-6">
          <h2 className="font-sans text-xl font-semibold">Resulting KPIs (this week, fictional)</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">First Pass Yield</p><p className="text-3xl font-semibold">{fpy.toFixed(1)}%</p></div>
            <div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">Defect rate</p><p className="text-3xl font-semibold">{ppm.toLocaleString("en-IN")} PPM</p></div>
            <div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">NCR status</p><p className="text-3xl font-semibold">{failed ? (closed ? "Closed" : "Open") : "None"}</p></div>
          </div>
          <details className="text-sm text-muted-foreground"><summary className="cursor-pointer text-primary">How these numbers are calculated</summary>
            <p className="mt-2 font-mono text-xs">Inspected = {BASE.inspected} earlier + {sample} now = {inspected}<br />Defective = {BASE.defective} earlier + {found} now = {defective}<br />FPY = ({inspected} − {defective}) ÷ {inspected} × 100 = {fpy.toFixed(1)}%<br />PPM = {defective} ÷ {inspected} × 1,000,000 = {ppm.toLocaleString("en-IN")}</p>
          </details>
          <div className="flex flex-wrap gap-2">
            <Button asChild><Link href="/signup">Do this with your own parts — start free</Link></Button>
            <Button variant="outline" onClick={reset}><RotateCcw />Restart demo</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
