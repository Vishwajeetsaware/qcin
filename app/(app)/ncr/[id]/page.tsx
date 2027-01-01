import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NcrWorkspace } from "@/components/ncr-workspace";
import type { Action, Ncr } from "@/lib/ncr";
import { fieldsFor, getSettings } from "@/lib/settings";
import { getMembers, getTenant } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "NCR" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, companyId } = await getTenant();
  const [{ data: ncr }, { data: actions }, members] = await Promise.all([
    supabase.from("ncrs").select("*, lots(code), customers(name), suppliers(name), companies(name)").eq("id", id).maybeSingle(),
    supabase.from("capa_actions").select("*").eq("ncr_id", id).order("created_at"),
    companyId ? getMembers(supabase, companyId) : Promise.resolve([]),
  ]);
  if (!ncr) notFound();
  const settings = await getSettings(supabase, ncr.company_id);
  // Photos / voice notes attached from Shop-floor Lite
  const files: string[] = ncr.evidence ?? [];
  const { data: signed } = files.length ? await supabase.storage.from("evidence").createSignedUrls(files, 3600) : { data: [] };
  const workspace = <NcrWorkspace ncr={ncr as Ncr} actions={(actions ?? []) as Action[]} members={members} rules={{ containment: settings.ncr_require_containment, effectiveness: settings.ncr_require_effectiveness }} customFields={fieldsFor(settings, "ncrs")} />;
  if (!signed?.length) return workspace;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border p-3">
        <span className="text-xs text-muted-foreground">Shop-floor evidence:</span>
        {signed.map((f) => f.signedUrl && (/voice-note-/.test(f.path ?? "")
          ? <audio key={f.path} src={f.signedUrl} controls className="h-10" aria-label="Voice note" />
          : <a key={f.path} href={f.signedUrl} target="_blank" rel="noreferrer"><img src={f.signedUrl} alt="NCR evidence" className="size-20 rounded-md border object-cover" /></a>))}
      </div>
      {workspace}
    </div>
  );
}
