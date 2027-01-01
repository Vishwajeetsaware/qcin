import { GraduationCap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CompetencyMatrix, LevelPie } from "@/components/competency-matrix";
import { SkillEditor } from "@/components/skill-editor";
import { Card, CardTitle } from "@/components/ui/card";
import { APPROVERS } from "@/lib/documents";
import { getMembers, getTenant } from "@/lib/supabase/server";
import { CELL_TONE, coverage, LEVELS, type Skill, type UserSkill } from "@/lib/training";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Training & competency" };

export default async function Page() {
  const { supabase, companyId, role } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  const yearStart = `${new Date().getFullYear()}-01-01`;
  const [members, { data: sk }, { data: us }, { data: docs }, { data: hours }] = await Promise.all([
    getMembers(supabase, companyId),
    supabase.from("skills").select("*, documents(code,version)").eq("company_id", companyId).order("category").order("name"),
    supabase.from("user_skills").select("user_id,skill_id,level,assessed_at,expires_at,notes").eq("company_id", companyId),
    supabase.from("documents").select("id,code,title").eq("company_id", companyId).eq("status", "open").neq("kind", "coa").order("code"),
    supabase.from("training_records").select("hours").eq("company_id", companyId).gte("completed_at", yearStart),
  ]);
  const skills = (sk ?? []) as Skill[];
  const userSkills = (us ?? []) as UserSkill[];
  const linked = skills.filter((s) => s.document_id && s.documents);
  const { data: acks } = linked.length
    ? await supabase.from("acknowledgments").select("user_id,document_id,version").in("document_id", linked.map((s) => s.document_id!))
    : { data: [] };
  const current = new Map(linked.map((s) => [s.document_id!, s.documents!.version]));
  const acked = (acks ?? []).filter((a) => current.get(a.document_id) === a.version).map((a) => `${a.user_id}:${a.document_id}`);
  const map = new Map(userSkills.map((u) => [`${u.user_id}:${u.skill_id}`, u]));
  const cov = coverage(skills, members, map);
  const canEdit = !!role && APPROVERS.includes(role);
  const stats: [string, string | number, string?][] = [
    ["Competence coverage", `${cov.pct}%`, cov.pct >= 90 ? "text-accent" : cov.pct >= 70 ? "text-amber-500" : "text-destructive"],
    ["Open gaps", cov.gaps.length, cov.gaps.length ? "text-destructive" : undefined],
    ["Expiring in 30 days", cov.expiring, cov.expiring ? "text-amber-500" : undefined],
    ["Training hours this year", (hours ?? []).reduce((s, h) => s + Number(h.hours ?? 0), 0).toLocaleString()],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Training & competency</h1>
          <p className="mt-1 text-sm text-muted-foreground">Who can do what, to which level, until when — ISO 9001 clause 7.2 at a glance.</p>
        </div>
        {canEdit && <SkillEditor companyId={companyId} documents={docs ?? []} />}
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v, tone]) => <Card key={l}><CardTitle>{l}</CardTitle><p className={cn("mt-2 text-2xl font-semibold tabular-nums sm:text-3xl", tone)}>{v}</p></Card>)}
      </div>

      {skills.length === 0 ? (
        <Card className="py-16 text-center">
          <GraduationCap className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">Define the skills that matter</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Add skills, set the level each role needs and link the SOP behind it. The matrix fills itself in as you assess people.</p>
        </Card>
      ) : (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {LEVELS.map((l) => <span key={l.n} className="flex items-center gap-1.5"><LevelPie level={l.n} className="size-4" />{l.n} {l.label}</span>)}
            <span className="ml-auto flex gap-3">
              {(["ok", "expiring", "gap"] as const).map((k) => <span key={k} className={cn("rounded px-1.5 py-0.5 capitalize", CELL_TONE[k])}>{k === "ok" ? "Meets" : k}</span>)}
            </span>
          </div>
          <CompetencyMatrix companyId={companyId} skills={skills} members={members} userSkills={userSkills} acked={acked} canEdit={canEdit} documents={docs ?? []} />
          {!canEdit && <p className="text-xs text-muted-foreground">Only quality managers and admins can assess competence.</p>}
        </Card>
      )}

      {cov.gaps.length > 0 && (
        <Card className="space-y-3">
          <CardTitle>Training needs</CardTitle>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {cov.gaps.map(({ member, skill, state }) => (
              <li key={`${member.id}:${skill.id}`}>
                <Link href={`/training/${member.id}`} className="flex items-center gap-3 rounded-md border px-3 py-2 text-sm transition hover:bg-muted">
                  <LevelPie level={map.get(`${member.id}:${skill.id}`)?.level ?? 0} className={cn("size-4", state === "expired" ? "text-destructive" : "text-amber-500")} />
                  <span className="flex-1 truncate">{member.name} <span className="text-muted-foreground">→ {skill.name} L{skill.required_level}</span></span>
                  <span className="text-[11px] text-muted-foreground">{state === "expired" ? "requalify" : "train"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
