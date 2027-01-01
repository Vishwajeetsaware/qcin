import type { SupabaseClient } from "@supabase/supabase-js";
import { A_TYPE, aStage, type AuditType } from "@/lib/audit";
import { dueState, type Gauge } from "@/lib/calibration";
import { C_STATUS, CHANNELS, CLAIM_STATUS, RMA_STATUS, sla, type Complaint, type Rma } from "@/lib/customer";
import { stageLabel, type Status } from "@/lib/ncr";
import { supplierScore, SUP_STATUS, type Supplier, type SupInspection } from "@/lib/supplier";
import { cellState, isRequired, LEVELS, type Member, type Skill, type UserSkill } from "@/lib/training";

type Cell = string | number | null;
export type Report = { title: string; columns: { key: string; label: string }[]; rows: Record<string, Cell>[]; summary: [string, string][] };
type Ctx = { supabase: SupabaseClient; companyId: string; from: string; to: string; members: Member[] };

export const CATALOG = {
  kpi: { title: "Quality KPI summary", hint: "Monthly FPY, PPM, scrap, NCRs and cost of poor quality" },
  inspections: { title: "Inspection log", hint: "Every inspection with result, lot and defects" },
  ncrs: { title: "NCR & CAPA register", hint: "Non-conformances with stage, cost and ownership" },
  complaints: { title: "Customer complaints & SLA", hint: "Response times, SLA compliance and resolution" },
  rmas: { title: "Returns & warranty", hint: "RMAs, dispositions and warranty claim value" },
  suppliers: { title: "Supplier scorecards", hint: "Acceptance, PPM, NCRs and CoA performance" },
  calibration: { title: "Calibration status", hint: "Gauge register with due dates" },
  training: { title: "Competency matrix", hint: "Skill levels against requirements" },
  audits: { title: "Audit programme", hint: "Audits with stage and findings" },
} as const;
export type ReportKey = keyof typeof CATALOG;

const d = (v: string | null | undefined) => (v ? v.slice(0, 10) : null);
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "—");
const cols = (o: Record<string, string>) => Object.entries(o).map(([key, label]) => ({ key, label }));
const name = (c: Ctx, id: string | null) => c.members.find((m) => m.id === id)?.name ?? null;

const builders: Record<ReportKey, (c: Ctx) => Promise<Omit<Report, "title">>> = {
  async kpi(c) {
    const [{ data: ins }, { data: ncrs }, { data: cmp }] = await Promise.all([
      c.supabase.from("inspections").select("created_at,passed,inspected_qty,defect_qty").eq("company_id", c.companyId).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`),
      c.supabase.from("ncrs").select("created_at,cost").eq("company_id", c.companyId).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`),
      c.supabase.from("complaints").select("created_at").eq("company_id", c.companyId).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`),
    ]);
    const m = new Map<string, { n: number; ok: number; q: number; def: number; ncr: number; cost: number; cmp: number }>();
    const get = (k: string) => m.get(k) ?? (m.set(k, { n: 0, ok: 0, q: 0, def: 0, ncr: 0, cost: 0, cmp: 0 }), m.get(k)!);
    (ins ?? []).forEach((i) => { const r = get(i.created_at.slice(0, 7)); r.n++; if (i.passed) r.ok++; r.q += i.inspected_qty; r.def += i.defect_qty; });
    (ncrs ?? []).forEach((n) => { const r = get(n.created_at.slice(0, 7)); r.ncr++; r.cost += Number(n.cost ?? 0); });
    (cmp ?? []).forEach((x) => get(x.created_at.slice(0, 7)).cmp++);
    const rows = [...m.entries()].sort().map(([month, r]) => ({
      month, inspections: r.n, fpy: pct(r.ok, r.n), inspected: r.q, defects: r.def, ppm: r.q ? Math.round((r.def / r.q) * 1e6) : 0,
      scrap: pct(r.def, r.q), ncrs: r.ncr, copq: Math.round(r.cost), complaints: r.cmp,
    }));
    const t = [...m.values()].reduce((a, r) => ({ n: a.n + r.n, ok: a.ok + r.ok, q: a.q + r.q, def: a.def + r.def, cost: a.cost + r.cost }), { n: 0, ok: 0, q: 0, def: 0, cost: 0 });
    return {
      columns: cols({ month: "Month", inspections: "Inspections", fpy: "FPY", inspected: "Units", defects: "Defects", ppm: "PPM", scrap: "Scrap %", ncrs: "NCRs", copq: "COPQ ($)", complaints: "Complaints" }),
      rows,
      summary: [["First pass yield", pct(t.ok, t.n)], ["PPM", t.q ? Math.round((t.def / t.q) * 1e6).toLocaleString() : "—"], ["Cost of poor quality", `$${Math.round(t.cost).toLocaleString()}`]],
    };
  },
  async inspections(c) {
    const { data } = await c.supabase.from("inspections").select("created_at,type,shift,passed,inspected_qty,defect_qty,checklist_templates(name),lots(code),plants(name)")
      .eq("company_id", c.companyId).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`).order("created_at", { ascending: false });
    const rows = ((data ?? []) as unknown as { created_at: string; type: string; shift: string | null; passed: boolean | null; inspected_qty: number; defect_qty: number; checklist_templates: { name: string } | null; lots: { code: string } | null; plants: { name: string } | null }[])
      .map((i) => ({ date: d(i.created_at), checklist: i.checklist_templates?.name ?? null, type: i.type, lot: i.lots?.code ?? null, plant: i.plants?.name ?? null, shift: i.shift, inspected: i.inspected_qty, defects: i.defect_qty, result: i.passed ? "Pass" : "Fail" }));
    return {
      columns: cols({ date: "Date", checklist: "Checklist", type: "Type", lot: "Lot", plant: "Plant", shift: "Shift", inspected: "Inspected", defects: "Defects", result: "Result" }),
      rows, summary: [["Inspections", rows.length.toLocaleString()], ["Pass rate", pct(rows.filter((r) => r.result === "Pass").length, rows.length)]],
    };
  },
  async ncrs(c) {
    const { data } = await c.supabase.from("ncrs").select("number,title,severity,status,defect_code,cost,owner_id,due_date,created_at,closed_at,root_cause,lots(code),customers(name),suppliers(name)")
      .eq("company_id", c.companyId).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`).order("created_at", { ascending: false });
    const rows = ((data ?? []) as unknown as { number: string; title: string; severity: string; status: Status; defect_code: string | null; cost: number | null; owner_id: string | null; due_date: string | null; created_at: string; closed_at: string | null; root_cause: string | null; lots: { code: string } | null; customers: { name: string } | null; suppliers: { name: string } | null }[])
      .map((n) => ({ number: n.number, title: n.title, severity: n.severity, stage: stageLabel(n.status), defect: n.defect_code, lot: n.lots?.code ?? null, customer: n.customers?.name ?? null, supplier: n.suppliers?.name ?? null, owner: name(c, n.owner_id), cost: Number(n.cost ?? 0), raised: d(n.created_at), due: n.due_date, closed: d(n.closed_at), root_cause: n.root_cause }));
    return {
      columns: cols({ number: "NCR", title: "Title", severity: "Severity", stage: "Stage", defect: "Defect", lot: "Lot", customer: "Customer", supplier: "Supplier", owner: "Owner", cost: "Cost ($)", raised: "Raised", due: "Due", closed: "Closed", root_cause: "Root cause" }),
      rows, summary: [["NCRs", rows.length.toString()], ["Closed", rows.filter((r) => r.closed).length.toString()], ["Total cost", `$${rows.reduce((s, r) => s + r.cost, 0).toLocaleString()}`]],
    };
  },
  async complaints(c) {
    const { data } = await c.supabase.from("complaints").select("number,channel,subject,severity,status,created_at,first_response_at,sla_due_at,resolved_at,customers(name),lots(code)")
      .eq("company_id", c.companyId).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`).order("created_at", { ascending: false });
    const list = (data ?? []) as unknown as Complaint[];
    const rows = list.map((x) => {
      const s = sla(x);
      return {
        number: x.number, customer: x.customers?.name ?? null, channel: CHANNELS[x.channel as keyof typeof CHANNELS], subject: x.subject, severity: x.severity, status: C_STATUS[x.status] ?? x.status,
        lot: x.lots?.code ?? null, received: d(x.created_at), first_response_h: x.first_response_at ? +((+new Date(x.first_response_at) - +new Date(x.created_at)) / 36e5).toFixed(1) : null,
        sla: s.met == null ? "Open" : s.met ? "Met" : "Breached", resolved: d(x.resolved_at),
      };
    });
    const judged = rows.filter((r) => r.sla !== "Open");
    return {
      columns: cols({ number: "Complaint", customer: "Customer", channel: "Channel", subject: "Subject", severity: "Severity", status: "Status", lot: "Lot", received: "Received", first_response_h: "1st response (h)", sla: "SLA", resolved: "Resolved" }),
      rows, summary: [["Complaints", rows.length.toString()], ["SLA compliance", pct(judged.filter((r) => r.sla === "Met").length, judged.length)]],
    };
  },
  async rmas(c) {
    const { data } = await c.supabase.from("rmas").select("number,qty,status,disposition,is_warranty,claim_status,claim_amount,approved_amount,created_at,received_at,customers(name),complaints(number)")
      .eq("company_id", c.companyId).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`).order("created_at", { ascending: false });
    const rows = ((data ?? []) as unknown as Rma[]).map((r) => ({
      number: r.number, customer: r.customers?.name ?? null, complaint: r.complaints?.number ?? null, qty: r.qty, status: RMA_STATUS[r.status] ?? r.status, disposition: r.disposition,
      warranty: r.is_warranty ? CLAIM_STATUS[r.claim_status as keyof typeof CLAIM_STATUS] : "No", claimed: Number(r.claim_amount ?? 0), approved: Number(r.approved_amount ?? 0),
      issued: d(r.created_at), received: d(r.received_at),
    }));
    return {
      columns: cols({ number: "RMA", customer: "Customer", complaint: "Complaint", qty: "Qty", status: "Status", disposition: "Disposition", warranty: "Warranty", claimed: "Claimed ($)", approved: "Approved ($)", issued: "Issued", received: "Received" }),
      rows, summary: [["RMAs", rows.length.toString()], ["Units returned", rows.reduce((s, r) => s + Number(r.qty ?? 0), 0).toLocaleString()], ["Warranty approved", `$${rows.reduce((s, r) => s + r.approved, 0).toLocaleString()}`]],
    };
  },
  async suppliers(c) {
    const [{ data: su }, { data: ins }, { data: nc }, { data: co }] = await Promise.all([
      c.supabase.from("suppliers").select("id,name,code,category,status,cert_expiry").eq("company_id", c.companyId).order("name"),
      c.supabase.from("inspections").select("created_at,passed,inspected_qty,defect_qty,lots!inner(supplier_id)").eq("company_id", c.companyId).not("lots.supplier_id", "is", null).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`),
      c.supabase.from("ncrs").select("supplier_id,cost,status").eq("company_id", c.companyId).not("supplier_id", "is", null).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`),
      c.supabase.from("coas").select("supplier_id,status").eq("company_id", c.companyId).gte("created_at", c.from).lte("created_at", `${c.to}T23:59:59`),
    ]);
    const inspections = (ins ?? []) as unknown as SupInspection[];
    const rows = ((su ?? []) as Supplier[]).map((s) => {
      const k = supplierScore(inspections.filter((i) => i.lots?.supplier_id === s.id), (nc ?? []).filter((n) => n.supplier_id === s.id), (co ?? []).filter((x) => x.supplier_id === s.id));
      return { supplier: s.name, code: s.code, category: s.category, status: SUP_STATUS[s.status].label, receipts: k.receipts, acceptance: `${k.acceptance.toFixed(1)}%`, ppm: k.ppm, ncrs: k.ncrs, cost: k.cost, coa: `${k.coaRate.toFixed(0)}%`, score: k.score, grade: k.grade };
    });
    return {
      columns: cols({ supplier: "Supplier", code: "Code", category: "Commodity", status: "Status", receipts: "Receipts", acceptance: "Acceptance", ppm: "PPM", ncrs: "NCRs", cost: "COPQ ($)", coa: "CoA accepted", score: "Score", grade: "Grade" }),
      rows, summary: [["Suppliers", rows.length.toString()], ["Grade A", rows.filter((r) => r.grade === "A").length.toString()], ["Grade D", rows.filter((r) => r.grade === "D").length.toString()]],
    };
  },
  async calibration(c) {
    const { data } = await c.supabase.from("gauges").select("*").eq("company_id", c.companyId).order("next_due", { nullsFirst: true });
    const rows = ((data ?? []) as Gauge[]).map((g) => ({ code: g.code, name: g.name, type: g.type, serial: g.serial, location: g.location, status: dueState(g).label, last: g.last_calibrated, next: g.next_due, interval: g.interval_days, external: g.external ? "Yes" : "No" }));
    return {
      columns: cols({ code: "Gauge", name: "Description", type: "Type", serial: "Serial", location: "Location", status: "Status", last: "Last calibrated", next: "Next due", interval: "Interval (d)", external: "External" }),
      rows, summary: [["Gauges", rows.length.toString()], ["Overdue", rows.filter((r) => r.status.startsWith("Overdue")).length.toString()]],
    };
  },
  async training(c) {
    const [{ data: sk }, { data: us }] = await Promise.all([
      c.supabase.from("skills").select("*").eq("company_id", c.companyId).order("name"),
      c.supabase.from("user_skills").select("user_id,skill_id,level,assessed_at,expires_at,notes").eq("company_id", c.companyId),
    ]);
    const map = new Map(((us ?? []) as UserSkill[]).map((u) => [`${u.user_id}:${u.skill_id}`, u]));
    const rows = c.members.flatMap((m) => ((sk ?? []) as Skill[]).filter((s) => isRequired(s, m.role) || map.has(`${m.id}:${s.id}`)).map((s) => {
      const u = map.get(`${m.id}:${s.id}`);
      const st = cellState(s, m.role, u);
      return { person: m.name, role: m.role, skill: s.name, level: `${u?.level ?? 0} · ${LEVELS[u?.level ?? 0].label}`, required: isRequired(s, m.role) ? s.required_level : null, state: { ok: "Meets", expiring: "Expiring", gap: "Gap", expired: "Expired", optional: "Optional" }[st], expires: u?.expires_at ?? null };
    }));
    return {
      columns: cols({ person: "Person", role: "Role", skill: "Skill", level: "Level", required: "Required", state: "State", expires: "Expires" }),
      rows, summary: [["Assessments", rows.length.toString()], ["Gaps", rows.filter((r) => r.state === "Gap" || r.state === "Expired").length.toString()]],
    };
  },
  async audits(c) {
    const [{ data }, { data: f }] = await Promise.all([
      c.supabase.from("audits").select("id,number,title,type,standard,scheduled_at,status,auditor_id,area").eq("company_id", c.companyId).gte("scheduled_at", c.from).lte("scheduled_at", c.to).order("scheduled_at"),
      c.supabase.from("audit_findings").select("audit_id,kind,status").eq("company_id", c.companyId),
    ]);
    const rows = (data ?? []).map((a) => {
      const fs = (f ?? []).filter((x) => x.audit_id === a.id);
      const n = (k: string) => fs.filter((x) => x.kind === k).length;
      return { number: a.number, title: a.title, type: A_TYPE[a.type as AuditType], standard: a.standard, date: a.scheduled_at, area: a.area, auditor: name(c, a.auditor_id), stage: aStage(a.status), major: n("major"), minor: n("minor"), ofi: n("ofi"), open: fs.filter((x) => x.status === "open").length };
    });
    return {
      columns: cols({ number: "Audit", title: "Title", type: "Type", standard: "Standard", date: "Date", area: "Area", auditor: "Lead auditor", stage: "Stage", major: "Major", minor: "Minor", ofi: "OFI", open: "Open findings" }),
      rows, summary: [["Audits", rows.length.toString()], ["Closed", rows.filter((r) => r.stage === "Closed").length.toString()], ["Major NCs", rows.reduce((s, r) => s + r.major, 0).toString()]],
    };
  },
};

export async function buildReport(key: ReportKey, ctx: Ctx): Promise<Report> {
  return { title: CATALOG[key].title, ...(await builders[key](ctx)) };
}
