"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Paperclip, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CustomFieldInputs } from "@/components/custom-fields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { CHANNELS, complaintFilePath, type Customer } from "@/lib/customer";
import { SEVERITY } from "@/lib/ncr";
import { missingRequired, type CustomField, type CustomValues } from "@/lib/settings";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const schema = z.object({
  customer_id: z.string().min(1, "Choose a customer"),
  channel: z.enum(["email", "phone", "portal", "web", "field"]),
  subject: z.string().min(4, "Summarize the issue"),
  description: z.string().optional(),
  severity: z.enum(["low", "medium", "high", "critical"]),
  serial: z.string().optional(),
});
type Values = z.infer<typeof schema>;

const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15";

export function ComplaintForm({ customers, portal = false, customFields = [] }: { customers: (Pick<Customer, "id" | "name"> & { company_id: string })[]; portal?: boolean; customFields?: CustomField[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [custom, setCustom] = useState<CustomValues>({});
  const { register, handleSubmit, watch, setValue, reset, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { customer_id: customers.length === 1 ? customers[0].id : "", channel: portal ? "portal" : "email", severity: "medium" },
  });
  const severity = watch("severity");

  const onSubmit = async (v: Values) => {
    const missing = missingRequired(customFields, custom);
    if (missing.length) return setError(`Please complete: ${missing.join(", ")}`);
    setError("");
    const company_id = customers.find((c) => c.id === v.customer_id)!.company_id;
    const { data, error } = await createClient()
      .from("complaints")
      .insert({ ...v, company_id, serial: v.serial?.trim() || null, status: "open", ...(customFields.length ? { custom } : {}) })
      .select("id")
      .single();
    if (error) return setError(error.message);
    const storage = createClient().storage.from("evidence");
    await Promise.all(files.map((f) => storage.upload(complaintFilePath(company_id, data.id, f), f)));
    reset();
    router.push(portal ? `/portal/${data.id}` : `/complaints/${data.id}`);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card className="space-y-5 p-6 sm:p-8">
        <div className={cn("grid gap-4", !portal && "sm:grid-cols-2")}>
          {customers.length > 1 || !portal ? (
            <div className="space-y-1.5">
              <Label htmlFor="customer">{portal ? "Account" : "Customer"}</Label>
              <select id="customer" {...register("customer_id")} className={sel}>
                <option value="">Select…</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {errors.customer_id && <p className="text-xs text-destructive">{errors.customer_id.message}</p>}
            </div>
          ) : null}
          {!portal && (
            <div className="space-y-1.5">
              <Label htmlFor="channel">Received via</Label>
              <select id="channel" {...register("channel")} className={sel}>
                {Object.entries(CHANNELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="subject">Subject</Label>
          <Input id="subject" {...register("subject")} placeholder="e.g. Cracked housings found at receiving" className="h-12 text-lg" />
          {errors.subject && <p className="text-xs text-destructive">{errors.subject.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="description">Details</Label>
          <textarea id="description" {...register("description")} rows={5} placeholder="What did you observe? Quantity affected, where it was found, part numbers…"
            className="w-full rounded-md border bg-background/50 p-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="serial">Lot / batch / serial number</Label>
            <Input id="serial" {...register("serial")} placeholder="From the label — we'll trace it automatically" className="font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label>{portal ? "Impact" : "Severity"}</Label>
            <div className="grid grid-cols-4 gap-1.5">
              {(Object.keys(SEVERITY) as (keyof typeof SEVERITY)[]).map((s) => (
                <button type="button" key={s} onClick={() => setValue("severity", s)}
                  className={cn("h-11 rounded-md border text-xs font-medium capitalize transition", severity === s ? cn(SEVERITY[s], "border-transparent ring-2 ring-current") : "text-muted-foreground hover:bg-muted")}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
        <CustomFieldInputs fields={customFields} value={custom} onChange={setCustom} />
        <label className="glass flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-sm text-muted-foreground transition hover:text-primary">
          <Paperclip className="size-4" />
          <span className="flex-1 truncate">{files.length ? files.map((f) => f.name).join(", ") : "Attach photos, videos or documents (optional)"}</span>
          <input type="file" multiple accept="image/*,video/*,application/pdf" hidden onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
        </label>
        {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <div className="flex justify-end">
          <Button size="lg" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin" /> : <Send />}{portal ? "Submit complaint" : "Log complaint"}</Button>
        </div>
      </Card>
    </form>
  );
}
