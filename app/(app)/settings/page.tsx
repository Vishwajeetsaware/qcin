import type { Metadata } from "next";
import Link from "next/link";
import { CompanyPanel, FieldsPanel, PlantsPanel, PreferencesPanel, UsersPanel } from "@/components/settings-panels";
import { IntegrationsPanel } from "@/components/integrations-panel";
import { getSettings } from "@/lib/settings";
import { getTenant } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };

const TABS = [["company", "Company & workflows"], ["plants", "Plants & lines"], ["users", "Users & roles"], ["fields", "Custom fields"], ["integrations", "Integrations & alerts"], ["preferences", "My preferences"]] as const;
type Tab = (typeof TABS)[number][0];

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { supabase, user, companyId, role } = await getTenant();
  const requested = (await searchParams).tab as Tab;
  const tab: Tab = companyId && TABS.some(([k]) => k === requested) ? requested : companyId ? "company" : "preferences";
  const canEdit = role === "company_admin";

  let panel: React.ReactNode = null;
  if (tab === "preferences") {
    const { data: p } = await supabase.from("profiles").select("full_name,email_notifications,digest").eq("id", user.id).maybeSingle();
    panel = <PreferencesPanel userId={user.id} fullName={p?.full_name ?? (user.user_metadata.full_name as string) ?? ""} emailNotifications={p?.email_notifications ?? true} digest={p?.digest ?? "weekly"} />;
  } else if (companyId && tab === "company") {
    const [{ data: c }, settings] = await Promise.all([supabase.from("companies").select("name").eq("id", companyId).single(), getSettings(supabase, companyId)]);
    panel = <CompanyPanel companyId={companyId} name={c?.name ?? ""} settings={settings} canEdit={canEdit} />;
  } else if (companyId && tab === "plants") {
    const [{ data: plants }, { data: lines }] = await Promise.all([
      supabase.from("plants").select("id,name,code,timezone").eq("company_id", companyId).order("name"),
      supabase.from("lines").select("id,name,plant_id").eq("company_id", companyId).order("name"),
    ]);
    panel = <PlantsPanel companyId={companyId} plants={plants ?? []} lines={lines ?? []} canEdit={canEdit} />;
  } else if (companyId && tab === "users") {
    const [{ data: members }, { data: invites }, { data: owner }] = await Promise.all([
      supabase.rpc("company_members", { cid: companyId }),
      supabase.from("invitations").select("id,email,role").eq("company_id", companyId).is("accepted_at", null).order("created_at"),
      supabase.rpc("is_owner", { cid: companyId }),
    ]);
    panel = <UsersPanel companyId={companyId} members={members ?? []} invitations={invites ?? []} me={user.id} canEdit={canEdit} isOwner={owner === true} />;
  } else if (companyId && tab === "integrations") {
    const { data } = await supabase.from("integrations").select("telegram_chat_id,whatsapp_phone,whatsapp_apikey,zapier_url,sheets_url,webhook_url,alert_events").eq("company_id", companyId).maybeSingle();
    panel = <IntegrationsPanel companyId={companyId} initial={data} canEdit={canEdit} />;
  } else if (companyId && tab === "fields") {
    panel = <FieldsPanel settings={await getSettings(supabase, companyId)} canEdit={canEdit} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl sm:text-5xl">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">{canEdit ? "Configure your workspace, people and workflows." : "Only company admins can change workspace settings."}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Settings sections">
          {TABS.filter(([k]) => companyId || k === "preferences").map(([k, l]) => (
            <Link key={k} href={`/settings?tab=${k}`} className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-sm transition", tab === k ? "glass font-medium text-primary ring-1 ring-primary/30" : "text-muted-foreground hover:bg-muted")}>{l}</Link>
          ))}
        </nav>
        <div className="min-w-0 max-w-3xl">{panel}</div>
      </div>
    </div>
  );
}
