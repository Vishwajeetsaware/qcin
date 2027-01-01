import { ArrowLeft, BookCheck, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LevelPie } from "@/components/competency-matrix";
import { CertLink } from "@/components/gauge-extras";
import { TrainingForm } from "@/components/training-form";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { appliesTo, APPROVERS, roleLabel, type Doc } from "@/lib/documents";
import { getMembers, getTenant } from "@/lib/supabase/server";
import { CELL_TONE, cellState, isRequired, LEVELS, T_KIND, type Skill, type TrainingRecord, type UserSkill } from "@/lib/training";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Training record" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, companyId, role } = await getTenant();
  if (!companyId) notFound();
  const members = await getMembers(supabase, companyId);
  const person = members.find((m) => m.id === id);
  if (!person) notFound();
  const [{ data: sk }, { data: us }, { data: tr }, { data: docs }, { data: acks }] = await Promise.all([
    supabase.from("skills").select("*").eq("company_id", companyId).order("name"),
    supabase.from("user_skills").select("user_id,skill_id,level,assessed_at,expires_at,notes").eq("user_id", id),
    supabase.from("training_records").select("*, skills(name)").eq("user_id", id).order("completed_at", { ascending: false }),
    supabase.from("documents").select("id,code,title,version,audience,status").eq("company_id", companyId).eq("status", "open").neq("kind", "coa").order("code"),
    supabase.from("acknowledgments").select("document_id,version,acknowledged_at").eq("user_id", id),
  ]);
  const skills = (sk ?? []) as Skill[];
  const mine = new Map(((us ?? []) as UserSkill[]).map((u) => [u.skill_id, u]));
  const relevant = skills.filter((s) => isRequired(s, person.role) || mine.has(s.id));
  const required = skills.filter((s) => isRequired(s, person.role));
  const met = required.filter((s) => ["ok", "expiring"].includes(cellState(s, person.role, mine.get(s.id)))).length;
  const records = (tr ?? []) as TrainingRecord[];
  const ackMap = new Map((acks ?? []).map((a) => [`${a.document_id}:${a.version}`, a.acknowledged_at as string]));
  const readList = ((docs ?? []) as Pick<Doc, "id" | "code" | "title" | "version" | "audience">[]).filter((d) => appliesTo(d, person.role));
  const hours = records.filter((r) => r.completed_at >= `${new Date().getFullYear()}-01-01`).reduce((s, r) => s + Number(r.hours ?? 0), 0);

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild><Link href="/training"><ArrowLeft />Competency matrix</Link></Button>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted-foreground">{roleLabel(person.role)}</p>
          <h1 className="text-4xl sm:text-5xl">{person.name}</h1>
        </div>
        <dl className="flex gap-8">
          <div><dt className="text-xs text-muted-foreground">Required skills met</dt><dd className="text-2xl font-semibold tabular-nums">{met} / {required.length}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Documents acknowledged</dt><dd className="text-2xl font-semibold tabular-nums">{readList.filter((d) => ackMap.has(`${d.id}:${d.version}`)).length} / {readList.length}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Hours this year</dt><dd className="text-2xl font-semibold tabular-nums">{hours}</dd></div>
        </dl>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <Card className="space-y-3">
            <CardTitle>Competencies</CardTitle>
            {relevant.length === 0 ? <p className="text-sm text-muted-foreground">No skills are required for this role yet.</p> : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {relevant.map((s) => {
                  const u = mine.get(s.id);
                  const st = cellState(s, person.role, u);
                  return (
                    <li key={s.id} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5", CELL_TONE[st])}>
                      <LevelPie level={u?.level ?? 0} className="size-6" />
                      <div className="min-w-0 flex-1 text-foreground">
                        <p className="truncate text-sm font-medium">{s.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {LEVELS[u?.level ?? 0].label}{isRequired(s, person.role) && ` · needs L${s.required_level}`}{u?.expires_at && ` · until ${new Date(u.expires_at).toLocaleDateString()}`}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="space-y-3">
            <CardTitle>Training history</CardTitle>
            {records.length === 0 ? <p className="text-sm text-muted-foreground">No training recorded yet.</p> : (
              <ol className="relative space-y-4 border-l pl-6">
                {records.map((r) => (
                  <li key={r.id} className="relative">
                    <span className="absolute -left-[31px] top-1 size-3 rounded-full bg-primary ring-4 ring-background" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{r.title}</span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px]">{T_KIND[r.kind as keyof typeof T_KIND]}</span>
                      {r.certificate_path && <CertLink path={r.certificate_path} />}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {[new Date(r.completed_at).toLocaleDateString(), r.hours && `${r.hours} h`, r.trainer && `by ${r.trainer}`, r.skills?.name && `→ ${r.skills.name}`].filter(Boolean).join(" · ")}
                    </p>
                    {r.notes && <p className="text-xs text-muted-foreground">{r.notes}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card className="space-y-3">
            <CardTitle className="flex items-center gap-2"><BookCheck className="size-4" />Required reading</CardTitle>
            {readList.length === 0 ? <p className="text-sm text-muted-foreground">No effective documents apply to this role.</p> : (
              <ul className="space-y-1">
                {readList.map((d) => {
                  const at = ackMap.get(`${d.id}:${d.version}`);
                  return (
                    <li key={d.id}>
                      <Link href={`/documents/${d.id}`} className="flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition hover:bg-muted">
                        <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", at ? "bg-accent text-white" : "border border-dashed border-amber-500")}>{at && <Check className="size-3" />}</span>
                        <span className="w-20 shrink-0 font-mono text-xs">{d.code}</span><span className="flex-1 truncate">{d.title}</span>
                        <span className="text-xs text-muted-foreground">{at ? new Date(at).toLocaleDateString() : `Rev ${d.version} pending`}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
        {role && APPROVERS.includes(role) && <TrainingForm companyId={companyId} userId={id} skills={skills} />}
      </div>
    </div>
  );
}
