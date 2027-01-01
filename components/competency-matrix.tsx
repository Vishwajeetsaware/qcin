"use client";
import { AnimatePresence, motion } from "framer-motion";
import { BookCheck, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SkillEditor } from "@/components/skill-editor";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { roleLabel } from "@/lib/documents";
import { createClient } from "@/lib/supabase/client";
import { CELL_TONE, cellState, expiryFor, isRequired, LEVELS, type Member, type Skill, type UserSkill } from "@/lib/training";
import { cn } from "@/lib/utils";

export function LevelPie({ level, className }: { level: number; className?: string }) {
  const a = (level / 4) * 2 * Math.PI;
  const [x, y] = [8 + 6 * Math.sin(a), 8 - 6 * Math.cos(a)];
  return (
    <svg viewBox="0 0 16 16" className={cn("size-5", className)} aria-label={LEVELS[level].label}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      {level === 4 ? <circle cx="8" cy="8" r="6" fill="currentColor" /> : level > 0 && <path d={`M8,8 L8,2 A6,6 0 ${level > 2 ? 1 : 0},1 ${x},${y} Z`} fill="currentColor" />}
    </svg>
  );
}

type Props = {
  companyId: string; skills: Skill[]; members: Member[]; userSkills: UserSkill[]; acked: string[]; canEdit: boolean;
  documents: { id: string; code: string; title: string }[];
};

export function CompetencyMatrix({ companyId, skills, members, userSkills, acked, canEdit, documents }: Props) {
  const router = useRouter();
  const map = new Map(userSkills.map((u) => [`${u.user_id}:${u.skill_id}`, u]));
  const ack = new Set(acked);
  const [edit, setEdit] = useState<{ m: Member; s: Skill; level: number; expires_at: string; notes: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const open = (m: Member, s: Skill) => {
    if (!canEdit) return;
    const u = map.get(`${m.id}:${s.id}`);
    setError("");
    setEdit({ m, s, level: u?.level ?? 0, expires_at: u?.expires_at ?? "", notes: u?.notes ?? "" });
  };
  const save = async () => {
    if (!edit) return;
    setBusy(true);
    const { error } = await createClient().from("user_skills").upsert({
      company_id: companyId, user_id: edit.m.id, skill_id: edit.s.id, level: edit.level, notes: edit.notes || null,
      expires_at: edit.level ? edit.expires_at || null : null, assessed_at: new Date().toISOString(),
    }, { onConflict: "user_id,skill_id" });
    setBusy(false);
    if (error) return setError(error.message);
    setEdit(null);
    router.refresh();
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-52 bg-background/80 p-3 text-left text-xs font-medium text-muted-foreground backdrop-blur">Person</th>
              {skills.map((s) => (
                <th key={s.id} className="group min-w-24 p-2 align-bottom">
                  <div className="flex flex-col items-center gap-1">
                    {s.category && <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.category}</span>}
                    <span className="flex items-center gap-1 text-xs font-medium">{s.name}{canEdit && <SkillEditor companyId={companyId} documents={documents} skill={s} />}</span>
                    <span className="text-[10px] text-muted-foreground">req. L{s.required_level}{s.validity_months && ` · ${s.validity_months}m`}{s.documents && ` · ${s.documents.code}`}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="group/row">
                <td className="sticky left-0 z-10 border-t bg-background/80 p-3 backdrop-blur">
                  <Link href={`/training/${m.id}`} className="block hover:text-primary">
                    <p className="truncate font-medium">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{roleLabel(m.role)}</p>
                  </Link>
                </td>
                {skills.map((s) => {
                  const u = map.get(`${m.id}:${s.id}`);
                  const st = cellState(s, m.role, u);
                  const needsRead = s.document_id && s.documents && isRequired(s, m.role) && !ack.has(`${m.id}:${s.document_id}`);
                  return (
                    <td key={s.id} className="border-t p-1 text-center">
                      <motion.button whileHover={canEdit ? { scale: 1.08 } : undefined} onClick={() => open(m, s)} disabled={!canEdit}
                        title={`${LEVELS[u?.level ?? 0].label}${u?.expires_at ? ` · expires ${new Date(u.expires_at).toLocaleDateString()}` : ""}${needsRead ? ` · ${s.documents!.code} not yet acknowledged` : ""}`}
                        className={cn("relative mx-auto grid size-11 place-items-center rounded-lg transition", CELL_TONE[st], !isRequired(s, m.role) && !u?.level && "opacity-40")}>
                        <LevelPie level={u?.level ?? 0} />
                        {needsRead && <BookCheck className="absolute -right-1 -top-1 size-3.5 rounded-full bg-background text-amber-500" />}
                      </motion.button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {edit && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEdit(null)}>
            <motion.div initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="glass w-full max-w-md space-y-4 rounded-2xl p-6">
              <div className="flex items-start justify-between">
                <div><h2 className="text-2xl">{edit.s.name}</h2><p className="text-sm text-muted-foreground">{edit.m.name} · requires level {isRequired(edit.s, edit.m.role) ? edit.s.required_level : "— (optional)"}</p></div>
                <Button variant="ghost" size="icon" onClick={() => setEdit(null)} aria-label="Close"><X /></Button>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {LEVELS.map((l) => (
                  <button key={l.n} onClick={() => setEdit({ ...edit, level: l.n, expires_at: l.n && !edit.expires_at ? expiryFor(edit.s) ?? "" : edit.expires_at })}
                    className={cn("flex flex-col items-center gap-1 rounded-lg border p-2 text-[10px] transition", edit.level === l.n ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted")}>
                    <LevelPie level={l.n} className="size-6" />{l.label}
                  </button>
                ))}
              </div>
              {edit.level > 0 && <div className="space-y-1.5"><Label htmlFor="exp">Valid until</Label><Input id="exp" type="date" value={edit.expires_at} onChange={(e) => setEdit({ ...edit, expires_at: e.target.value })} /></div>}
              <div className="space-y-1.5"><Label htmlFor="cn">Assessment notes</Label><Input id="cn" value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} placeholder="Observed performing task unsupervised on line 3" /></div>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button className="w-full" disabled={busy} onClick={save}>{busy && <Loader2 className="animate-spin" />}Save assessment</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
