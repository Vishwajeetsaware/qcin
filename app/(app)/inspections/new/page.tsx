import type { Metadata } from "next";
import { InspectionRunner } from "@/components/inspection-runner";
import type { Template } from "@/lib/inspection";
import { getTenant } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New inspection" };

export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string; lot?: string }> }) {
  const initial = await searchParams;
  const { supabase, user, companyId } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet. Ask your admin for an invite.</p>;
  const [t, p, l, g] = await Promise.all([
    supabase.from("checklist_templates").select("id,name,version,steps").eq("active", true).order("name"),
    supabase.from("plants").select("id,name").order("name"),
    supabase.from("lines").select("id,name,plant_id").order("name"),
    supabase.from("gauges").select("id,code,name,status,next_due").order("code"),
  ]);
  return <InspectionRunner companyId={companyId} userId={user.id} templates={(t.data ?? []) as Template[]} plants={p.data ?? []} lines={l.data ?? []} initial={initial} gauges={g.data ?? []} />;
}
