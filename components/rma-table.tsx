"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { CLAIM_STATUS, RMA_DISPOSITION, RMA_STATUS, type Rma } from "@/lib/customer";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const sel = "h-8 rounded-md border bg-background/50 px-2 text-xs outline-none focus:border-primary";
const CLAIM_TONE: Record<string, string> = { submitted: "text-amber-500", approved: "text-accent", paid: "text-accent", rejected: "text-destructive" };

export function RmaTable({ rmas }: { rmas: Rma[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const save = async (r: Rma, patch: Partial<Rma>) => {
    if (patch.status === "in_progress" && !r.received_at) patch.received_at = new Date().toISOString();
    const { error } = await createClient().from("rmas").update(patch).eq("id", r.id);
    setError(error?.message ?? "");
    if (!error) router.refresh();
  };

  return (
    <Card className="overflow-x-auto p-0">
      {error && <p className="bg-destructive/10 px-4 py-2 text-sm text-destructive">{error}</p>}
      <table className="w-full min-w-[56rem] text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b">{["RMA", "Customer", "Qty", "Status", "Disposition", "Warranty claim", "Claimed", "Approved"].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y">
          {rmas.map((r) => (
            <tr key={r.id} className="transition hover:bg-muted/40">
              <td className="px-4 py-3">
                <p className="font-mono font-medium">{r.number}</p>
                <p className="max-w-48 truncate text-xs text-muted-foreground">
                  {r.complaint_id ? <Link href={`/complaints/${r.complaint_id}`} className="hover:text-primary">{r.complaints?.number}</Link> : null} {r.reason}
                </p>
              </td>
              <td className="px-4 py-3">{r.customers?.name ?? "—"}</td>
              <td className="px-4 py-3 tabular-nums">{r.qty ?? "—"}</td>
              <td className="px-4 py-3">
                <select className={sel} defaultValue={r.status} onChange={(e) => save(r, { status: e.target.value as Rma["status"] })}>
                  {Object.entries(RMA_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                {r.received_at && <p className="mt-1 text-[11px] text-muted-foreground">Received {new Date(r.received_at).toLocaleDateString()}</p>}
              </td>
              <td className="px-4 py-3">
                <select className={sel} defaultValue={r.disposition ?? ""} onChange={(e) => save(r, { disposition: e.target.value || null })}>
                  <option value="">Pending</option>
                  {Object.entries(RMA_DISPOSITION).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </td>
              <td className="px-4 py-3">
                {r.is_warranty ? (
                  <select className={cn(sel, CLAIM_TONE[r.claim_status])} defaultValue={r.claim_status} onChange={(e) => save(r, { claim_status: e.target.value })}>
                    {Object.entries(CLAIM_STATUS).filter(([v]) => v !== "none").map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                ) : <button onClick={() => save(r, { is_warranty: true, claim_status: "submitted" })} className="text-xs text-muted-foreground hover:text-primary">+ Mark as warranty</button>}
              </td>
              <td className="px-4 py-3 tabular-nums">{r.is_warranty ? `$${(r.claim_amount ?? 0).toLocaleString()}` : "—"}</td>
              <td className="px-4 py-3">
                {r.is_warranty ? (
                  <input type="number" step="any" defaultValue={r.approved_amount ?? ""} placeholder="$"
                    onBlur={(e) => e.target.value !== String(r.approved_amount ?? "") && save(r, { approved_amount: e.target.value === "" ? null : +e.target.value })}
                    className="h-8 w-24 rounded-md border bg-background/50 px-2 text-xs tabular-nums outline-none focus:border-primary" />
                ) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
