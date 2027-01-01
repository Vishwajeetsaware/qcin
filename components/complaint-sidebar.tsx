"use client";
import { ArrowRight, Boxes, Clock, Loader2, PackageOpen, Plus, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { C_STATUS, RMA_STATUS, sla, TONE, type Complaint, type Rma } from "@/lib/customer";
import { SEVERITY, stageLabel, type Severity } from "@/lib/ncr";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const sel = "h-10 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";

export function ComplaintSidebar({ c, rmas }: { c: Complaint; rmas: Rma[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rma, setRma] = useState({ open: false, qty: "", reason: "", warranty: false, amount: "" });
  const s = sla(c);

  const act = async (fn: () => Promise<string | void>) => {
    setBusy(true);
    setError("");
    try {
      const to = await fn();
      to ? router.push(to) : router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const check = ({ data, error }: { data: unknown; error: { message: string } | null }) => {
    if (error) throw new Error(error.message);
    return data as { id: string };
  };
  const update = (patch: Partial<Complaint>) => act(async () => void check(await createClient().from("complaints").update(patch).eq("id", c.id)));

  const openNcr = () =>
    act(async () => {
      const supabase = createClient();
      const ncr = check(await supabase.from("ncrs").insert({
        company_id: c.company_id, customer_id: c.customer_id, lot_id: c.lot_id, status: "open", severity: c.severity,
        title: `${c.subject} (${c.number})`, description: `Customer complaint ${c.number} from ${c.customers?.name ?? "customer"}.\n\n${c.description ?? ""}`,
      }).select("id").single());
      check(await supabase.from("complaints").update({ ncr_id: ncr.id, status: c.status === "open" ? "in_progress" : c.status }).eq("id", c.id));
      return `/ncr/${ncr.id}`;
    });

  const createRma = () =>
    act(async () => {
      check(await createClient().from("rmas").insert({
        company_id: c.company_id, complaint_id: c.id, customer_id: c.customer_id, status: "open",
        qty: rma.qty ? +rma.qty : null, reason: rma.reason || c.subject, is_warranty: rma.warranty,
        claim_amount: rma.warranty && rma.amount ? +rma.amount : 0, claim_status: rma.warranty ? "submitted" : "none",
      }));
      setRma({ open: false, qty: "", reason: "", warranty: false, amount: "" });
    });

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className={cn("flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium", TONE[s.tone])}><Clock className="size-4" />{s.label}</div>
        <div className="space-y-1.5"><Label>Status</Label>
          <select className={sel} value={c.status} disabled={busy} onChange={(e) => update({ status: e.target.value as Complaint["status"] })}>
            {Object.entries(C_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        <div className="space-y-1.5"><Label>Severity</Label>
          <select className={cn(sel, "capitalize")} value={c.severity} disabled={busy} onChange={(e) => update({ severity: e.target.value as Severity })}>
            {Object.keys(SEVERITY).map((v) => <option key={v} value={v}>{v}</option>)}
          </select></div>
        <div className="space-y-1 border-t pt-4 text-sm">
          <p className="flex items-center gap-2 text-xs text-muted-foreground"><Boxes className="size-3.5" />Traceability</p>
          {c.lots ? <Link href={`/traceability/${c.lot_id}`} className="block font-mono font-medium text-accent hover:underline">Linked to lot {c.lots.code} →</Link>
            : <p className="text-muted-foreground">{c.serial ? `No production lot matches “${c.serial}” yet.` : "No lot or serial provided."}</p>}
        </div>
      </Card>

      <Card className="space-y-3">
        <CardTitle className="flex items-center gap-2"><ShieldAlert className="size-4" />Customer 8D</CardTitle>
        {c.ncrs ? (
          <Link href={`/ncr/${c.ncr_id}`} className="flex items-center justify-between rounded-md border px-3 py-2.5 text-sm transition hover:bg-muted">
            <span><span className="font-mono">{c.ncrs.number}</span> · {stageLabel(c.ncrs.status)}</span><ArrowRight className="size-4" />
          </Link>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">Open an NCR to run containment, root cause and an 8D the customer can follow in their portal.</p>
            <Button variant="outline" className="w-full" disabled={busy} onClick={openNcr}>{busy ? <Loader2 className="animate-spin" /> : <ShieldAlert />}Open NCR / 8D</Button>
          </>
        )}
      </Card>

      <Card className="space-y-3">
        <CardTitle className="flex items-center gap-2"><PackageOpen className="size-4" />Returns & warranty</CardTitle>
        {rmas.map((r) => (
          <Link key={r.id} href="/complaints/rma" className="flex items-center justify-between rounded-md border px-3 py-2 text-sm transition hover:bg-muted">
            <span className="font-mono">{r.number}</span>
            <span className="text-xs text-muted-foreground">{r.qty ?? "—"} pcs · {RMA_STATUS[r.status]}{r.is_warranty && " · warranty"}</span>
          </Link>
        ))}
        {rma.open ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <Input className="h-10" type="number" placeholder="Qty" value={rma.qty} onChange={(e) => setRma({ ...rma, qty: e.target.value })} />
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={rma.warranty} onChange={(e) => setRma({ ...rma, warranty: e.target.checked })} className="accent-teal-500" />Warranty claim</label>
            </div>
            <Input className="h-10" placeholder="Return reason" value={rma.reason} onChange={(e) => setRma({ ...rma, reason: e.target.value })} />
            {rma.warranty && <Input className="h-10" type="number" step="any" placeholder="Claim amount ($)" value={rma.amount} onChange={(e) => setRma({ ...rma, amount: e.target.value })} />}
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1" onClick={() => setRma({ ...rma, open: false })}>Cancel</Button>
              <Button className="flex-1" disabled={busy} onClick={createRma}>{busy ? <Loader2 className="animate-spin" /> : <Plus />}Issue RMA</Button>
            </div>
          </div>
        ) : (
          <Button variant="outline" className="w-full" onClick={() => setRma({ ...rma, open: true })}><Plus />Issue RMA</Button>
        )}
      </Card>
      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}
