"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Link2, Loader2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { CustomFieldInputs } from "@/components/custom-fields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { resolveLot } from "@/lib/inspection";
import { DISPOSITIONS, ncrSchema, SEVERITY, type Member, type NcrInput, type Opt } from "@/lib/ncr";
import { missingRequired, type CustomField, type CustomValues } from "@/lib/settings";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Props = { companyId: string; members: Member[]; customers: Opt[]; suppliers: Opt[]; defaults: Partial<NcrInput>; customFields?: CustomField[] };

const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15";
const toNum = { setValueAs: (v: unknown) => (v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v)) };
const blankToNull = (v?: string | null) => (v ? v : null);

export function NcrForm({ companyId, members, customers, suppliers, defaults, customFields = [] }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [custom, setCustom] = useState<CustomValues>({});
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<NcrInput>({
    resolver: zodResolver(ncrSchema),
    defaultValues: { severity: "medium", ...defaults },
  });
  const severity = watch("severity");

  const onSubmit = async ({ lot_code, ...v }: NcrInput) => {
    const missing = missingRequired(customFields, custom);
    if (missing.length) return setError(`Please complete: ${missing.join(", ")}`);
    setError("");
    try {
      const lot_id = lot_code?.trim() ? await resolveLot(companyId, lot_code.trim()) : null;
      const { data, error } = await createClient()
        .from("ncrs")
        .insert({
          ...v, company_id: companyId, lot_id, status: "open",
          inspection_id: blankToNull(v.inspection_id), customer_id: blankToNull(v.customer_id), supplier_id: blankToNull(v.supplier_id),
          owner_id: blankToNull(v.owner_id), due_date: blankToNull(v.due_date), disposition: blankToNull(v.disposition), cost: v.cost ?? 0, custom,
        })
        .select("id")
        .single();
      if (error) throw error;
      router.push(`/ncr/${data.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-3xl">
      <Card className="space-y-6 p-6 sm:p-8">
        {defaults.inspection_id && (
          <p className="flex items-center gap-2 rounded-md bg-primary/10 px-3 py-2 text-sm text-primary"><Link2 className="size-4" />Linked to the failed inspection — details pre-filled for you.</p>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="title">What went wrong?</Label>
          <Input id="title" {...register("title")} placeholder="e.g. Bore diameter oversize on housing A12" className="h-12 text-lg" />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <textarea id="description" {...register("description")} rows={4} placeholder="What, where, when, how many, how detected…"
            className="w-full rounded-md border bg-background/50 p-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15" />
        </div>

        <div className="space-y-1.5">
          <Label>Severity</Label>
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(SEVERITY) as (keyof typeof SEVERITY)[]).map((s) => (
              <motion.button whileTap={{ scale: 0.96 }} type="button" key={s} onClick={() => setValue("severity", s)}
                className={cn("h-11 rounded-md border text-sm font-medium capitalize transition", severity === s ? cn(SEVERITY[s], "border-transparent ring-2 ring-current") : "text-muted-foreground hover:bg-muted")}>
                {s}
              </motion.button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="defect_code">Defect type</Label><Input id="defect_code" {...register("defect_code")} placeholder="e.g. Dimensional" /></div>
          <div className="space-y-1.5"><Label htmlFor="lot_code">Lot / batch / serial</Label><Input id="lot_code" {...register("lot_code")} placeholder="LOT-2026-0412" className="font-mono" /></div>
          <div className="space-y-1.5"><Label htmlFor="qty">Quantity affected</Label><Input id="qty" type="number" step="any" {...register("qty_affected", toNum)} /></div>
          <div className="space-y-1.5"><Label htmlFor="cost">Estimated cost ($)</Label><Input id="cost" type="number" step="any" {...register("cost", toNum)} /></div>
          <div className="space-y-1.5">
            <Label htmlFor="customer">Customer</Label>
            <select id="customer" {...register("customer_id")} className={sel}>
              <option value="">Internal / none</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="supplier">Supplier</Label>
            <select id="supplier" {...register("supplier_id")} className={sel}>
              <option value="">None</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="owner">Owner</Label>
            <select id="owner" {...register("owner_id")} className={sel}>
              <option value="">Unassigned</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5"><Label htmlFor="due">Due date</Label><Input id="due" type="date" {...register("due_date")} /></div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="disposition">Disposition</Label>
            <select id="disposition" {...register("disposition")} className={sel}>
              <option value="">Decide later</option>
              {Object.entries(DISPOSITIONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>

        <CustomFieldInputs fields={customFields} value={custom} onChange={setCustom} />
        {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <div className="flex justify-end">
          <Button size="lg" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin" /> : <ShieldAlert />}Raise NCR</Button>
        </div>
      </Card>
    </form>
  );
}
