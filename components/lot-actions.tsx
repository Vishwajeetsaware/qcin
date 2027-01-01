"use client";
import { ArrowDownToLine, ArrowUpFromLine, Loader2, PauseCircle, PlayCircle, Plus, Siren, Trash2, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { KIND, recallImpact, type Lot, type LotKind, type Trace } from "@/lib/trace";
import { cn } from "@/lib/utils";

type Opt = { id: string; name: string };
type Res = PromiseLike<{ error: { message: string } | null }>;
const sel = "h-10 rounded-md border bg-background/50 px-2 text-sm outline-none focus:border-primary";

export function LotActions({ lot, trace, customers }: { lot: Lot; trace: Trace; customers: Opt[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [link, setLink] = useState({ dir: "input" as "input" | "output", code: "", kind: "material" as LotKind, qty: "" });
  const [ship, setShip] = useState({ customer_id: customers[0]?.id ?? "", qty: "", reference: "", shipped_at: new Date().toISOString().slice(0, 10) });
  const impact = recallImpact(trace);
  const byId = new Map(trace.nodes.map((n) => [n.id, n]));
  const inputs = trace.edges.filter((e) => e.to === lot.id);
  const outputs = trace.edges.filter((e) => e.from === lot.id);
  const root = byId.get(lot.id);

  const run = async (fn: () => Promise<unknown> | Res) => {
    setBusy(true);
    setError("");
    try {
      const r = (await fn()) as { error?: { message: string } | null } | undefined;
      if (r?.error) throw new Error(r.error.message);
      router.refresh();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const addLink = () =>
    run(async () => {
      const code = link.code.trim();
      if (!code || code === lot.code) throw new Error("Enter a different lot code.");
      let { data: other } = await supabase.from("lots").select("id").eq("company_id", lot.company_id).eq("code", code).maybeSingle();
      if (!other) {
        const { data, error } = await supabase.from("lots").insert({ company_id: lot.company_id, code, kind: link.kind }).select("id").single();
        if (error) throw error;
        other = data;
      }
      const [parent_id, child_id] = link.dir === "input" ? [other.id, lot.id] : [lot.id, other.id];
      const { error } = await supabase.from("lot_links").insert({ company_id: lot.company_id, parent_id, child_id, qty: link.qty ? +link.qty : null });
      if (error) throw new Error(error.code === "23505" ? "These lots are already linked." : error.message);
      setLink({ ...link, code: "", qty: "" });
    });

  const unlink = (parent_id: string, child_id: string) => confirm("Remove this genealogy link?") && run(() => supabase.from("lot_links").delete().match({ parent_id, child_id }));

  const linkRow = (id: string, qty: number | null, parent: string, child: string) => {
    const n = byId.get(id);
    return n && (
      <li key={id} className="flex items-center gap-2 py-2 text-sm">
        <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-medium", KIND[n.kind].tone)}>{KIND[n.kind].label}</span>
        <Link href={`/traceability/${id}`} className="flex-1 truncate font-mono hover:text-primary">{n.code}</Link>
        {qty != null && <span className="text-xs tabular-nums text-muted-foreground">{qty}</span>}
        <button onClick={() => unlink(parent, child)} aria-label="Remove link" className="text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></button>
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <Card className={cn("space-y-3", lot.hold && "ring-1 ring-amber-500/50")}>
        <CardTitle className="flex items-center gap-2">{lot.hold ? <PauseCircle className="size-4 text-amber-500" /> : <PlayCircle className="size-4 text-accent" />}{lot.hold ? "On hold" : "Released"}</CardTitle>
        {lot.hold ? (
          <>
            <p className="text-sm">{lot.hold_reason || "No reason recorded."}</p>
            <Button variant="outline" className="w-full" disabled={busy} onClick={() => run(() => supabase.from("lots").update({ hold: false, hold_reason: null }).eq("id", lot.id))}><PlayCircle />Release lot</Button>
          </>
        ) : (
          <>
            <Input className="h-10" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason, e.g. suspect material — NCR-2026-0012" />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" disabled={busy} onClick={() => run(() => supabase.from("lots").update({ hold: true, hold_reason: reason || "Quality hold" }).eq("id", lot.id))}><PauseCircle />Hold lot</Button>
              <Button variant="outline" disabled={busy || impact.lots === 0} className="text-amber-500"
                onClick={() => confirm(`Place this lot and ${impact.lots} downstream lot(s) on hold?`) && run(() => supabase.rpc("hold_downstream", { root: lot.id, reason: reason || `Containment from ${lot.code}` }))}>
                <Siren />Hold downstream
              </Button>
            </div>
          </>
        )}
      </Card>

      <Card className="space-y-3">
        <CardTitle className="flex items-center gap-2"><Siren className="size-4" />Recall impact</CardTitle>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[["Downstream lots", impact.lots], ["On hold", impact.onHold], ["Units shipped", impact.shippedQty]].map(([l, v]) => (
            <div key={l} className="rounded-md bg-muted/60 py-2"><dd className="text-xl font-semibold tabular-nums">{v}</dd><dt className="text-[10px] text-muted-foreground">{l}</dt></div>
          ))}
        </dl>
        {impact.customers.length ? (
          <ul className="space-y-1 text-sm">
            <li className="text-xs text-muted-foreground">Customers exposed</li>
            {impact.customers.map(([c, q]) => <li key={c} className="flex justify-between"><span>{c}</span><span className="tabular-nums text-muted-foreground">{q} pcs</span></li>)}
          </ul>
        ) : <p className="text-xs text-muted-foreground">No downstream shipments recorded — nothing has reached a customer.</p>}
      </Card>

      <Card className="space-y-3">
        <CardTitle>Genealogy links</CardTitle>
        <div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><ArrowDownToLine className="size-3.5" />Made from ({inputs.length})</p>
          <ul className="divide-y">{inputs.map((e) => linkRow(e.from, e.qty, e.from, e.to))}</ul>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><ArrowUpFromLine className="size-3.5" />Used in ({outputs.length})</p>
          <ul className="divide-y">{outputs.map((e) => linkRow(e.to, e.qty, e.from, e.to))}</ul>
        </div>
        <div className="space-y-2 border-t pt-3">
          <div className="grid grid-cols-2 gap-2">
            <select className={sel} value={link.dir} onChange={(e) => setLink({ ...link, dir: e.target.value as "input" | "output", kind: e.target.value === "input" ? "material" : "lot" })}>
              <option value="input">Add input</option><option value="output">Add output</option>
            </select>
            <select className={sel} value={link.kind} onChange={(e) => setLink({ ...link, kind: e.target.value as LotKind })}>
              {(Object.keys(KIND) as LotKind[]).map((k) => <option key={k} value={k}>{KIND[k].label}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <Input className="h-10 font-mono" value={link.code} onChange={(e) => setLink({ ...link, code: e.target.value })} onKeyDown={(e) => e.key === "Enter" && addLink()} placeholder="Lot code" />
            <Input className="h-10 w-20" type="number" value={link.qty} onChange={(e) => setLink({ ...link, qty: e.target.value })} placeholder="Qty" />
            <Button size="icon" className="size-10 shrink-0" disabled={busy || !link.code.trim()} onClick={addLink} aria-label="Add link">{busy ? <Loader2 className="animate-spin" /> : <Plus />}</Button>
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        <CardTitle className="flex items-center gap-2"><Truck className="size-4" />Shipments</CardTitle>
        {root?.shipments.length ? (
          <ul className="space-y-1 text-sm">
            {root.shipments.map((s, i) => (
              <li key={i} className="flex justify-between gap-2"><span className="truncate">{s.customer}{s.reference && <span className="text-muted-foreground"> · {s.reference}</span>}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">{s.qty ?? "—"} · {new Date(s.shipped_at).toLocaleDateString()}</span></li>
            ))}
          </ul>
        ) : <p className="text-xs text-muted-foreground">Not shipped yet.</p>}
        {customers.length > 0 ? (
          <div className="grid grid-cols-2 gap-2 border-t pt-3">
            <select className={cn(sel, "col-span-2")} value={ship.customer_id} onChange={(e) => setShip({ ...ship, customer_id: e.target.value })}>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Input className="h-10" type="number" placeholder="Qty" value={ship.qty} onChange={(e) => setShip({ ...ship, qty: e.target.value })} />
            <Input className="h-10" type="date" value={ship.shipped_at} onChange={(e) => setShip({ ...ship, shipped_at: e.target.value })} />
            <Input className="col-span-2 h-10" placeholder="Delivery note / ASN" value={ship.reference} onChange={(e) => setShip({ ...ship, reference: e.target.value })} />
            <Button variant="outline" className="col-span-2" disabled={busy || !ship.customer_id}
              onClick={async () => (await run(() => supabase.from("shipments").insert({ ...ship, company_id: lot.company_id, lot_id: lot.id, qty: ship.qty ? +ship.qty : null, reference: ship.reference || null }))) && setShip({ ...ship, qty: "", reference: "" })}>
              <Truck />Record shipment
            </Button>
          </div>
        ) : <p className="text-xs text-muted-foreground"><Link href="/complaints/customers" className="text-primary hover:underline">Add customers</Link> to record shipments.</p>}
      </Card>
      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}
