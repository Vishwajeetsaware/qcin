"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarPlus, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { A_TYPE, PRESETS } from "@/lib/audit";
import { createClient } from "@/lib/supabase/client";

type Opt = { id: string; name: string };
const schema = z.object({
  title: z.string().trim().min(3, "Give the audit a title"),
  type: z.enum(["internal", "process", "product", "supplier", "customer", "certification"]),
  preset: z.string(),
  scheduled_at: z.string().min(1, "Pick a date"),
  auditor_id: z.string().optional(),
  auditee: z.string().optional(),
  area: z.string().optional(),
  scope: z.string().optional(),
  plant_id: z.string().optional(),
  supplier_id: z.string().optional(),
});
type Values = z.infer<typeof schema>;
const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";
const orNull = (v?: string) => v || null;

export function AuditForm({ companyId, members, plants, suppliers }: { companyId: string; members: Opt[]; plants: Opt[]; suppliers: Opt[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { type: "internal", preset: "ISO 9001:2015", plant_id: plants[0]?.id },
  });
  const type = watch("type");

  const onSubmit = async ({ preset, ...v }: Values) => {
    setError("");
    const { data, error } = await createClient().from("audits").insert({
      ...v, company_id: companyId, status: "open", standard: preset || null, checklist: preset ? PRESETS[preset]() : [],
      auditor_id: orNull(v.auditor_id), plant_id: orNull(v.plant_id), supplier_id: type === "supplier" ? orNull(v.supplier_id) : null,
    }).select("id").single();
    if (error) return setError(error.message);
    router.push(`/audits/${data.id}`);
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}><CalendarPlus />Schedule audit</Button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.form initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit(onSubmit)}
              className="glass w-full max-w-xl space-y-4 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl">Schedule an audit</h2>
                <Button type="button" variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close"><X /></Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="title">Title</Label>
                  <Input id="title" {...register("title")} placeholder="Q3 internal QMS audit – Production" />
                  {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
                </div>
                <div className="space-y-1.5"><Label htmlFor="type">Audit type</Label>
                  <select id="type" {...register("type")} className={sel}>{Object.entries(A_TYPE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
                <div className="space-y-1.5"><Label htmlFor="preset">Checklist</Label>
                  <select id="preset" {...register("preset")} className={sel}>
                    {Object.keys(PRESETS).map((p) => <option key={p} value={p}>{p}</option>)}<option value="">Blank — build my own</option>
                  </select></div>
                <div className="space-y-1.5"><Label htmlFor="date">Date</Label><Input id="date" type="date" {...register("scheduled_at")} />
                  {errors.scheduled_at && <p className="text-xs text-destructive">{errors.scheduled_at.message}</p>}</div>
                <div className="space-y-1.5"><Label htmlFor="auditor">Lead auditor</Label>
                  <select id="auditor" {...register("auditor_id")} className={sel}><option value="">—</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
                {type === "supplier" ? (
                  <div className="space-y-1.5"><Label htmlFor="supplier">Supplier</Label>
                    <select id="supplier" {...register("supplier_id")} className={sel}><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                ) : (
                  <div className="space-y-1.5"><Label htmlFor="plant">Plant</Label>
                    <select id="plant" {...register("plant_id")} className={sel}><option value="">—</option>{plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                )}
                <div className="space-y-1.5"><Label htmlFor="area">Process / area</Label><Input id="area" {...register("area")} placeholder="CNC machining" /></div>
                <div className="space-y-1.5"><Label htmlFor="auditee">Auditee</Label><Input id="auditee" {...register("auditee")} placeholder="Production manager" /></div>
                <div className="space-y-1.5"><Label htmlFor="scope">Scope</Label><Input id="scope" {...register("scope")} placeholder="Clauses 7–8, shifts A & B" /></div>
              </div>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button className="w-full" size="lg" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin" /> : <CalendarPlus />}Schedule</Button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
