import type { Status } from "@/lib/ncr";

export type AuditType = "internal" | "process" | "product" | "supplier" | "customer" | "certification";
export type Response = "" | "conform" | "minor" | "major" | "ofi" | "na";
export type Question = { id: string; clause: string; question: string; response: Response; notes: string };
export type Audit = {
  id: string; company_id: string; number: string; title: string; type: AuditType; standard: string | null; scope: string | null; area: string | null;
  scheduled_at: string | null; auditor_id: string | null; auditee: string | null; plant_id: string | null; supplier_id: string | null;
  checklist: Question[]; summary: string | null; status: Status; completed_at: string | null; created_at: string;
  suppliers?: { name: string } | null; plants?: { name: string } | null;
};
export type FindingKind = "major" | "minor" | "observation" | "ofi";
export type Finding = {
  id: string; audit_id: string; question_id: string | null; clause: string | null; kind: FindingKind; description: string; owner_id: string | null;
  due_date: string | null; status: "open" | "closed"; closure_notes: string | null; ncr_id: string | null; closed_at: string | null;
  ncrs?: { number: string; status: Status } | null;
};

export const A_TYPE: Record<AuditType, string> = {
  internal: "Internal (system)", process: "Process / LPA", product: "Product", supplier: "Supplier", customer: "Customer", certification: "Certification body",
};
export const A_STAGES = [
  { status: "open", label: "Planned" },
  { status: "in_progress", label: "Fieldwork" },
  { status: "pending_review", label: "Reporting" },
  { status: "closed", label: "Closed" },
] as const;
export const aStage = (s: Status) => A_STAGES.find((x) => x.status === s)?.label ?? "Cancelled";

export const RESPONSES: { v: Response; label: string; tone: string }[] = [
  { v: "conform", label: "Conforms", tone: "bg-accent/15 text-accent ring-accent" },
  { v: "ofi", label: "OFI", tone: "bg-sky-500/15 text-sky-500 ring-sky-500" },
  { v: "minor", label: "Minor NC", tone: "bg-amber-500/15 text-amber-500 ring-amber-500" },
  { v: "major", label: "Major NC", tone: "bg-destructive/15 text-destructive ring-destructive" },
  { v: "na", label: "N/A", tone: "bg-muted text-muted-foreground ring-muted-foreground" },
];
export const F_KIND: Record<FindingKind, { label: string; tone: string }> = {
  major: { label: "Major NC", tone: "bg-destructive/15 text-destructive" },
  minor: { label: "Minor NC", tone: "bg-amber-500/15 text-amber-500" },
  observation: { label: "Observation", tone: "bg-muted text-muted-foreground" },
  ofi: { label: "OFI", tone: "bg-sky-500/15 text-sky-500" },
};
export const responseKind = (r: Response): FindingKind | null => (r === "major" || r === "minor" || r === "ofi" ? r : null);

const q = (clause: string, question: string): Question => ({ id: crypto.randomUUID(), clause, question, response: "", notes: "" });
export const PRESETS: Record<string, () => Question[]> = {
  "ISO 9001:2015": () => [
    q("4.1", "Are internal and external issues relevant to the QMS determined and reviewed?"),
    q("4.4", "Are QMS processes, their interactions, inputs and outputs defined?"),
    q("5.2", "Is the quality policy available, communicated and understood?"),
    q("6.1", "Are risks and opportunities identified with actions planned?"),
    q("6.2", "Are measurable quality objectives set and monitored?"),
    q("7.1.5", "Are monitoring and measuring resources calibrated and fit for purpose?"),
    q("7.2", "Is competence determined and are training records maintained?"),
    q("7.5", "Is documented information controlled (approval, revision, distribution)?"),
    q("8.4", "Are external providers evaluated, selected and monitored?"),
    q("8.5.2", "Is identification and traceability maintained where required?"),
    q("8.7", "Are nonconforming outputs identified and controlled?"),
    q("9.1.2", "Is customer satisfaction monitored?"),
    q("9.2", "Is the internal audit programme planned and executed?"),
    q("9.3", "Are management reviews held with the required inputs and outputs?"),
    q("10.2", "Are nonconformities corrected and root causes eliminated?"),
  ],
  "Layered process audit": () => [
    q("WI", "Is the current work instruction available at the station and being followed?"),
    q("Setup", "Was first-piece approval completed and recorded for this run?"),
    q("Gauges", "Are gauges in use calibrated and labelled?"),
    q("Control", "Are control-plan checks performed at the defined frequency?"),
    q("NC", "Is nonconforming material identified and segregated?"),
    q("5S", "Is the workstation clean, organised and free of obsolete documents?"),
  ],
  "Supplier audit": () => [
    q("QMS", "Is the supplier certified (ISO 9001/IATF) with a valid certificate?"),
    q("Incoming", "Are sub-supplier materials inspected and traceable?"),
    q("Process", "Are critical processes controlled with SPC or error-proofing?"),
    q("Final", "Is final inspection performed against our specification?"),
    q("CoA", "Are CoAs generated from actual test data?"),
    q("CAPA", "Are customer complaints handled with 8D and verified effectiveness?"),
  ],
};
export const newQuestion = q;

// Blocker for advancing the audit to its next stage, or null
export function auditGate(a: Audit, findings: Finding[]): string | null {
  if (a.status === "in_progress") {
    const open = a.checklist.filter((x) => !x.response).length;
    return a.checklist.length === 0 ? "Add checklist questions first." : open ? `${open} question(s) still unanswered.` : null;
  }
  if (a.status === "pending_review") {
    if (!a.summary?.trim()) return "Write the audit summary first.";
    const blocking = findings.filter((f) => (f.kind === "major" || f.kind === "minor") && f.status === "open" && !f.ncr_id).length;
    return blocking ? `${blocking} nonconformity(ies) need closing or a linked NCR.` : null;
  }
  return null;
}
