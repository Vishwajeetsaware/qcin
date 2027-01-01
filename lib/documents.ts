export type DocKind = "sop" | "work_instruction" | "policy" | "form" | "coa";
export type Doc = {
  id: string; company_id: string; code: string; title: string; description: string | null; kind: DocKind; version: number; file_path: string | null;
  status: "draft" | "open" | "cancelled"; effective_at: string | null; review_months: number; audience: string[]; share_with_customers: boolean;
  owner_id: string | null; created_at: string;
};
export type DocVersion = {
  id: string; version: number; file_path: string; file_name: string | null; change_note: string | null;
  status: "draft" | "pending_review" | "approved" | "rejected" | "obsolete"; created_by: string | null; created_at: string; approved_by: string | null; approved_at: string | null;
};
export type Ack = { user_id: string; version: number; acknowledged_at: string };

export const DOC_KIND: Record<DocKind, string> = { sop: "SOP", work_instruction: "Work instruction", policy: "Policy", form: "Form", coa: "Certificate" };
export const DOC_STATUS = {
  draft: { label: "Draft", tone: "bg-muted text-muted-foreground" },
  open: { label: "Effective", tone: "bg-accent/15 text-accent" },
  cancelled: { label: "Retired", tone: "bg-destructive/15 text-destructive" },
} as const;
export const VER_TONE: Record<DocVersion["status"], string> = {
  draft: "bg-muted text-muted-foreground", pending_review: "bg-amber-500/15 text-amber-500", approved: "bg-accent/15 text-accent",
  rejected: "bg-destructive/15 text-destructive", obsolete: "bg-muted text-muted-foreground line-through",
};
export const ROLES = ["company_admin", "plant_manager", "quality_manager", "supervisor", "inspector", "operator", "customer_service", "viewer", "auditor"] as const;
// Product-facing names for the DB roles (Founder = company_admin). Customer Portal users live in /portal, not here.
const ROLE_NAMES: Record<string, string> = {
  company_admin: "Founder", plant_manager: "Plant Manager", quality_manager: "Quality Manager", supervisor: "Supervisor",
  inspector: "Quality Inspector", operator: "Operator", customer_service: "Customer Service", auditor: "Auditor", viewer: "Viewer",
};
export const roleLabel = (r: string) => ROLE_NAMES[r] ?? r.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
export const APPROVERS = ["company_admin", "plant_manager", "quality_manager"];

export const nextReview = (d: Pick<Doc, "effective_at" | "review_months">) => {
  if (!d.effective_at) return null;
  const n = new Date(d.effective_at);
  n.setMonth(n.getMonth() + d.review_months);
  return n;
};
export const reviewDue = (d: Pick<Doc, "effective_at" | "review_months" | "status">) => d.status === "open" && (nextReview(d)?.getTime() ?? Infinity) < Date.now();
export const appliesTo = (d: Pick<Doc, "audience">, role?: string) => !d.audience.length || (!!role && d.audience.includes(role));
