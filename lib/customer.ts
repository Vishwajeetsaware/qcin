import type { SupabaseClient } from "@supabase/supabase-js";
import type { Severity, Status } from "@/lib/ncr";

export type Complaint = {
  id: string; company_id: string; customer_id: string; number: string; channel: string; subject: string; description: string | null;
  severity: Severity; status: Status; lot_id: string | null; serial: string | null; ncr_id: string | null;
  first_response_at: string | null; resolved_at: string | null; sla_due_at: string | null; created_at: string;
  customers?: { name: string } | null; lots?: { code: string } | null; ncrs?: { number: string; status: Status } | null;
};
export type Rma = {
  id: string; company_id: string; complaint_id: string | null; customer_id: string | null; number: string; qty: number | null; reason: string | null;
  disposition: string | null; is_warranty: boolean; claim_amount: number | null; approved_amount: number | null; claim_status: string;
  status: Status; received_at: string | null; created_at: string; customers?: { name: string } | null; complaints?: { number: string } | null;
};
export type Message = { id: string; body: string; internal: boolean; from_customer: boolean; created_at: string };
export type Customer = { id: string; name: string; email: string | null; sla_hours: number; portal_user_id: string | null };

export const CHANNELS = { email: "Email", phone: "Phone", portal: "Portal", web: "Web form", field: "Field visit" } as const;
export const C_STATUS: Partial<Record<Status, string>> = { open: "New", in_progress: "In progress", pending_review: "Awaiting customer", closed: "Resolved" };
export const RMA_STATUS: Partial<Record<Status, string>> = { open: "Authorized", in_progress: "Received", pending_review: "Inspecting", closed: "Closed" };
export const CLAIM_STATUS = { none: "No claim", submitted: "Submitted", approved: "Approved", rejected: "Rejected", paid: "Paid" } as const;
export const RMA_DISPOSITION = { repair: "Repair", replace: "Replace", credit: "Credit", scrap: "Scrap", return_to_stock: "Return to stock" } as const;

export const fmtDur = (ms: number) => {
  const m = Math.round(Math.abs(ms) / 6e4);
  return m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`;
};

// SLA is measured on first response time
export function sla(c: Pick<Complaint, "created_at" | "first_response_at" | "sla_due_at" | "status">) {
  const due = c.sla_due_at ? +new Date(c.sla_due_at) : null;
  if (c.first_response_at) {
    const met = !due || +new Date(c.first_response_at) <= due;
    return { met, tone: met ? "ok" : "bad", label: `Responded in ${fmtDur(+new Date(c.first_response_at) - +new Date(c.created_at))}` } as const;
  }
  if (!due || c.status === "closed") return { met: null, tone: "ok", label: "No response recorded" } as const;
  const left = due - Date.now();
  if (left < 0) return { met: false, tone: "bad", label: `SLA breached ${fmtDur(left)} ago` } as const;
  const window = due - +new Date(c.created_at);
  return { met: null, tone: left < window * 0.25 ? "warn" : "ok", label: `${fmtDur(left)} left to respond` } as const;
}
export const TONE = { ok: "text-accent bg-accent/12", warn: "text-amber-500 bg-amber-500/12", bad: "text-destructive bg-destructive/12" } as const;

export function scorecard(cs: Complaint[], rs: Rma[]) {
  const judged = cs.map((c) => sla(c).met).filter((m) => m !== null);
  const responded = cs.filter((c) => c.first_response_at);
  const weight = cs.reduce((s, c) => s + ({ low: 2, medium: 4, high: 10, critical: 20 } as const)[c.severity], 0);
  const slaPct = judged.length ? (judged.filter(Boolean).length / judged.length) * 100 : 100;
  const score = Math.round(slaPct * 0.5 + Math.max(0, 100 - weight) * 0.5);
  return {
    complaints: cs.length,
    open: cs.filter((c) => c.status !== "closed").length,
    slaPct,
    avgResponse: responded.length ? responded.reduce((s, c) => s + (+new Date(c.first_response_at!) - +new Date(c.created_at)), 0) / responded.length : null,
    returnedQty: rs.reduce((s, r) => s + (r.qty ?? 0), 0),
    warrantyCost: rs.filter((r) => r.is_warranty).reduce((s, r) => s + (r.approved_amount ?? r.claim_amount ?? 0), 0),
    score,
    grade: score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : "D",
  };
}

// Complaint attachments live in evidence/<company_id>/complaints/<complaint_id>/
export const complaintFilePath = (companyId: string, id: string, file: File) =>
  `${companyId}/complaints/${id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;

export async function complaintFiles(supabase: Pick<SupabaseClient, "storage">, companyId: string, id: string) {
  const dir = `${companyId}/complaints/${id}`;
  const { data } = await supabase.storage.from("evidence").list(dir);
  const paths = (data ?? []).filter((f) => f.id).map((f) => `${dir}/${f.name}`);
  if (!paths.length) return [];
  const { data: urls } = await supabase.storage.from("evidence").createSignedUrls(paths, 3600);
  return (urls ?? []).flatMap((u) => (u.signedUrl ? [{ name: u.path!.split("/").pop()!.slice(37), url: u.signedUrl }] : []));
}
