export type Skill = {
  id: string; name: string; category: string | null; description: string | null; required_roles: string[]; required_level: number;
  validity_months: number | null; document_id: string | null; documents?: { code: string; version: number } | null;
};
export type UserSkill = { user_id: string; skill_id: string; level: number; assessed_at: string; expires_at: string | null; notes: string | null };
export type TrainingRecord = {
  id: string; user_id: string; skill_id: string | null; title: string; kind: string; completed_at: string; hours: number | null;
  trainer: string | null; certificate_path: string | null; notes: string | null; skills?: { name: string } | null;
};
export type Member = { id: string; name: string; role: string };

export const LEVELS = [
  { n: 0, label: "Not trained" },
  { n: 1, label: "In training" },
  { n: 2, label: "Supervised" },
  { n: 3, label: "Competent" },
  { n: 4, label: "Expert / trainer" },
] as const;
export const T_KIND = { classroom: "Classroom", on_the_job: "On-the-job", e_learning: "E-learning", external: "External course", document: "Document study" } as const;

export type CellState = "ok" | "expiring" | "gap" | "expired" | "optional";
export const CELL_TONE: Record<CellState, string> = {
  ok: "text-accent bg-accent/10",
  expiring: "text-amber-500 bg-amber-500/10",
  gap: "text-destructive bg-destructive/10",
  expired: "text-destructive bg-destructive/15",
  optional: "text-muted-foreground",
};

export const isRequired = (s: Skill, role: string) => s.required_roles.includes(role);

export function cellState(s: Skill, role: string, us?: UserSkill): CellState {
  const level = us?.level ?? 0;
  const days = us?.expires_at ? (+new Date(us.expires_at) - Date.now()) / 864e5 : Infinity;
  if (level > 0 && days < 0) return "expired";
  if (isRequired(s, role) && level < s.required_level) return "gap";
  if (level >= s.required_level && days <= 30) return "expiring";
  return level >= s.required_level ? "ok" : "optional";
}

export const expiryFor = (s: Pick<Skill, "validity_months">, from = new Date()) => {
  if (!s.validity_months) return null;
  const d = new Date(from);
  d.setMonth(d.getMonth() + s.validity_months);
  return d.toISOString().slice(0, 10);
};

export function coverage(skills: Skill[], members: Member[], map: Map<string, UserSkill>) {
  let required = 0, met = 0, expiring = 0;
  const gaps: { member: Member; skill: Skill; state: CellState }[] = [];
  for (const m of members)
    for (const s of skills) {
      const st = cellState(s, m.role, map.get(`${m.id}:${s.id}`));
      if (st === "expiring") expiring++;
      if (!isRequired(s, m.role)) continue;
      required++;
      if (st === "ok" || st === "expiring") met++;
      else gaps.push({ member: m, skill: s, state: st });
    }
  return { required, met, pct: required ? Math.round((met / required) * 100) : 100, gaps, expiring };
}
