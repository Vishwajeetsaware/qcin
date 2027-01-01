"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { inr } from "@/lib/pricing";

const FIELDS = [
  ["income", "Target monthly take-home (₹)", 80000],
  ["overhead", "Monthly business costs — travel, software, phone (₹)", 15000],
  ["days", "Billable days per month (realistic: 12–15)", 14],
  ["margin", "Buffer for taxes & idle time (%)", 30],
] as const;
type K = (typeof FIELDS)[number][0];

/** Day-rate worksheet: (take-home + costs) ÷ billable days, plus a buffer. Formula shown to the user. */
export function PricingWorksheet() {
  const [v, setV] = useState<Record<K, number>>(Object.fromEntries(FIELDS.map(([k, , d]) => [k, d])) as Record<K, number>);
  const base = v.days > 0 ? (v.income + v.overhead) / v.days : 0;
  const day = Math.ceil((base * (1 + v.margin / 100)) / 500) * 500; // round up to ₹500
  return (
    <Card className="grid gap-6 p-6 md:grid-cols-[1fr_18rem]">
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map(([k, l]) => (
          <div key={k} className="space-y-1.5"><Label htmlFor={k}>{l}</Label>
            <Input id={k} type="number" min={0} value={v[k]} onChange={(e) => setV({ ...v, [k]: Math.max(0, Number(e.target.value) || 0) })} /></div>
        ))}
      </div>
      <div className="space-y-2 rounded-xl bg-muted/50 p-4 text-sm" aria-live="polite">
        <p className="text-muted-foreground">Suggested day rate</p>
        <p className="text-3xl font-semibold text-primary">{inr(day)}</p>
        <p className="font-mono text-xs text-muted-foreground">({inr(v.income)} + {inr(v.overhead)}) ÷ {v.days} days × (1 + {v.margin}%) → rounded up to ₹500</p>
        <p className="pt-2 text-muted-foreground">Package examples at this rate:</p>
        <ul className="space-y-1">
          <li>Gap assessment (2 days): <strong>{inr(day * 2)}</strong></li>
          <li>8D / CAPA coaching (3 days): <strong>{inr(day * 3)}</strong></li>
          <li>ISO 9001 readiness (12 days): <strong>{inr(day * 12)}</strong></li>
        </ul>
      </div>
    </Card>
  );
}

/** Downloads a plain-text template the user can open in Word / Google Docs */
export function TemplateDownload({ name, body }: { name: string; body: string }) {
  const save = () => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" })), download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return <Button size="sm" variant="outline" onClick={save}><Download />Download</Button>;
}
