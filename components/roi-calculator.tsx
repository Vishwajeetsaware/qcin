"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { inr, priceFor } from "@/lib/pricing";

// Conservative improvement assumptions shown openly to the user (editable)
const FIELDS = [
  ["scrapUnits", "Scrapped units per month", 600],
  ["scrapCost", "Cost per scrapped unit — material + processing (₹)", 150],
  ["reworkUnits", "Reworked units per month", 400],
  ["reworkCost", "Cost per rework — labour + machine time (₹)", 60],
  ["returns", "Customer returns / complaints per month", 6],
  ["costPerReturn", "Cost per return — freight, sorting, penalties (₹)", 15000],
  ["paperHours", "Hours per week on paper checklists & reports", 20],
  ["hourly", "Loaded cost per staff hour (₹)", 350],
  ["defectCut", "Expected defect reduction with QCIN (%)", 20],
  ["paperCut", "Expected paperwork time saved (%)", 50],
] as const;
type Key = (typeof FIELDS)[number][0];

export function RoiCalculator() {
  const [v, setV] = useState<Record<Key, number>>(Object.fromEntries(FIELDS.map(([k, , d]) => [k, d])) as Record<Key, number>);
  const scrap = v.scrapUnits * v.scrapCost, rework = v.reworkUnits * v.reworkCost;
  const internal = scrap + rework;
  const external = v.returns * v.costPerReturn;
  const appraisal = v.paperHours * 4.33 * v.hourly;
  const copq = internal + external + appraisal;
  const savings = (internal + external) * (v.defectCut / 100) + appraisal * (v.paperCut / 100);
  const cost = priceFor("starter", "monthly");
  const roi = savings / cost;
  const payback = savings > 0 ? Math.ceil((cost / savings) * 30) : null;
  const rows = [["Scrap", scrap], ["Rework", rework], ["External failure (returns / complaints)", external], ["Appraisal (manual inspection paperwork)", appraisal]] as const;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <Card className="grid gap-4 p-6 sm:grid-cols-2">
        {FIELDS.map(([k, l]) => (
          <div key={k} className="space-y-1.5">
            <Label htmlFor={k}>{l}</Label>
            <Input id={k} type="number" min={0} step="any" value={v[k]} onChange={(e) => setV({ ...v, [k]: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
        ))}
      </Card>
      <Card className="space-y-4 p-6" aria-live="polite">
        <div><p className="text-sm text-muted-foreground">Your cost of poor quality (COPQ)</p><p className="text-3xl font-semibold">{inr(Math.round(copq))}<span className="text-sm font-normal text-muted-foreground"> / month</span></p></div>
        <ul className="space-y-1 text-sm">{rows.map(([l, x]) => <li key={l} className="flex justify-between gap-2"><span className="text-muted-foreground">{l}</span><span>{inr(Math.round(x))}</span></li>)}</ul>
        <div className="border-t pt-4"><p className="text-sm text-muted-foreground">Estimated potential savings</p><p className="text-3xl font-semibold text-primary">{inr(Math.round(savings))}<span className="text-sm font-normal text-muted-foreground"> / month</span></p></div>
        <p className="text-sm">≈ <strong>{roi.toFixed(1)}×</strong> return on the Starter plan ({inr(cost)}/month){payback && <> · pays back in about <strong>{payback} day{payback > 1 ? "s" : ""}</strong></>}.</p>
        <Button asChild className="w-full"><Link href="/signup?plan=starter">Start free trial</Link></Button>
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer text-primary">Show the calculation</summary>
          <p className="mt-2 space-y-1 font-mono leading-relaxed">
            Scrap = {v.scrapUnits} × ₹{v.scrapCost} = {inr(Math.round(scrap))}<br />
            Rework = {v.reworkUnits} × ₹{v.reworkCost} = {inr(Math.round(rework))}<br />
            Returns = {v.returns} × ₹{v.costPerReturn} = {inr(Math.round(external))}<br />
            Paperwork = {v.paperHours} h/week × 4.33 × ₹{v.hourly} = {inr(Math.round(appraisal))}<br />
            COPQ = sum of the above = {inr(Math.round(copq))}<br />
            Savings = ({inr(Math.round(internal + external))}) × {v.defectCut}% + {inr(Math.round(appraisal))} × {v.paperCut}% = {inr(Math.round(savings))}<br />
            ROI = savings ÷ plan price {inr(cost)} = {roi.toFixed(1)}×
          </p>
        </details>
        <p className="text-xs text-muted-foreground">Estimates only, not a guarantee — based on the figures and improvement assumptions you entered. Actual results depend on your processes.</p>
      </Card>
    </div>
  );
}
