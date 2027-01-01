"use client";
import { Check, FileText, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { COA_TONE, type Coa } from "@/lib/supplier";
import { cn } from "@/lib/utils";

type Upload = { companyId: string; supplierId: string; lots: { id: string; code: string }[] };
const blankRow = { characteristic: "", value: "", spec: "" };

export function CoaPanel({ coas, upload, title = "Certificates of Analysis" }: { coas: Coa[]; upload?: Upload; title?: string }) {
  const router = useRouter();
  const supabase = createClient();
  const [file, setFile] = useState<File | null>(null);
  const [lot, setLot] = useState("");
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState([blankRow]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const done = (e?: { message: string } | null) => {
    setBusy(false);
    setError(e?.message ?? "");
    if (!e) router.refresh();
    return !e;
  };

  const submit = async () => {
    if (!upload || !file) return setError("Attach the certificate file.");
    setBusy(true);
    const path = `${upload.companyId}/coa/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
    const up = await supabase.storage.from("documents").upload(path, file);
    if (up.error) return done(up.error);
    const { error } = await supabase.from("coas").insert({
      company_id: upload.companyId, supplier_id: upload.supplierId, lot_id: lot || null, file_path: path, file_name: file.name,
      notes: notes || null, values: rows.filter((r) => r.characteristic.trim()),
    });
    if (done(error)) (setFile(null), setLot(""), setNotes(""), setRows([blankRow]));
  };

  const review = async (c: Coa, status: Coa["status"]) => {
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("coas").update({ status, reviewed_by: user?.id, reviewed_at: new Date().toISOString() }).eq("id", c.id);
    done(error);
  };

  const open = async (c: Coa) => {
    const { data, error } = await supabase.storage.from("documents").createSignedUrl(c.file_path!, 300);
    if (error) return setError(error.message);
    window.open(data.signedUrl, "_blank", "noopener");
  };

  return (
    <Card className="space-y-4">
      <CardTitle className="flex items-center gap-2"><FileText className="size-4" />{title} <span className="opacity-60">({coas.length})</span></CardTitle>
      {coas.length === 0 ? <p className="rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">No certificates {upload ? "yet" : "awaiting review — all caught up"}.</p> : (
        <ul className="divide-y rounded-md border">
          {coas.map((c) => (
            <li key={c.id} className="space-y-2 px-3.5 py-3">
              <div className="flex items-center gap-3">
                <button onClick={() => c.file_path && open(c)} className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-medium hover:text-primary">{c.file_name ?? "Certificate"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[c.suppliers?.name, c.lots?.code && `Lot ${c.lots.code}`, new Date(c.created_at).toLocaleDateString()].filter(Boolean).join(" · ")}
                  </p>
                </button>
                {c.status === "pending" ? (
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => review(c, "accepted")} className="text-accent"><Check />Accept</Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => review(c, "rejected")} className="text-destructive"><X />Reject</Button>
                  </div>
                ) : <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium capitalize", COA_TONE[c.status])}>{c.status}</span>}
              </div>
              {c.values.length > 0 && (
                <table className="w-full text-xs">
                  <tbody>{c.values.map((v, i) => <tr key={i} className="text-muted-foreground"><td className="py-0.5">{v.characteristic}</td><td className="font-mono text-foreground">{v.value}</td><td className="text-right">{v.spec}</td></tr>)}</tbody>
                </table>
              )}
              {c.notes && <p className="text-xs text-muted-foreground">{c.notes}</p>}
            </li>
          ))}
        </ul>
      )}

      {upload && (
        <div className="space-y-2.5 border-t pt-4">
          <label className={cn("glass flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-sm transition hover:text-primary", file && "text-primary")}>
            <Upload className="size-4" /><span className="flex-1 truncate">{file?.name ?? "Attach CoA (PDF or image)"}</span>
            <input type="file" accept="application/pdf,image/*" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <select className="h-10 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary" value={lot} onChange={(e) => setLot(e.target.value)}>
            <option value="">Not linked to a lot</option>
            {upload.lots.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
          </select>
          <p className="text-xs text-muted-foreground">Certified values (optional)</p>
          {rows.map((r, i) => (
            <div key={i} className="flex gap-1.5">
              {(["characteristic", "value", "spec"] as const).map((k) => (
                <Input key={k} className="h-9 text-xs" placeholder={{ characteristic: "Characteristic", value: "Value", spec: "Spec" }[k]} value={r[k]}
                  onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />
              ))}
              <Button variant="ghost" size="icon" className="size-9 shrink-0" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label="Remove row"><Trash2 /></Button>
            </div>
          ))}
          <button onClick={() => setRows([...rows, blankRow])} className="flex items-center gap-1 text-xs text-primary hover:underline"><Plus className="size-3" />Add value</button>
          <Input className="h-10" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <Button className="w-full" disabled={busy || !file} onClick={submit}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}Upload certificate</Button>
        </div>
      )}
      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
    </Card>
  );
}
