import { z } from "zod";

export type Severity = "low" | "medium" | "high" | "critical";
export type Status = "draft" | "open" | "in_progress" | "pending_review" | "closed" | "cancelled";
export type ActionKind = "containment" | "corrective" | "preventive";
export type Member = { id: string; name: string };
export type Opt = { id: string; name: string };

export type Ncr = {
  id: string; company_id: string; number: string; title: string; description: string | null; severity: Severity; status: Status;
  defect_code: string | null; qty_affected: number | null; cost: number | null; disposition: string | null; root_cause: string | null;
  five_why: string[]; fishbone: Partial<Record<Bone, string[]>>; eight_d: { team?: string; d8?: string };
  owner_id: string | null; due_date: string | null; created_at: string; closed_at: string | null;
  custom: Record<string, string> | null; inspection_id: string | null; lot_id: string | null; lots: { code: string } | null; customers: { name: string } | null; suppliers: { name: string } | null;
};
export type Action = {
  id: string; ncr_id: string; kind: ActionKind; description: string; owner_id: string | null; due_date: string | null; status: Status;
  effectiveness_verified: boolean | null; effectiveness_notes: string | null;
};

export const SEVERITY: Record<Severity, string> = {
  low: "bg-sky-500/15 text-sky-500",
  medium: "bg-amber-500/15 text-amber-500",
  high: "bg-orange-500/15 text-orange-500",
  critical: "bg-destructive/15 text-destructive",
};

export const STAGES = [
  { status: "open", label: "Containment" },
  { status: "in_progress", label: "Root cause & CAPA" },
  { status: "pending_review", label: "Effectiveness" },
  { status: "closed", label: "Closed" },
] as const;
export const stageLabel = (s: Status) => STAGES.find((x) => x.status === s)?.label ?? s;

export const BONES = ["Man", "Machine", "Method", "Material", "Measurement", "Environment"] as const;
export type Bone = (typeof BONES)[number];

export const DISPOSITIONS = { use_as_is: "Use as is", rework: "Rework", repair: "Repair", scrap: "Scrap", return_to_supplier: "Return to supplier" } as const;
export const KINDS: Record<ActionKind, { label: string; hint: string }> = {
  containment: { label: "Containment", hint: "Stop the bleeding — quarantine, sort, block shipments." },
  corrective: { label: "Corrective", hint: "Eliminate the root cause so it never recurs." },
  preventive: { label: "Preventive", hint: "Apply the learning to similar products and processes." },
};

const opt = z.string().optional();
const num = z.number().nullable().optional();
export const ncrSchema = z.object({
  title: z.string().min(3, "Give it a clear title"),
  description: opt,
  severity: z.enum(["low", "medium", "high", "critical"]),
  defect_code: opt, lot_code: opt, inspection_id: opt, customer_id: opt, supplier_id: opt, owner_id: opt, due_date: opt, disposition: opt,
  qty_affected: num, cost: num,
});
export type NcrInput = z.infer<typeof ncrSchema>;

export const isOverdue = (due: string | null, status: Status) => !!due && !["closed", "cancelled"].includes(status) && new Date(due) < new Date(new Date().toDateString());

// Returns the blocker for advancing to the next stage, or null if allowed
export function gate(n: Ncr, actions: Action[], rules = { containment: true, effectiveness: true }): string | null {
  if (n.status === "open") return !rules.containment || actions.some((a) => a.kind === "containment") || n.disposition ? null : "Add a containment action or set a disposition first.";
  if (n.status === "in_progress") {
    if (!n.root_cause?.trim()) return "Document the root cause first.";
    return actions.some((a) => a.kind === "corrective") ? null : "Add at least one corrective action.";
  }
  if (n.status === "pending_review") {
    if (actions.some((a) => a.status !== "closed")) return "All actions must be completed.";
    return !rules.effectiveness || actions.every((a) => a.kind === "containment" || a.effectiveness_verified) ? null : "Verify effectiveness of every corrective & preventive action.";
  }
  return null;
}
