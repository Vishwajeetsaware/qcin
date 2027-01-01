import type { Metadata } from "next";
import { NcrForm } from "@/components/ncr-form";
import type { NcrInput } from "@/lib/ncr";
import { fieldsFor, getSettings } from "@/lib/settings";
import { getMembers, getTenant } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Raise NCR" };

type Failed = { title: string; value: string; unit?: string; pass: boolean };

export default async function Page({ searchParams }: { searchParams: Promise<{ inspection?: string; supplier?: string; lot?: string }> }) {
  const { inspection, supplier, lot } = await searchParams;
  const { supabase, companyId } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;

  const settings = await getSettings(supabase, companyId);
  const [members, c, s, i] = await Promise.all([
    getMembers(supabase, companyId),
    supabase.from("customers").select("id,name").order("name"),
    supabase.from("suppliers").select("id,name").order("name"),
    inspection
      ? supabase.from("inspections").select("id,results,defect_qty,checklist_templates(name),lots(code)").eq("id", inspection).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  let defaults: Partial<NcrInput> = { supplier_id: supplier, lot_code: lot };
  if (i.data) {
    const ins = i.data as unknown as { id: string; results: Failed[]; defect_qty: number; checklist_templates: { name: string } | null; lots: { code: string } | null };
    const failed = ins.results.filter((r) => !r.pass);
    defaults = {
      ...defaults,
      inspection_id: ins.id,
      title: `${failed[0]?.title ?? "Inspection failure"} – ${ins.checklist_templates?.name ?? "inspection"}`,
      description: ["Raised from failed inspection.", ...failed.map((r) => `• ${r.title}: ${r.value || "fail"}${r.unit ? ` ${r.unit}` : ""}`)].join("\n"),
      defect_code: failed[0]?.title,
      lot_code: ins.lots?.code,
      qty_affected: ins.defect_qty || null,
      severity: failed.length > 1 ? "high" : "medium",
    };
  }

  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl sm:text-5xl">Raise a non-conformance</h1>
        <p className="mt-1 text-sm text-muted-foreground">Capture it now — containment, root cause and CAPA follow in a guided workflow.</p>
      </div>
      <NcrForm companyId={companyId} members={members} customers={c.data ?? []} suppliers={s.data ?? []} defaults={defaults} customFields={fieldsFor(settings, "ncrs")} />
    </div>
  );
}
