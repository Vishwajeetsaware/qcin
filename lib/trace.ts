export type LotKind = "lot" | "batch" | "serial" | "material";

export type Lot = {
  id: string; company_id: string; code: string; kind: LotKind; qty: number | null; supplier_lot: string | null; shift: string | null;
  produced_at: string | null; hold: boolean; hold_reason: string | null; product_id: string | null; supplier_id: string | null;
  products?: { name: string; sku: string } | null; suppliers?: { name: string } | null; plants?: { name: string } | null; lines?: { name: string } | null;
};

export type TraceNode = {
  id: string; code: string; kind: LotKind; qty: number | null; depth: number; hold: boolean; supplier_lot: string | null;
  supplier: string | null; product: string | null; produced_at: string | null;
  inspections: number; failed: number; ncrs: number; complaints: number;
  shipments: { customer: string; qty: number | null; reference: string | null; shipped_at: string }[];
};
export type TraceEdge = { from: string; to: string; qty: number | null };
export type Trace = { nodes: TraceNode[]; edges: TraceEdge[] };

export const KIND: Record<LotKind, { label: string; tone: string }> = {
  material: { label: "Material", tone: "bg-sky-500/15 text-sky-500" },
  batch: { label: "Batch", tone: "bg-violet-500/15 text-violet-500" },
  lot: { label: "Lot", tone: "bg-primary/15 text-primary" },
  serial: { label: "Serial", tone: "bg-emerald-500/15 text-emerald-500" },
};

// Downstream exposure: lots made from the root and the customers they shipped to
export function recallImpact(t: Trace) {
  const forward = t.nodes.filter((n) => n.depth >= 0);
  const customers = new Map<string, number>();
  forward.flatMap((n) => n.shipments).forEach((s) => customers.set(s.customer, (customers.get(s.customer) ?? 0) + (s.qty ?? 0)));
  return {
    lots: forward.length - 1,
    onHold: forward.filter((n) => n.hold).length,
    shippedQty: [...customers.values()].reduce((a, b) => a + b, 0),
    customers: [...customers.entries()].sort((a, b) => b[1] - a[1]),
  };
}
