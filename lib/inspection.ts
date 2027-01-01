import { createStore, del, entries, set, type UseStore } from "idb-keyval";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";

const num = z.number().nullable().optional();
export const stepSchema = z.object({
  id: z.string(),
  title: z.string().min(1, "Required"),
  instruction: z.string().optional(),
  type: z.enum(["check", "measure", "text", "photo", "scan"]),
  required: z.boolean(),
  characteristic: z.string().optional(),
  unit: z.string().optional(),
  lsl: num,
  usl: num,
  target: num,
});
export const templateSchema = z.object({ name: z.string().min(2, "Name your checklist"), steps: z.array(stepSchema).min(1, "Add at least one step") });
export type Step = z.infer<typeof stepSchema>;
export type Template = { id: string; name: string; version: number; steps: Step[] };
export type Answer = { value: string; files: File[]; note: string; gauge?: string };

export const STEP_TYPES = { check: "Pass / Fail", measure: "Measurement", text: "Note", photo: "Photo evidence", scan: "Barcode scan" } as const;

export const evaluate = (s: Step, a: Answer) => {
  if (s.type === "check") return a.value !== "fail";
  if (s.type === "measure" && a.value !== "") {
    const v = parseFloat(a.value);
    return !isNaN(v) && (s.lsl == null || v >= s.lsl) && (s.usl == null || v <= s.usl);
  }
  return true;
};

export const complete = (s: Step, a: Answer) => !s.required || (s.type === "photo" ? a.files.length > 0 : a.value.trim() !== "");

const step = (title: string, type: Step["type"], extra: Partial<Step> = {}): Step => ({ id: crypto.randomUUID(), title, type, required: true, ...extra });
export const presets = (): { name: string; steps: Step[] }[] => [
  {
    name: "Final inspection – machined part",
    steps: [
      step("Scan part serial", "scan"),
      step("Visual: no burrs, scratches or dents", "check", { instruction: "Inspect all faces under 1000 lux." }),
      step("Bore diameter", "measure", { characteristic: "Bore Ø (mm)", unit: "mm", lsl: 24.97, target: 25, usl: 25.03 }),
      step("Overall length", "measure", { characteristic: "Length (mm)", unit: "mm", lsl: 119.9, target: 120, usl: 120.1 }),
      step("Photo of part on fixture", "photo"),
      step("Remarks", "text", { required: false }),
    ],
  },
  {
    name: "Incoming material inspection",
    steps: [
      step("Scan supplier lot label", "scan"),
      step("CoA received and matches PO", "check"),
      step("Packaging undamaged", "check"),
      step("Photo of label & packaging", "photo"),
    ],
  },
];

// Offline outbox (IndexedDB) — every inspection is queued first, then synced
export type Queued = {
  id: string;
  kind?: "inspection" | "ncr"; // default inspection; "ncr" = Shop-floor Lite problem report
  lot_code?: string;
  record: Record<string, unknown> & { company_id: string };
  measurements: Record<string, unknown>[];
  files: { path: string; blob: Blob }[];
};

let store: UseStore | undefined;
const outbox = () => (store ??= createStore("qcin", "outbox"));
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const onOutboxChange = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const pendingCount = async () => (await entries(outbox())).length;
export const enqueue = async (q: Queued) => (await set(q.id, q, outbox()), emit());

let running: Promise<number> | null = null;
export const syncOutbox = () => (running ??= flush().finally(() => ((running = null), emit())));

async function flush() {
  const supabase = createClient();
  let synced = 0;
  for (const [key, q] of await entries<string, Queued>(outbox())) {
    for (const f of q.files) {
      const { error } = await supabase.storage.from("evidence").upload(f.path, f.blob, { upsert: true });
      if (error) throw error;
    }
    const lot_id = q.lot_code ? await resolveLot(q.record.company_id, q.lot_code) : null;
    // upsert by client-generated id → safe to retry after a partial sync
    const { error } = await supabase.from(q.kind === "ncr" ? "ncrs" : "inspections").upsert({ ...q.record, ...(lot_id ? { lot_id } : {}) });
    if (error) throw error;
    if (q.measurements.length) {
      const { error: e } = await supabase.from("measurements").insert(q.measurements);
      if (e) throw e;
    }
    await del(key, outbox());
    synced++;
  }
  return synced;
}

// Find a lot by code, creating it on first sight
export async function resolveLot(companyId: string, code: string): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase.from("lots").select("id").eq("company_id", companyId).eq("code", code).maybeSingle();
  if (data) return data.id;
  const { data: lot, error } = await supabase.from("lots").insert({ company_id: companyId, code }).select("id").single();
  if (error) throw error;
  return lot.id;
}
