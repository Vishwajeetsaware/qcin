"use client";
import { Copy, Factory, Loader2, Plus, Save, Trash2, UserPlus } from "lucide-react";
import { PushToggle } from "@/components/push-toggle";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { ROLES, roleLabel } from "@/lib/documents";
import { ENTITIES, FIELD_TYPES, ROLE_INFO, type CompanySettings, type CustomField, type FieldEntity } from "@/lib/settings";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Res = PromiseLike<{ error: { message: string } | null }>;
const sel = "h-10 rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";

function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (p: Res | (() => Promise<string | void>), ok = "Saved") => {
    setBusy(true);
    setMsg(null);
    try {
      const r = typeof p === "function" ? await p() : await p;
      if (r && typeof r === "object" && r.error) throw new Error(r.error.message);
      setMsg({ ok: true, text: typeof r === "string" ? r : ok });
      router.refresh();
      return true;
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const note = msg && <p className={cn("rounded-md px-3 py-2 text-sm", msg.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive")}>{msg.text}</p>;
  return { busy, run, note };
}

function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string; disabled?: boolean }) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-lg border p-4">
      <span><span className="block text-sm font-medium">{label}</span><span className="text-xs text-muted-foreground">{hint}</span></span>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50", checked ? "bg-primary" : "bg-muted-foreground/30")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", checked ? "left-5.5" : "left-0.5")} />
      </button>
    </label>
  );
}

export function CompanyPanel({ companyId, name, settings, canEdit }: { companyId: string; name: string; settings: CompanySettings; canEdit: boolean }) {
  const { busy, run, note } = useRun();
  const [company, setCompany] = useState(name);
  const [s, setS] = useState(settings);
  const supabase = createClient();
  const save = () => run(async () => {
    const [a, b] = await Promise.all([
      supabase.from("companies").update({ name: company.trim() }).eq("id", companyId),
      supabase.from("company_settings").update({
        escalation_days: s.escalation_days, ncr_require_containment: s.ncr_require_containment, ncr_require_effectiveness: s.ncr_require_effectiveness,
        auto_ncr_on_failed_inspection: s.auto_ncr_on_failed_inspection, updated_at: new Date().toISOString(),
      }).eq("company_id", companyId),
    ]);
    if (a.error || b.error) throw new Error((a.error ?? b.error)!.message);
  }, "Company settings saved");

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <CardTitle>Company</CardTitle>
        <div className="max-w-md space-y-1.5"><Label htmlFor="cname">Company name</Label><Input id="cname" value={company} disabled={!canEdit} onChange={(e) => setCompany(e.target.value)} /></div>
      </Card>
      <Card className="space-y-3">
        <CardTitle>Workflows</CardTitle>
        <Toggle disabled={!canEdit} checked={s.auto_ncr_on_failed_inspection} onChange={(v) => setS({ ...s, auto_ncr_on_failed_inspection: v })}
          label="Auto-raise NCR on failed inspection" hint="Every failed inspection immediately opens an NCR linked to the lot and inspection." />
        <Toggle disabled={!canEdit} checked={s.ncr_require_containment} onChange={(v) => setS({ ...s, ncr_require_containment: v })}
          label="Require containment before investigation" hint="An NCR can't leave Containment without a containment action or disposition." />
        <Toggle disabled={!canEdit} checked={s.ncr_require_effectiveness} onChange={(v) => setS({ ...s, ncr_require_effectiveness: v })}
          label="Require effectiveness verification to close" hint="Every corrective and preventive action must be verified effective before closure." />
        <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
          <span><span className="block text-sm font-medium">Escalate overdue NCRs after</span><span className="text-xs text-muted-foreground">Quality managers and admins are notified when an NCR is this many days past due.</span></span>
          <div className="flex items-center gap-2"><Input type="number" min={0} className="h-10 w-20" disabled={!canEdit} value={s.escalation_days} onChange={(e) => setS({ ...s, escalation_days: Math.max(0, +e.target.value) })} /><span className="text-sm text-muted-foreground">days</span></div>
        </div>
      </Card>
      {note}
      {canEdit && <Button disabled={busy} onClick={save}>{busy ? <Loader2 className="animate-spin" /> : <Save />}Save changes</Button>}
    </div>
  );
}

type Plant = { id: string; name: string; code: string | null; timezone: string | null };
export function PlantsPanel({ companyId, plants, lines, canEdit }: { companyId: string; plants: Plant[]; lines: { id: string; name: string; plant_id: string }[]; canEdit: boolean }) {
  const { busy, run, note } = useRun();
  const [plant, setPlant] = useState({ name: "", code: "" });
  const [line, setLine] = useState<Record<string, string>>({});
  const supabase = createClient();

  return (
    <div className="space-y-4">
      {plants.map((p) => (
        <Card key={p.id} className="space-y-3">
          <div className="flex items-center gap-3">
            <Factory className="size-5 text-primary" />
            <div className="flex-1"><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{[p.code, p.timezone].filter(Boolean).join(" · ")}</p></div>
            {canEdit && <Button variant="ghost" size="icon" disabled={busy} aria-label="Delete plant" onClick={() => confirm(`Delete ${p.name} and its lines?`) && run(supabase.from("plants").delete().eq("id", p.id), "Plant deleted")}><Trash2 /></Button>}
          </div>
          <div className="flex flex-wrap gap-2">
            {lines.filter((l) => l.plant_id === p.id).map((l) => (
              <span key={l.id} className="flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm">
                {l.name}{canEdit && <button aria-label={`Delete ${l.name}`} onClick={() => run(supabase.from("lines").delete().eq("id", l.id), "Line deleted")} className="text-muted-foreground hover:text-destructive"><Trash2 className="size-3" /></button>}
              </span>
            ))}
            {canEdit && (
              <form className="flex gap-1.5" onSubmit={async (e) => { e.preventDefault(); if (line[p.id]?.trim() && await run(supabase.from("lines").insert({ company_id: companyId, plant_id: p.id, name: line[p.id].trim() }), "Line added")) setLine({ ...line, [p.id]: "" }); }}>
                <Input className="h-8 w-40 text-sm" placeholder="New line / cell" value={line[p.id] ?? ""} onChange={(e) => setLine({ ...line, [p.id]: e.target.value })} />
                <Button size="sm" variant="outline" disabled={busy}><Plus /></Button>
              </form>
            )}
          </div>
        </Card>
      ))}
      {canEdit && (
        <Card className="flex flex-wrap items-end gap-2">
          <div className="space-y-1.5"><Label htmlFor="pname">New plant / site</Label><Input id="pname" className="h-10 w-64" value={plant.name} onChange={(e) => setPlant({ ...plant, name: e.target.value })} placeholder="Pune Plant" /></div>
          <div className="space-y-1.5"><Label htmlFor="pcode">Code</Label><Input id="pcode" className="h-10 w-28 font-mono" value={plant.code} onChange={(e) => setPlant({ ...plant, code: e.target.value })} placeholder="PUN" /></div>
          <Button disabled={busy || !plant.name.trim()} onClick={async () => (await run(supabase.from("plants").insert({ company_id: companyId, name: plant.name.trim(), code: plant.code || null, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }), "Plant added")) && setPlant({ name: "", code: "" })}>
            <Plus />Add plant
          </Button>
        </Card>
      )}
      {note}
    </div>
  );
}

type MemberRow = { user_id: string; role: string; full_name: string | null; email: string; is_owner?: boolean };
const MAIL_NOTE = { sent: "An invitation email has been sent.", failed: "The invitation email could not be sent — share the sign-up link instead.", disabled: "Email isn't configured yet — share the sign-up link instead." } as Record<string, string>;
export function UsersPanel({ companyId, members, invitations, me, canEdit, isOwner }: { companyId: string; members: MemberRow[]; invitations: { id: string; email: string; role: string }[]; me: string; canEdit: boolean; isOwner: boolean }) {
  const { busy, run, note } = useRun();
  const [invite, setInvite] = useState({ email: "", role: "inspector" });
  const supabase = createClient();
  const link = typeof window !== "undefined" ? `${location.origin}/signup` : "/signup";
  const roles = ROLES.filter((r) => isOwner || r !== "company_admin"); // only the owner can grant Company Admin

  return (
    <div className="space-y-4">
      <Card className="divide-y p-0">
        {members.map((m) => (
          <div key={m.user_id} className="flex flex-wrap items-center gap-3 px-5 py-3">
            <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-blue-500 text-sm font-semibold text-white">{(m.full_name || m.email).slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0 flex-1"><p className="truncate font-medium">{m.full_name || m.email.split("@")[0]}{m.user_id === me && <span className="text-xs text-muted-foreground"> (you)</span>}{m.is_owner && <span className="ml-2 rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-medium text-primary">Owner</span>}</p><p className="truncate text-xs text-muted-foreground">{m.email}</p></div>
            <select className={sel} value={m.role} disabled={!canEdit || m.user_id === me || m.is_owner || (!isOwner && m.role === "company_admin") || busy}
              onChange={(e) => run(supabase.from("memberships").update({ role: e.target.value }).eq("company_id", companyId).eq("user_id", m.user_id), "Role updated")}>
              {(roles.includes(m.role as (typeof ROLES)[number]) ? roles : ROLES).map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
            </select>
            {canEdit && m.user_id !== me && !m.is_owner && (isOwner || m.role !== "company_admin") && (
              <Button variant="ghost" size="icon" disabled={busy} aria-label="Remove user" onClick={() => confirm(`Remove ${m.email} from this workspace?`) && run(supabase.from("memberships").delete().eq("company_id", companyId).eq("user_id", m.user_id), "User removed")}><Trash2 /></Button>
            )}
          </div>
        ))}
      </Card>

      {canEdit && (
        <Card className="space-y-3">
          <CardTitle className="flex items-center gap-2"><UserPlus className="size-4" />Invite a colleague</CardTitle>
          <form className="flex flex-wrap gap-2" onSubmit={async (e) => {
            e.preventDefault();
            if (await run(async () => {
              const res = await fetch("/api/invite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(invite) });
              const data = (await res.json().catch(() => ({}))) as { result?: string; mail?: string; error?: string; code?: string | null };
              if (!res.ok) throw new Error(data.error || "Invitation failed");
              const mail = MAIL_NOTE[data.mail ?? "disabled"];
              return data.result === "added" ? `${invite.email} already had an account and has been added. ${mail}` : `Invitation saved — ${invite.email} joins automatically after signing up with this email (link: ${link})${data.code ? `, invite code: ${data.code}` : ""}. ${mail}`;
            })) setInvite({ ...invite, email: "" });
          }}>
            <Input type="email" required className="h-10 min-w-64 flex-1" placeholder="colleague@company.com" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
            <select className={sel} value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>{roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}</select>
            <Button disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <UserPlus />}Invite</Button>
          </form>
          {invitations.length > 0 && (
            <ul className="space-y-1 border-t pt-3">
              <li className="flex items-center justify-between text-xs text-muted-foreground">Pending invitations
                <button className="flex items-center gap-1 text-primary hover:underline" onClick={() => navigator.clipboard.writeText(link)}><Copy className="size-3" />Copy sign-up link</button></li>
              {invitations.map((i) => (
                <li key={i.id} className="flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate">{i.email}</span><span className="text-xs text-muted-foreground">{roleLabel(i.role)}</span>
                  <button aria-label="Revoke invitation" onClick={() => run(supabase.from("invitations").delete().eq("id", i.id), "Invitation revoked")} className="text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      {note}
      <Card className="space-y-3">
        <CardTitle>Roles & permissions</CardTitle>
        <ul className="divide-y">
          {ROLE_INFO.map(([r, d]) => <li key={r} className="grid gap-1 py-2.5 sm:grid-cols-[11rem_1fr]"><span className="text-sm font-medium">{roleLabel(r)}</span><span className="text-sm text-muted-foreground">{d}</span></li>)}
        </ul>
      </Card>
    </div>
  );
}

export function FieldsPanel({ settings, canEdit }: { settings: CompanySettings; canEdit: boolean }) {
  const { busy, run, note } = useRun();
  const [draft, setDraft] = useState({ entity: "ncrs" as FieldEntity, label: "", type: "text" as CustomField["type"], options: "", required: false });
  const save = (fields: CustomField[]) => run(createClient().from("company_settings").update({ custom_fields: fields, updated_at: new Date().toISOString() }).eq("company_id", settings.company_id), "Custom fields saved");

  return (
    <div className="space-y-4">
      {(Object.keys(ENTITIES) as FieldEntity[]).map((e) => {
        const list = settings.custom_fields.filter((f) => f.entity === e);
        return (
          <Card key={e} className="space-y-3">
            <CardTitle>{ENTITIES[e]} <span className="opacity-60">({list.length})</span></CardTitle>
            {list.length === 0 ? <p className="text-xs text-muted-foreground">No custom fields — add one below to capture what matters to your business.</p> : (
              <ul className="divide-y">
                {list.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 py-2 text-sm">
                    <span className="flex-1 font-medium">{f.label}{f.required && <span className="text-destructive"> *</span>}</span>
                    <span className="text-xs text-muted-foreground">{FIELD_TYPES[f.type]}{f.type === "select" && `: ${f.options.join(", ")}`}</span>
                    {canEdit && <button aria-label="Remove field" disabled={busy} onClick={() => save(settings.custom_fields.filter((x) => x.id !== f.id))} className="text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
      {canEdit && (
        <Card className="space-y-3">
          <CardTitle>Add custom field</CardTitle>
          <div className="flex flex-wrap gap-2">
            <select className={sel} value={draft.entity} onChange={(e) => setDraft({ ...draft, entity: e.target.value as FieldEntity })}>{Object.entries(ENTITIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <Input className="h-10 min-w-48 flex-1" placeholder="Label, e.g. Part number" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
            <select className={sel} value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as CustomField["type"] })}>{Object.entries(FIELD_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </div>
          {draft.type === "select" && <Input className="h-10" placeholder="Options, comma separated" value={draft.options} onChange={(e) => setDraft({ ...draft, options: e.target.value })} />}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.required} onChange={(e) => setDraft({ ...draft, required: e.target.checked })} className="accent-teal-500" />Required</label>
            <Button disabled={busy || !draft.label.trim() || (draft.type === "select" && !draft.options.trim())}
              onClick={async () => (await save([...settings.custom_fields, { id: crypto.randomUUID().slice(0, 8), entity: draft.entity, label: draft.label.trim(), type: draft.type, required: draft.required, options: draft.options.split(",").map((o) => o.trim()).filter(Boolean) }])) && setDraft({ ...draft, label: "", options: "" })}>
              <Plus />Add field
            </Button>
          </div>
        </Card>
      )}
      {note}
    </div>
  );
}

export function PreferencesPanel({ userId, fullName, emailNotifications, digest: digest0 = "weekly" }: { userId: string; fullName: string; emailNotifications: boolean; digest?: string }) {
  const [digest, setDigest] = useState(digest0);
  const { busy, run, note } = useRun();
  const [name, setName] = useState(fullName);
  const [email, setEmail] = useState(emailNotifications);
  const supabase = createClient();
  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <CardTitle>Profile</CardTitle>
        <div className="max-w-md space-y-1.5"><Label htmlFor="fname">Full name</Label><Input id="fname" value={name} onChange={(e) => setName(e.target.value)} /></div>
      </Card>
      <Card className="space-y-3">
        <CardTitle>Notifications</CardTitle>
        <PushToggle />
        <Toggle checked={email} onChange={setEmail} label="Email me notifications" hint="Assignments, overdue items, SLA breaches and escalations — in addition to the in-app bell." />
        <div className="max-w-xs space-y-1.5">
          <Label htmlFor="digest">Quality digest email</Label>
          <select id="digest" className={sel} value={digest} onChange={(e) => setDigest(e.target.value)}>
            <option value="daily">Daily (8 AM)</option><option value="weekly">Weekly (Monday 8 AM)</option><option value="off">Off</option>
          </select>
          <p className="text-xs text-muted-foreground">FPY, new / overdue NCRs, complaints past SLA and calibration due.</p>
        </div>
      </Card>
      {note}
      <Button disabled={busy} onClick={() => run(async () => {
        const [a, b] = await Promise.all([
          supabase.from("profiles").update({ full_name: name.trim() || null, email_notifications: email, digest }).eq("id", userId),
          supabase.auth.updateUser({ data: { full_name: name.trim() } }),
        ]);
        if (a.error || b.error) throw new Error((a.error ?? b.error)!.message);
      }, "Preferences saved")}>{busy ? <Loader2 className="animate-spin" /> : <Save />}Save preferences</Button>
    </div>
  );
}
