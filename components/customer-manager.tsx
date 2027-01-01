"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Globe, Loader2, Pencil, Plus, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { fmtDur, type Customer, type scorecard } from "@/lib/customer";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Row = { customer: Customer; stats: ReturnType<typeof scorecard> };
const GRADE: Record<string, string> = { A: "from-emerald-400 to-teal-500", B: "from-teal-400 to-sky-500", C: "from-amber-400 to-orange-500", D: "from-rose-500 to-red-600" };

export function CustomerManager({ companyId, rows }: { companyId: string; rows: Row[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState<Partial<Customer> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!edit?.name?.trim()) return setError("Customer name is required.");
    setBusy(true);
    const values = { name: edit.name.trim(), email: edit.email?.trim() || null, sla_hours: edit.sla_hours || 24 };
    const supabase = createClient();
    const { error } = edit.id
      ? await supabase.from("customers").update(values).eq("id", edit.id)
      : await supabase.from("customers").insert({ ...values, company_id: companyId });
    setBusy(false);
    if (error) return setError(error.message);
    setEdit(null);
    router.refresh();
  };

  return (
    <>
      <div className="flex justify-end"><Button onClick={() => (setError(""), setEdit({ sla_hours: 24 }))}><Plus />Add customer</Button></div>

      {rows.length === 0 ? (
        <Card className="py-16 text-center">
          <Users className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">Add your first customer</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Set their response SLA and email — they can then sign in to their own secure portal.</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ customer: c, stats: s }, i) => (
            <motion.div key={c.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="group relative h-full space-y-4 overflow-hidden">
                <div className="flex items-start gap-3">
                  <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-xl font-bold text-white shadow-lg", GRADE[s.grade])}>{s.grade}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{c.email ?? "No email"} · {c.sla_hours}h SLA</p>
                    {c.portal_user_id && <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-accent"><Globe className="size-3" />Portal active</p>}
                  </div>
                  <Button variant="ghost" size="icon" className="opacity-0 transition group-hover:opacity-100" onClick={() => (setError(""), setEdit(c))} aria-label="Edit customer"><Pencil /></Button>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <motion.div className={cn("h-full rounded-full bg-gradient-to-r", GRADE[s.grade])} initial={{ width: 0 }} animate={{ width: `${s.score}%` }} transition={{ duration: 1, delay: 0.2 }} />
                </div>
                <dl className="grid grid-cols-3 gap-3 text-center">
                  {[
                    ["Complaints", `${s.complaints}`, `${s.open} open`],
                    ["SLA met", `${s.slaPct.toFixed(0)}%`, s.avgResponse ? `avg ${fmtDur(s.avgResponse)}` : "no replies"],
                    ["Returned", `${s.returnedQty}`, `$${s.warrantyCost.toLocaleString()} warranty`],
                  ].map(([l, v, sub]) => (
                    <div key={l}><dt className="text-[11px] text-muted-foreground">{l}</dt><dd className="text-lg font-semibold tabular-nums">{v}</dd><dd className="text-[11px] text-muted-foreground">{sub}</dd></div>
                  ))}
                </dl>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {edit && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEdit(null)}>
            <motion.div initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="glass w-full max-w-md space-y-4 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl">{edit.id ? "Edit customer" : "New customer"}</h2>
                <Button variant="ghost" size="icon" onClick={() => setEdit(null)} aria-label="Close"><X /></Button>
              </div>
              <div className="space-y-1.5"><Label htmlFor="cname">Company name</Label><Input id="cname" value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
              <div className="space-y-1.5">
                <Label htmlFor="cemail">Quality contact email</Label>
                <Input id="cemail" type="email" value={edit.email ?? ""} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
                <p className="text-[11px] text-muted-foreground">This person can sign in to the customer portal with a magic link.</p>
              </div>
              <div className="space-y-1.5"><Label htmlFor="csla">First-response SLA (hours)</Label><Input id="csla" type="number" min={1} value={edit.sla_hours ?? 24} onChange={(e) => setEdit({ ...edit, sla_hours: +e.target.value })} /></div>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button className="w-full" disabled={busy} onClick={save}>{busy && <Loader2 className="animate-spin" />}Save customer</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
