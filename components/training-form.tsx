"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { GraduationCap, Loader2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { expiryFor, LEVELS, T_KIND, type Skill } from "@/lib/training";
import { cn } from "@/lib/utils";

const schema = z.object({
  title: z.string().trim().min(3, "What was the training?"),
  kind: z.enum(["classroom", "on_the_job", "e_learning", "external", "document"]),
  skill_id: z.string().optional(),
  completed_at: z.string().min(1),
  hours: z.number().nullable().optional(),
  trainer: z.string().optional(),
  level: z.string().optional(),
  notes: z.string().optional(),
});
type Values = z.infer<typeof schema>;
const sel = "h-10 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";

export function TrainingForm({ companyId, userId, skills }: { companyId: string; userId: string; skills: Skill[] }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const { register, handleSubmit, watch, reset, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { kind: "on_the_job", completed_at: new Date().toISOString().slice(0, 10) },
  });
  const skillId = watch("skill_id");

  const onSubmit = async ({ level, ...v }: Values) => {
    setError("");
    const supabase = createClient();
    let certificate_path: string | null = null;
    if (file) {
      certificate_path = `${companyId}/training/${userId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("documents").upload(certificate_path, file);
      if (error) return setError(error.message);
    }
    const { error } = await supabase.from("training_records").insert({
      ...v, company_id: companyId, user_id: userId, skill_id: v.skill_id || null, hours: v.hours ?? null, trainer: v.trainer || null, notes: v.notes || null, certificate_path,
    });
    if (error) return setError(error.message);
    const skill = skills.find((s) => s.id === v.skill_id);
    if (skill && level) {
      const { error: e2 } = await supabase.from("user_skills").upsert({
        company_id: companyId, user_id: userId, skill_id: skill.id, level: +level, assessed_at: new Date().toISOString(),
        expires_at: expiryFor(skill, new Date(v.completed_at)), notes: `Updated from training: ${v.title}`,
      }, { onConflict: "user_id,skill_id" });
      if (e2) return setError(e2.message);
    }
    reset();
    setFile(null);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card className="space-y-3">
        <CardTitle className="flex items-center gap-2"><GraduationCap className="size-4" />Record training</CardTitle>
        <Input className="h-10" {...register("title")} placeholder="e.g. CMM operation basics" />
        {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        <div className="grid grid-cols-2 gap-2">
          <select className={sel} {...register("kind")}>{Object.entries(T_KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <Input className="h-10" type="date" {...register("completed_at")} />
          <Input className="h-10" type="number" step="0.5" placeholder="Hours" {...register("hours", { setValueAs: (v) => (v === "" || v == null ? null : Number(v)) })} />
          <Input className="h-10" placeholder="Trainer" {...register("trainer")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tskill">Skill developed</Label>
          <select id="tskill" className={sel} {...register("skill_id")}><option value="">None</option>{skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        </div>
        {skillId && (
          <div className="space-y-1.5">
            <Label htmlFor="tlevel">Assessed competence after training</Label>
            <select id="tlevel" className={sel} {...register("level")}><option value="">Don&apos;t change</option>{LEVELS.slice(1).map((l) => <option key={l.n} value={l.n}>{l.n} · {l.label}</option>)}</select>
          </div>
        )}
        <label className={cn("glass flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm transition hover:text-primary", file && "text-primary")}>
          <Upload className="size-4" /><span className="flex-1 truncate">{file?.name ?? "Attach certificate / attendance record"}</span>
          <input type="file" accept="application/pdf,image/*" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <Input className="h-10" placeholder="Notes" {...register("notes")} />
        {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <Button className="w-full" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin" /> : <GraduationCap />}Save training record</Button>
      </Card>
    </form>
  );
}
