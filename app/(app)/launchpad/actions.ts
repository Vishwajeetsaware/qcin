"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTenant } from "@/lib/supabase/server";
import { templatesFor, toSteps } from "@/lib/template-library";

// One-click industry pack: copies every library template for that industry into the workspace (skips names that already exist)
export async function installPack(form: FormData) {
  const industry = String(form.get("industry"));
  const { supabase, companyId } = await getTenant();
  if (!companyId) redirect("/launchpad");
  const { data: existing } = await supabase.from("checklist_templates").select("name").eq("company_id", companyId);
  const have = new Set((existing ?? []).map((t) => t.name));
  const rows = templatesFor(industry).filter((t) => !have.has(t.name)).map((t) => ({ company_id: companyId, name: t.name, steps: toSteps(t) }));
  const { error } = rows.length ? await supabase.from("checklist_templates").insert(rows) : { error: null };
  revalidatePath("/launchpad");
  redirect(`/launchpad?${error ? `error=${encodeURIComponent(error.message)}` : `installed=${rows.length}`}`);
}
