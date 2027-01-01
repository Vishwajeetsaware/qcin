"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Factory, Loader2, Pencil, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { certState, SUP_STATUS, type Supplier, type SupplierScore, type SupplierStatus } from "@/lib/supplier";
import { cn } from "@/lib/utils";

const GRADE: Record<string, string> = { A: "from-emerald-400 to-teal-500", B: "from-teal-400 to-sky-500", C: "from-amber-400 to-orange-500", D: "from-rose-500 to-red-600" };
const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";

export function SupplierEditor({ companyId, supplier, trigger }: { companyId: string; supplier?: Supplier; trigger: "add" | "edit" }) {
  const router = useRouter();
  const [edit, setEdit] = useState<Partial<Supplier> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!edit?.name?.trim()) return setError("Supplier name is required.");
    setBusy(true);
    const status = edit.status ?? "approved";
    const values = {
      name: edit.name.trim(), code: edit.code?.trim() || null, email: edit.email?.trim() || null, category: edit.category?.trim() || null,
      cert_expiry: edit.cert_expiry || null, status, approved: status === "approved" || status === "conditional",
    };
    const supabase = createClient();
    const { error } = edit.id ? await supabase.from("suppliers").update(values).eq("id", edit.id) : await supabase.from("suppliers").insert({ ...values, company_id: companyId });
    setBusy(false);
    if (error) return setError(error.message);
    setEdit(null);
    router.refresh();
  };

  return (
    <>
      {trigger === "add"
        ? <Button onClick={() => (setError(""), setEdit({ status: "approved" }))}><Plus />Add supplier</Button>
        : <Button variant="outline" size="sm" onClick={() => (setError(""), setEdit(supplier!))}><Pencil />Edit</Button>}
      <AnimatePresence>
        {edit && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEdit(null)}>
            <motion.div initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="glass w-full max-w-lg space-y-4 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl">{edit.id ? "Edit supplier" : "New supplier"}</h2>
                <Button variant="ghost" size="icon" onClick={() => setEdit(null)} aria-label="Close"><X /></Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="sname">Supplier name</Label><Input id="sname" value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label htmlFor="scode">Supplier code</Label><Input id="scode" value={edit.code ?? ""} onChange={(e) => setEdit({ ...edit, code: e.target.value })} className="font-mono" /></div>
                <div className="space-y-1.5"><Label htmlFor="scat">Commodity</Label><Input id="scat" value={edit.category ?? ""} onChange={(e) => setEdit({ ...edit, category: e.target.value })} placeholder="e.g. Castings" /></div>
                <div className="space-y-1.5"><Label htmlFor="semail">Quality contact</Label><Input id="semail" type="email" value={edit.email ?? ""} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></div>
                <div className="space-y-1.5"><Label htmlFor="scert">ISO certificate expiry</Label><Input id="scert" type="date" value={edit.cert_expiry ?? ""} onChange={(e) => setEdit({ ...edit, cert_expiry: e.target.value })} /></div>
                <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="sstatus">Approval status</Label>
                  <select id="sstatus" className={sel} value={edit.status ?? "approved"} onChange={(e) => setEdit({ ...edit, status: e.target.value as SupplierStatus })}>
                    {Object.entries(SUP_STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
                  </select></div>
              </div>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button className="w-full" disabled={busy} onClick={save}>{busy && <Loader2 className="animate-spin" />}Save supplier</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function SupplierGrid({ rows }: { rows: { supplier: Supplier; stats: SupplierScore }[] }) {
  if (!rows.length)
    return (
      <Card className="py-16 text-center">
        <Factory className="mx-auto size-10 text-primary" />
        <h2 className="mt-4 text-3xl">Build your approved supplier list</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Add suppliers, inspect incoming material and collect CoAs — scorecards calculate themselves.</p>
      </Card>
    );
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map(({ supplier: s, stats: k }, i) => {
        const cert = certState(s.cert_expiry);
        return (
          <motion.div key={s.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Link href={`/suppliers/${s.id}`}>
              <Card className="h-full space-y-4 transition hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_var(--primary)]">
                <div className="flex items-start gap-3">
                  <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-xl font-bold text-white shadow-lg", GRADE[k.grade])}>{k.grade}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{s.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{[s.code, s.category].filter(Boolean).join(" · ") || "—"}</p>
                    <span className={cn("mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium", SUP_STATUS[s.status].tone)}>{SUP_STATUS[s.status].label}</span>
                  </div>
                  <span className="text-2xl font-semibold tabular-nums">{k.score}</span>
                </div>
                <dl className="grid grid-cols-4 gap-2 text-center">
                  {[["Accept", `${k.acceptance.toFixed(0)}%`], ["PPM", k.ppm.toLocaleString()], ["NCRs", k.ncrs], ["CoA", `${k.coaRate.toFixed(0)}%`]].map(([l, v]) => (
                    <div key={l} className="rounded-md bg-muted/60 py-1.5"><dd className="text-sm font-semibold tabular-nums">{v}</dd><dt className="text-[10px] text-muted-foreground">{l}</dt></div>
                  ))}
                </dl>
                {cert && <p className={cn("text-xs font-medium", cert.tone)}>{cert.label}</p>}
              </Card>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
