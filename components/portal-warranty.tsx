"use client";

import { Loader2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { CLAIM_STATUS, RMA_STATUS, type Rma } from "@/lib/customer";
import { createClient } from "@/lib/supabase/client";

type Claim = Rma & { serial: string | null; purchase_date: string | null; in_warranty: boolean | null };
const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/** Customer portal: submit a warranty claim and follow its status */
export function PortalWarranty({ accounts, claims }: { accounts: { id: string; name: string }[]; claims: Claim[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setMsg(null);
    const { data, error } = await createClient().rpc("portal_warranty_claim", {
      cust: f.get("cust"), p_serial: f.get("serial"), p_invoice: f.get("invoice"), p_purchase: f.get("purchase") || null,
      p_qty: Number(f.get("qty")) || 1, p_reason: f.get("reason"), p_amount: Number(f.get("amount")) || 0,
    });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message });
    setMsg({ ok: true, text: `Claim ${data} submitted. We'll review it and update the status here.` });
    setOpen(false);
    router.refresh();
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl">Warranty claims</h2>
        {!open && <Button size="sm" variant="outline" onClick={() => setOpen(true)}><ShieldCheck />New claim</Button>}
      </div>
      {open && (
        <Card className="p-5">
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            {accounts.length > 1 && (
              <div className="sm:col-span-2"><Label htmlFor="cust">Account</Label>
                <select id="cust" name="cust" className="h-11 w-full rounded-md border bg-background/50 px-3 text-sm">{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
              </div>
            )}
            {accounts.length === 1 && <input type="hidden" name="cust" value={accounts[0].id} />}
            <div><Label htmlFor="serial">Serial / lot number</Label><Input id="serial" name="serial" /></div>
            <div><Label htmlFor="invoice">Invoice / PO reference</Label><Input id="invoice" name="invoice" /></div>
            <div><Label htmlFor="purchase">Purchase / delivery date</Label><Input id="purchase" name="purchase" type="date" /></div>
            <div><Label htmlFor="qty">Quantity</Label><Input id="qty" name="qty" type="number" min={1} defaultValue={1} /></div>
            <div className="sm:col-span-2"><Label htmlFor="reason">What failed?</Label><textarea id="reason" name="reason" required minLength={5} rows={3} className="w-full rounded-md border bg-background/50 p-3 text-sm" /></div>
            <div><Label htmlFor="amount">Claim amount (₹, optional)</Label><Input id="amount" name="amount" type="number" min={0} step="any" /></div>
            <div className="flex items-end gap-2">
              <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Submit claim</Button>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}
      {msg && <p className={msg.ok ? "text-sm text-primary" : "text-sm text-destructive"}>{msg.text}</p>}
      {claims.length === 0 ? <p className="glass rounded-lg p-6 text-sm text-muted-foreground">No warranty claims yet.</p> : (
        <Card className="divide-y p-0">
          {claims.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span className="font-mono">{r.number}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{r.reason}{r.serial && ` · SN ${r.serial}`}</span>
              {r.in_warranty != null && <span className={r.in_warranty ? "text-primary" : "text-amber-500"}>{r.in_warranty ? "In warranty" : "Out of warranty"}</span>}
              <span>{CLAIM_STATUS[r.claim_status as keyof typeof CLAIM_STATUS] ?? r.claim_status}{r.approved_amount != null && ` · ₹${r.approved_amount.toLocaleString("en-IN")}`}</span>
              <span className="text-xs text-muted-foreground">{RMA_STATUS[r.status] ?? r.status} · {fmt(r.created_at)}</span>
            </div>
          ))}
        </Card>
      )}
    </section>
  );
}
