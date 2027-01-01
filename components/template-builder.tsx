"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, ArrowDown, ArrowUp, ListChecks, Loader2, Plus, Save, Trash2, Wand2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { presets, STEP_TYPES, templateSchema, type Step, type Template } from "@/lib/inspection";
import { createClient } from "@/lib/supabase/client";
import { TEMPLATE_LIBRARY, toSteps } from "@/lib/template-library";
import { cn } from "@/lib/utils";

type Values = z.infer<typeof templateSchema>;
const toNum = { setValueAs: (v: unknown) => (v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v)) };
const blank = (): Step => ({ id: crypto.randomUUID(), title: "", type: "check", required: true });

export function TemplateBuilder({ companyId, templates, use }: { companyId: string; templates: Template[]; use?: string }) {
  const lib = TEMPLATE_LIBRARY.find((t) => t.slug === use); // ?use=<slug> from the public template library
  const router = useRouter();
  const [selected, setSelected] = useState<{ id: string; version: number } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const { register, control, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(templateSchema),
    defaultValues: lib ? { name: lib.name, steps: toSteps(lib) } : { name: "", steps: [blank()] },
  });
  const { fields, append, remove, move } = useFieldArray({ control, name: "steps", keyName: "key" });

  const load = (t: Template | null, values?: Values) => {
    setSelected(t && { id: t.id, version: t.version });
    reset(values ?? (t ? { name: t.name, steps: t.steps } : { name: "", steps: [blank()] }));
    setMsg(null);
  };

  const onSubmit = async (v: Values) => {
    const supabase = createClient();
    const { data, error } = selected
      ? await supabase.from("checklist_templates").update({ ...v, version: selected.version + 1 }).eq("id", selected.id).select("id,version").single()
      : await supabase.from("checklist_templates").insert({ ...v, company_id: companyId }).select("id,version").single();
    if (error) return setMsg({ ok: false, text: error.message });
    setSelected(data);
    setMsg({ ok: true, text: `Saved as version ${data.version}` });
    router.refresh();
  };

  const archive = async () => {
    if (!selected || !confirm("Archive this checklist? Past inspections are kept.")) return;
    const { error } = await createClient().from("checklist_templates").update({ active: false }).eq("id", selected.id);
    if (error) return setMsg({ ok: false, text: error.message });
    load(null);
    router.refresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <aside className="space-y-3">
        <Button className="w-full" onClick={() => load(null)}><Plus />New checklist</Button>
        {templates.map((t) => (
          <button key={t.id} onClick={() => load(t)}
            className={cn("glass w-full rounded-lg p-4 text-left transition hover:-translate-y-0.5", selected?.id === t.id && "ring-2 ring-primary/50")}>
            <p className="font-medium">{t.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">v{t.version} · {t.steps.length} steps</p>
          </button>
        ))}
        <div className="pt-2">
          <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Wand2 className="size-3.5" />Start from a proven template</p>
          {[...presets(), ...TEMPLATE_LIBRARY.map((t) => ({ name: t.name, steps: toSteps(t) }))].map((p) => (
            <button key={p.name} onClick={() => load(null, p)} className="w-full rounded-md px-3 py-2 text-left text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground">
              {p.name}
            </button>
          ))}
        </div>
      </aside>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card className="space-y-6 p-6">
          <div className="space-y-1.5">
            <Label htmlFor="name">Checklist name</Label>
            <Input id="name" {...register("name")} placeholder="e.g. Final inspection – Housing A12" className="h-12 text-lg" />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <ol className="space-y-3">
            <AnimatePresence initial={false}>
              {fields.map((f, i) => {
                const type = watch(`steps.${i}.type`);
                return (
                  <motion.li key={f.key} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} className="rounded-lg border bg-background/40 p-4">
                    <div className="flex items-start gap-3">
                      <span className="mt-2.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary">{i + 1}</span>
                      <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_11rem]">
                        <Input {...register(`steps.${i}.title`)} placeholder="What should the inspector check?" />
                        <select {...register(`steps.${i}.type`)} className="h-11 rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary">
                          {Object.entries(STEP_TYPES).map(([v, l]) => <option key={v} value={v} className="bg-background">{l}</option>)}
                        </select>
                        <Input {...register(`steps.${i}.instruction`)} placeholder="Instruction (optional)" className="sm:col-span-2" />
                        {type === "measure" && (
                          <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-5">
                            <Input {...register(`steps.${i}.characteristic`)} placeholder="Characteristic" className="col-span-2 sm:col-span-1" />
                            <Input {...register(`steps.${i}.unit`)} placeholder="Unit" />
                            <Input type="number" step="any" {...register(`steps.${i}.lsl`, toNum)} placeholder="LSL" />
                            <Input type="number" step="any" {...register(`steps.${i}.target`, toNum)} placeholder="Target" />
                            <Input type="number" step="any" {...register(`steps.${i}.usl`, toNum)} placeholder="USL" />
                          </div>
                        )}
                        {errors.steps?.[i]?.title && <p className="text-xs text-destructive sm:col-span-2">Every step needs a title</p>}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-end gap-1 text-muted-foreground">
                      <label className="mr-auto flex items-center gap-2 pl-9 text-xs"><input type="checkbox" {...register(`steps.${i}.required`)} className="accent-teal-500" />Required</label>
                      <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Move up"><ArrowUp /></Button>
                      <Button type="button" variant="ghost" size="icon" disabled={i === fields.length - 1} onClick={() => move(i, i + 1)} aria-label="Move down"><ArrowDown /></Button>
                      <Button type="button" variant="ghost" size="icon" disabled={fields.length === 1} onClick={() => remove(i)} aria-label="Remove step"><Trash2 /></Button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>

          <Button type="button" variant="outline" className="w-full border-dashed" onClick={() => append(blank())}><ListChecks />Add step</Button>
          {msg && <p className={cn("rounded-md px-3 py-2 text-sm", msg.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive")}>{msg.text}</p>}
          <div className="flex justify-between gap-3">
            {selected ? <Button type="button" variant="ghost" onClick={archive}><Archive />Archive</Button> : <span />}
            <Button disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin" /> : <Save />}{selected ? "Save new version" : "Create checklist"}</Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
