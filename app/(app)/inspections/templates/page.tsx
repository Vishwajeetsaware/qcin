import type { Metadata } from "next";
import { TemplateBuilder } from "@/components/template-builder";
import type { Template } from "@/lib/inspection";
import { getTenant } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Checklists" };

export default async function Page({ searchParams }: { searchParams: Promise<{ use?: string }> }) {
  const { use } = await searchParams;
  const { supabase, companyId } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  const { data } = await supabase.from("checklist_templates").select("id,name,version,steps").eq("active", true).order("name");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl sm:text-5xl">Digital checklists</h1>
        <p className="mt-1 text-sm text-muted-foreground">Design guided inspections once. Run them anywhere — even offline.</p>
      </div>
      <TemplateBuilder companyId={companyId} templates={(data ?? []) as Template[]} use={use} />
    </div>
  );
}
