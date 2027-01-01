"use client";
import { motion } from "framer-motion";
import { Archive, BookCheck, Check, ExternalLink, Globe, Loader2, RotateCcw, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { uploadDocFile } from "@/components/document-form";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { APPROVERS, appliesTo, roleLabel, VER_TONE, type Ack, type Doc, type DocVersion } from "@/lib/documents";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Member = { id: string; name: string; role: string };
type Props = { doc: Doc; versions: DocVersion[]; acks: Ack[]; members: Member[]; me: { id: string; role?: string } };

export function DocumentWorkspace({ doc, versions, acks, members, me }: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canApprove = !!me.role && APPROVERS.includes(me.role);
  const pending = versions.find((v) => v.status === "pending_review");
  const name = (id: string | null) => members.find((m) => m.id === id)?.name ?? "—";
  const audience = members.filter((m) => appliesTo(doc, m.role));
  const acked = new Map(acks.filter((a) => a.version === doc.version).map((a) => [a.user_id, a.acknowledged_at]));
  const mustAck = doc.status === "open" && appliesTo(doc, me.role) && !acked.has(me.id);
  const pct = audience.length ? Math.round((audience.filter((m) => acked.has(m.id)).length / audience.length) * 100) : 0;

  const run = async (fn: () => PromiseLike<{ error: { message: string } | null }> | Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      const r = await fn();
      if (r && r.error) throw new Error(r.error.message);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const open = async (path: string) => {
    const { data, error } = await supabase.storage.from("documents").createSignedUrl(path, 300);
    if (error) return setError(error.message);
    window.open(data.signedUrl, "_blank", "noopener");
  };
  const revise = () =>
    run(async () => {
      if (!file) throw new Error("Attach the revised file.");
      const path = await uploadDocFile(doc.company_id, file);
      const { error } = await supabase.from("document_versions").insert({
        company_id: doc.company_id, document_id: doc.id, version: Math.max(0, ...versions.map((v) => v.version)) + 1,
        file_path: path, file_name: file.name, change_note: note || null, status: "pending_review",
      });
      if (error) throw error;
      setFile(null);
      setNote("");
    });

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-6">
        {mustAck && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="flex flex-wrap items-center gap-4 ring-1 ring-primary/40">
              <BookCheck className="size-8 text-primary" />
              <div className="flex-1">
                <p className="font-medium">Your acknowledgment is required</p>
                <p className="text-sm text-muted-foreground">Read revision {doc.version}, then confirm you have understood it.</p>
              </div>
              {doc.file_path && <Button variant="outline" onClick={() => open(doc.file_path!)}><ExternalLink />Read</Button>}
              <Button disabled={busy} onClick={() => run(() => supabase.from("acknowledgments").insert({ document_id: doc.id, company_id: doc.company_id, user_id: me.id, version: doc.version }))}>
                {busy ? <Loader2 className="animate-spin" /> : <Check />}I have read & understood
              </Button>
            </Card>
          </motion.div>
        )}

        <Card className="space-y-4">
          <CardTitle>Revision history</CardTitle>
          <ol className="relative space-y-4 border-l pl-6">
            {versions.map((v) => (
              <li key={v.id} className="relative">
                <span className={cn("absolute -left-[31px] top-1 size-3 rounded-full ring-4 ring-background", v.status === "approved" ? "bg-accent" : v.status === "pending_review" ? "bg-amber-500" : "bg-muted-foreground/40")} />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold">Rev {v.version}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium capitalize", VER_TONE[v.status])}>{v.status.replace("_", " ")}</span>
                  <button onClick={() => open(v.file_path)} className="flex items-center gap-1 text-xs text-primary hover:underline"><ExternalLink className="size-3" />{v.file_name ?? "Open"}</button>
                </div>
                {v.change_note && <p className="mt-1 text-sm">{v.change_note}</p>}
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Submitted by {name(v.created_by)} · {new Date(v.created_at).toLocaleDateString()}
                  {v.approved_at && ` · ${v.status === "rejected" ? "rejected" : "approved"} by ${name(v.approved_by)} on ${new Date(v.approved_at).toLocaleDateString()}`}
                </p>
                {v.status === "pending_review" && canApprove && (
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" disabled={busy} onClick={() => run(() => supabase.rpc("review_document_version", { vid: v.id, approve: true }))}><Check />Approve & make effective</Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => supabase.rpc("review_document_version", { vid: v.id, approve: false }))}><X />Reject</Button>
                  </div>
                )}
                {v.status === "pending_review" && !canApprove && <p className="mt-1 text-xs text-amber-500">Awaiting approval by a quality manager.</p>}
              </li>
            ))}
          </ol>
          {doc.status !== "cancelled" && (
            <div className="space-y-2 border-t pt-4">
              <p className="text-sm font-medium">Submit a new revision</p>
              {pending ? <p className="text-xs text-muted-foreground">Rev {pending.version} is awaiting approval — approve or reject it first.</p> : (
                <>
                  <label className={cn("glass flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm transition hover:text-primary", file && "text-primary")}>
                    <Upload className="size-4" /><span className="flex-1 truncate">{file?.name ?? "Attach revised file"}</span>
                    <input type="file" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                  </label>
                  <div className="flex gap-2">
                    <Input className="h-10" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What changed and why?" />
                    <Button disabled={busy || !file} onClick={revise}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}Submit</Button>
                  </div>
                </>
              )}
            </div>
          )}
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="space-y-3">
          <div className="flex items-center justify-between"><CardTitle>Read & understood</CardTitle><span className="text-sm font-semibold tabular-nums">{doc.status === "open" ? `${pct}%` : "—"}</span></div>
          {doc.status === "open" ? (
            <>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <motion.div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9 }} />
              </div>
              <ul className="max-h-96 space-y-1 overflow-y-auto">
                {audience.map((m) => (
                  <li key={m.id} className="flex items-center gap-2 text-sm">
                    <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", acked.has(m.id) ? "bg-accent text-white" : "border border-dashed")}>{acked.has(m.id) && <Check className="size-3" />}</span>
                    <span className="flex-1 truncate">{m.name}<span className="text-xs text-muted-foreground"> · {roleLabel(m.role)}</span></span>
                    <span className="text-[11px] text-muted-foreground">{acked.has(m.id) ? new Date(acked.get(m.id)!).toLocaleDateString() : "pending"}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="text-xs text-muted-foreground">Acknowledgments open once a revision is effective.</p>}
        </Card>

        {canApprove && (
          <Card className="space-y-3">
            <CardTitle>Controls</CardTitle>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={doc.share_with_customers} disabled={busy} className="accent-teal-500"
                onChange={(e) => run(() => supabase.from("documents").update({ share_with_customers: e.target.checked }).eq("id", doc.id))} />
              <Globe className="size-4 text-muted-foreground" />Visible in customer portal
            </label>
            {doc.status === "cancelled" ? (
              <Button variant="outline" className="w-full" disabled={busy || doc.version === 0} onClick={() => run(() => supabase.from("documents").update({ status: "open" }).eq("id", doc.id))}><RotateCcw />Reinstate</Button>
            ) : (
              <Button variant="outline" className="w-full text-destructive" disabled={busy}
                onClick={() => confirm("Retire this document? It will no longer be effective.") && run(() => supabase.from("documents").update({ status: "cancelled" }).eq("id", doc.id))}><Archive />Retire document</Button>
            )}
          </Card>
        )}
        {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      </div>
    </div>
  );
}
