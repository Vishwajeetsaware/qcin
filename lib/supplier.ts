export type SupplierStatus = "approved" | "conditional" | "probation" | "disqualified";
export type Supplier = {
  id: string; name: string; code: string | null; email: string | null; category: string | null; status: SupplierStatus; cert_expiry: string | null;
};
export type Coa = {
  id: string; supplier_id: string; lot_id: string | null; file_path: string | null; file_name: string | null; notes: string | null;
  values: { characteristic: string; value: string; spec: string }[]; status: "pending" | "accepted" | "rejected"; reviewed_at: string | null; created_at: string;
  lots?: { code: string } | null; suppliers?: { name: string } | null;
};
export type SupInspection = { id?: string; created_at: string; passed: boolean | null; inspected_qty: number; defect_qty: number; lots: { supplier_id: string; code?: string } | null };
export type SupNcr = { supplier_id: string | null; cost: number | null; status: string };

export const SUP_STATUS: Record<SupplierStatus, { label: string; tone: string }> = {
  approved: { label: "Approved", tone: "bg-accent/15 text-accent" },
  conditional: { label: "Conditional", tone: "bg-sky-500/15 text-sky-500" },
  probation: { label: "Probation", tone: "bg-amber-500/15 text-amber-500" },
  disqualified: { label: "Disqualified", tone: "bg-destructive/15 text-destructive" },
};
export const COA_TONE = { pending: "bg-amber-500/15 text-amber-500", accepted: "bg-accent/15 text-accent", rejected: "bg-destructive/15 text-destructive" } as const;

export function certState(expiry: string | null) {
  if (!expiry) return null;
  const days = Math.ceil((+new Date(expiry) - Date.now()) / 864e5);
  return days < 0 ? { label: "Certificate expired", tone: "text-destructive" } : days <= 45 ? { label: `Certificate expires in ${days}d`, tone: "text-amber-500" } : null;
}

export function supplierScore(ins: SupInspection[], ncrs: SupNcr[], coas: Pick<Coa, "status">[]) {
  const judged = ins.filter((i) => i.passed != null);
  const inspected = ins.reduce((s, i) => s + i.inspected_qty, 0);
  const defects = ins.reduce((s, i) => s + i.defect_qty, 0);
  const reviewed = coas.filter((c) => c.status !== "pending");
  const acceptance = judged.length ? (judged.filter((i) => i.passed).length / judged.length) * 100 : 100;
  const coaRate = reviewed.length ? (reviewed.filter((c) => c.status === "accepted").length / reviewed.length) * 100 : 100;
  const score = Math.round(acceptance * 0.5 + Math.max(0, 100 - ncrs.length * 10) * 0.3 + coaRate * 0.2);
  return {
    receipts: ins.length, acceptance, ppm: inspected ? Math.round((defects / inspected) * 1e6) : 0,
    ncrs: ncrs.length, openNcrs: ncrs.filter((n) => !["closed", "cancelled"].includes(n.status)).length, cost: ncrs.reduce((s, n) => s + (n.cost ?? 0), 0),
    coaRate, pendingCoas: coas.length - reviewed.length, score, grade: score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : "D",
  };
}
export type SupplierScore = ReturnType<typeof supplierScore>;

export function monthlyTrend(ins: SupInspection[]) {
  const m = ins.reduce<Record<string, { ok: number; n: number; d: number; q: number }>>((acc, i) => {
    const k = i.created_at.slice(0, 7);
    const a = (acc[k] ??= { ok: 0, n: 0, d: 0, q: 0 });
    if (i.passed != null) (a.n++, i.passed && a.ok++);
    a.d += i.defect_qty;
    a.q += i.inspected_qty;
    return acc;
  }, {});
  return Object.entries(m).sort().map(([month, a]) => ({
    month, acceptance: a.n ? +((a.ok / a.n) * 100).toFixed(1) : null, ppm: a.q ? Math.round((a.d / a.q) * 1e6) : 0,
  }));
}
