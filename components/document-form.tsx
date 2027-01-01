"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { FilePlus2, Loader2, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { DOC_KIND, ROLES, roleLabel } from "@/lib/documents";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const schema = z.object({
  code: z.string().trim().min(2, "Document number is required"),
  title: z.string().trim().min(3, "Title is required"),
  kind: z.enum(["sop", "work_instruction", "policy", "form", "coa"]),
  description: z.string().optional(),
  review_months: z.number().int().min(1).max(60),
  share_with_customers: z.boolean(),
});
type Values = z.infer<typeof schema>;
const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";

export const uploadDocFile = async (companyId: string, file: File) => {
  const path = `${companyId}/docs/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
  const { error } = await createClient().storage.from("documents").upload(path, file);
  if (error) throw error;
  return path;
};

export function DocumentForm({ companyId, userId }: { companyId: string; userId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [audience, setAudience] = useState<string[]>([]);
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { kind: "sop", review_months: 12, share_with_customers: false },
  });

  const onSubmit = async (v: Values) => {
    if (!file) return setError("Attach the controlled document file.");
    setError("");
    try {
      const supabase = createClient();
      const path = await uploadDocFile(companyId, file);
      const { data: doc, error } = await supabase.from("documents")
        .insert({ ...v, company_id: companyId, audience, owner_id: userId, status: "draft", version: 0 }).select("id").single();
      if (error) throw new Error(error.code === "23505" ? "A document with this number already exists." : error.message);
      const { error: e2 } = await supabase.from("document_versions").insert({
        company_id: companyId, document_id: doc.id, version: 1, file_path: path, file_name: file.name, change_note: "Initial release", status: "pending_review",
      });
      if (e2) throw e2;
      router.push(`/documents/${doc.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}><FilePlus2 />New document</Button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.form initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit(onSubmit)}
              className="glass w-full max-w-xl space-y-4 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl">New controlled document</h2>
                <Button type="button" variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close"><X /></Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
                <div className="space-y-1.5"><Label htmlFor="code">Number</Label><Input id="code" {...register("code")} placeholder="SOP-014" className="font-mono" /></div>
                <div className="space-y-1.5"><Label htmlFor="title">Title</Label><Input id="title" {...register("title")} placeholder="Final inspection of machined housings" /></div>
                {(errors.code || errors.title) && <p className="text-xs text-destructive sm:col-span-2">{errors.code?.message ?? errors.title?.message}</p>}
                <div className="space-y-1.5"><Label htmlFor="kind">Type</Label>
                  <select id="kind" {...register("kind")} className={sel}>{Object.entries(DOC_KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
                <div className="space-y-1.5"><Label htmlFor="review">Periodic review (months)</Label><Input id="review" type="number" {...register("review_months", { valueAsNumber: true })} /></div>
                <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="desc">Purpose / scope</Label><Input id="desc" {...register("description")} placeholder="Optional" /></div>
              </div>
              <div className="space-y-1.5">
                <Label>Must be read by <span className="font-normal">(none selected = everyone)</span></Label>
                <div className="flex flex-wrap gap-1.5">
                  {ROLES.map((r) => (
                    <button type="button" key={r} onClick={() => setAudience(audience.includes(r) ? audience.filter((x) => x !== r) : [...audience, r])}
                      className={cn("rounded-full border px-2.5 py-1 text-xs transition", audience.includes(r) ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted")}>
                      {roleLabel(r)}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register("share_with_customers")} className="accent-teal-500" />Share with customers in their portal once effective</label>
              <label className={cn("glass flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-sm transition hover:text-primary", file && "text-primary")}>
                <Upload className="size-4" /><span className="flex-1 truncate">{file?.name ?? "Attach document (PDF, Word, image…)"}</span>
                <input type="file" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button className="w-full" size="lg" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin" /> : <FilePlus2 />}Create & submit for approval</Button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
