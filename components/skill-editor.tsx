"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { ROLES, roleLabel } from "@/lib/documents";
import { createClient } from "@/lib/supabase/client";
import { LEVELS, type Skill } from "@/lib/training";
import { cn } from "@/lib/utils";

type Doc = { id: string; code: string; title: string };
const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";

export function SkillEditor({ companyId, documents, skill }: { companyId: string; documents: Doc[]; skill?: Skill }) {
  const router = useRouter();
  const [s, setS] = useState<Partial<Skill> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const roles = s?.required_roles ?? [];

  const done = (e: { message: string; code?: string } | null) => {
    setBusy(false);
    if (e) return setError(e.code === "23505" ? "A skill with this name already exists." : e.message);
    setS(null);
    router.refresh();
  };
  const save = async () => {
    if (!s?.name?.trim()) return setError("Skill name is required.");
    setBusy(true);
    const values = {
      name: s.name.trim(), category: s.category?.trim() || null, description: s.description?.trim() || null, required_roles: roles,
      required_level: s.required_level ?? 3, validity_months: s.validity_months ? Number(s.validity_months) : null, document_id: s.document_id || null,
    };
    const supabase = createClient();
    const { error } = s.id ? await supabase.from("skills").update(values).eq("id", s.id) : await supabase.from("skills").insert({ ...values, company_id: companyId });
    done(error);
  };

  return (
    <>
      {skill ? (
        <button onClick={() => (setError(""), setS(skill))} aria-label={`Edit ${skill.name}`} className="opacity-0 transition group-hover:opacity-100"><Pencil className="size-3" /></button>
      ) : <Button variant="outline" onClick={() => (setError(""), setS({ required_level: 3, required_roles: [] }))}><Plus />Add skill</Button>}
      <AnimatePresence>
        {s && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setS(null)}>
            <motion.div initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="glass w-full max-w-lg space-y-4 rounded-2xl p-6 text-left">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl">{s.id ? "Edit skill" : "New skill"}</h2>
                <Button variant="ghost" size="icon" onClick={() => setS(null)} aria-label="Close"><X /></Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5"><Label htmlFor="sk-name">Skill / competence</Label><Input id="sk-name" value={s.name ?? ""} onChange={(e) => setS({ ...s, name: e.target.value })} placeholder="CMM programming" /></div>
                <div className="space-y-1.5"><Label htmlFor="sk-cat">Category</Label><Input id="sk-cat" value={s.category ?? ""} onChange={(e) => setS({ ...s, category: e.target.value })} placeholder="Metrology" /></div>
                <div className="space-y-1.5"><Label htmlFor="sk-lvl">Required level</Label>
                  <select id="sk-lvl" className={sel} value={s.required_level} onChange={(e) => setS({ ...s, required_level: +e.target.value })}>
                    {LEVELS.slice(1).map((l) => <option key={l.n} value={l.n}>{l.n} · {l.label}</option>)}
                  </select></div>
                <div className="space-y-1.5"><Label htmlFor="sk-val">Requalify every (months)</Label><Input id="sk-val" type="number" min={1} value={s.validity_months ?? ""} onChange={(e) => setS({ ...s, validity_months: e.target.value ? +e.target.value : null })} placeholder="Never expires" /></div>
                <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="sk-doc">Linked SOP / work instruction</Label>
                  <select id="sk-doc" className={sel} value={s.document_id ?? ""} onChange={(e) => setS({ ...s, document_id: e.target.value })}>
                    <option value="">None</option>{documents.map((d) => <option key={d.id} value={d.id}>{d.code} · {d.title}</option>)}
                  </select></div>
              </div>
              <div className="space-y-1.5">
                <Label>Required for roles</Label>
                <div className="flex flex-wrap gap-1.5">
                  {ROLES.map((r) => (
                    <button type="button" key={r} onClick={() => setS({ ...s, required_roles: roles.includes(r) ? roles.filter((x) => x !== r) : [...roles, r] })}
                      className={cn("rounded-full border px-2.5 py-1 text-xs transition", roles.includes(r) ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted")}>{roleLabel(r)}</button>
                  ))}
                </div>
              </div>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <div className="flex gap-2">
                {s.id && <Button variant="ghost" className="text-destructive" disabled={busy} onClick={async () => { if (!confirm("Delete this skill and all its competence records?")) return; setBusy(true); done((await createClient().from("skills").delete().eq("id", s.id!)).error); }}><Trash2 />Delete</Button>}
                <Button className="flex-1" disabled={busy} onClick={save}>{busy && <Loader2 className="animate-spin" />}Save skill</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
