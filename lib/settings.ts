import type { SupabaseClient } from "@supabase/supabase-js";

export type FieldEntity = "ncrs" | "complaints" | "lots";
export type CustomField = { id: string; entity: FieldEntity; label: string; type: "text" | "number" | "date" | "select"; options: string[]; required: boolean };
export type CompanySettings = {
  company_id: string; escalation_days: number; ncr_require_containment: boolean; ncr_require_effectiveness: boolean;
  auto_ncr_on_failed_inspection: boolean; custom_fields: CustomField[];
};
export type CustomValues = Record<string, string>;

export const ENTITIES: Record<FieldEntity, string> = { ncrs: "NCRs", complaints: "Complaints", lots: "Lots / batches" };
export const FIELD_TYPES = { text: "Text", number: "Number", date: "Date", select: "Dropdown" } as const;
export const ROLE_INFO: [string, string][] = [
  ["company_admin", "Founder / owner: full control of settings, users, plan, approvals and all modules."],
  ["plant_manager", "Runs the plant: everything a Quality Manager and Customer Service can do, plus shop-floor oversight."],
  ["quality_manager", "Runs the QMS: approves documents, assesses competence, manages NCR/CAPA, audits and suppliers."],
  ["supervisor", "Shift / line lead: runs inspections, raises NCRs and supervises operators."],
  ["inspector", "Performs inspections, records calibrations and audit findings, raises NCRs."],
  ["operator", "Runs inspections and records traceability on the shop floor."],
  ["customer_service", "Handles complaints, RMAs, warranty and customer communication."],
  ["auditor", "Plans and conducts audits; read access everywhere else."],
  ["viewer", "Read-only access to dashboards and records."],
];

export const DEFAULT_SETTINGS = { escalation_days: 3, ncr_require_containment: true, ncr_require_effectiveness: true, auto_ncr_on_failed_inspection: false, custom_fields: [] };

export async function getSettings(supabase: Pick<SupabaseClient, "from">, companyId: string): Promise<CompanySettings> {
  const { data } = await supabase.from("company_settings").select("*").eq("company_id", companyId).maybeSingle();
  return { company_id: companyId, ...DEFAULT_SETTINGS, ...(data ?? {}) } as CompanySettings;
}

export const fieldsFor = (s: CompanySettings, entity: FieldEntity) => s.custom_fields.filter((f) => f.entity === entity);
export const missingRequired = (fields: CustomField[], values: CustomValues) => fields.filter((f) => f.required && !values[f.id]?.trim()).map((f) => f.label);
