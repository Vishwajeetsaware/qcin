"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CustomFieldInputs } from "@/components/custom-fields";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { missingRequired, type CustomField, type CustomValues } from "@/lib/settings";
import { createClient } from "@/lib/supabase/client";
import { KIND, type LotKind } from "@/lib/trace";
import { cn } from "@/lib/utils";

type Opt = { id: string; name: string };
const schema = z.object({
  code: z.string().trim().min(2, "Enter the lot, batch or serial code"),
  kind: z.enum(["lot", "batch", "serial", "material"]),
  product_id: z.string().optional(),
  supplier_id: z.string().optional(),
  supplier_lot: z.string().optional(),
  qty: z.number().nullable().optional(),
  plant_id: z.string().optional(),
  line_id: z.string().optional(),
  shift: z.string().optional(),
  produced_at: z.string().optional(),
});
type Values = z.infer<typeof schema>;
const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15";
const orNull = (v?: string) => v || null;

export function LotForm({ companyId, products, suppliers, plants, lines, customFields = [] }: { companyId: string; products: Opt[]; suppliers: Opt[]; plants: Opt[]; lines: (Opt & { plant_id: string })[]; customFields?: CustomField[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [custom, setCustom] = useState<CustomValues>({});
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { kind: "lot", plant_id: plants[0]?.id, produced_at: new Date().toISOString().slice(0, 10) },
  });
  const [kind, plant] = watch(["kind", "plant_id"]);

  const onSubmit = async (v: Values) => {
    const missing = missingRequired(customFields, custom);
    if (missing.length) return setError(`Please complete: ${missing.join(", ")}`);
    setError("");
    const { data, error } = await createClient()
      .from("lots")
      .insert({
        company_id: companyId, code: v.code, kind: v.kind, qty: v.qty ?? null, supplier_lot: orNull(v.supplier_lot), shift: orNull(v.shift),
        product_id: orNull(v.product_id), supplier_id: orNull(v.supplier_id), plant_id: orNull(v.plant_id), line_id: orNull(v.line_id),
        produced_at: v.produced_at ? new Date(v.produced_at).toISOString() : null, custom,
      })
      .select("id")
      .single();
    if (error) return setError(error.code === "23505" ? "A lot with this code already exists." : error.message);
    router.push(`/traceability/${data.id}`);
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus />Register lot</Button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.form initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit(onSubmit)}
              className="glass w-full max-w-xl space-y-4 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl">Register a lot</h2>
                <Button type="button" variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close"><X /></Button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(Object.keys(KIND) as LotKind[]).map((k) => (
                  <button type="button" key={k} onClick={() => setValue("kind", k)}
                    className={cn("h-10 rounded-md border text-sm font-medium transition", kind === k ? cn(KIND[k].tone, "border-transparent ring-2 ring-current") : "text-muted-foreground hover:bg-muted")}>
                    {KIND[k].label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="code">Code</Label>
                  <Input id="code" {...register("code")} placeholder={kind === "material" ? "e.g. RM-AL6061-0921" : "e.g. LOT-2026-0412"} className="font-mono" autoFocus />
                  {errors.code && <p className="text-xs text-destructive">{errors.code.message}</p>}
                </div>
                {kind === "material" ? (
                  <>
                    <div className="space-y-1.5"><Label htmlFor="supplier">Supplier</Label>
                      <select id="supplier" {...register("supplier_id")} className={sel}><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                    <div className="space-y-1.5"><Label htmlFor="slot">Supplier lot #</Label><Input id="slot" {...register("supplier_lot")} className="font-mono" placeholder="From the supplier label" /></div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1.5"><Label htmlFor="plant">Plant</Label>
                      <select id="plant" {...register("plant_id")} className={sel}>{plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                    <div className="space-y-1.5"><Label htmlFor="line">Line</Label>
                      <select id="line" {...register("line_id")} className={sel}><option value="">—</option>{lines.filter((l) => l.plant_id === plant).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
                    <div className="space-y-1.5"><Label htmlFor="shift">Shift</Label>
                      <select id="shift" {...register("shift")} className={sel}><option value="">—</option>{["A", "B", "C"].map((s) => <option key={s} value={s}>Shift {s}</option>)}</select></div>
                  </>
                )}
                {products.length > 0 && (
                  <div className="space-y-1.5"><Label htmlFor="product">Product / part</Label>
                    <select id="product" {...register("product_id")} className={sel}><option value="">—</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                )}
                <div className="space-y-1.5"><Label htmlFor="qty">Quantity</Label>
                  <Input id="qty" type="number" step="any" {...register("qty", { setValueAs: (v) => (v === "" || v == null ? null : Number(v)) })} /></div>
                <div className="space-y-1.5"><Label htmlFor="date">{kind === "material" ? "Received" : "Produced"}</Label><Input id="date" type="date" {...register("produced_at")} /></div>
              </div>
              <CustomFieldInputs fields={customFields} value={custom} onChange={setCustom} />
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button className="w-full" size="lg" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin" /> : <Plus />}Register</Button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
