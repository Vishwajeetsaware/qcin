"use client";

import { Camera, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PhotoAnnotator, VoiceNoteButton } from "@/components/media-tools";
import { Button } from "@/components/ui/button";
import { enqueue, syncOutbox } from "@/lib/inspection";
import { t, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SEVERITY = [["low", "qr.minor", "bg-sky-600"], ["medium", "qr.major", "bg-amber-600"], ["high", "qr.critical", "bg-red-600"]] as const;

function Preview({ file, onRemove, onEdit }: { file: File; onRemove: () => void; onEdit: () => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => { const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  return (
    <div className="relative">
      {file.type.startsWith("audio") ? <audio src={url} controls className="h-20 w-56" />
        : <button type="button" onClick={onEdit} aria-label="Annotate photo"><img src={url} alt="" className="size-20 rounded-md border object-cover" /></button>}
      <button type="button" onClick={onRemove} aria-label="Remove" className="absolute -right-2 -top-2 rounded-full bg-black/70 p-1 text-white"><X className="size-3" /></button>
    </div>
  );
}

/** Shop-floor Lite: report a problem in 3 taps — what, how bad, photo/voice — creates an NCR. */
export function QuickReport({ companyId, lang = "en" }: { companyId: string; lang?: Locale }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<string>("medium");
  const [files, setFiles] = useState<File[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [saved, setSaved] = useState(false);

  // Queued first (IndexedDB), then synced — same outbox as inspections, so it survives no-signal areas and app restarts
  async function submit() {
    if (!title.trim() && !files.length) return setError(t(lang, "qr.empty"));
    setBusy(true); setError("");
    try {
      const id = crypto.randomUUID();
      const queued = files.map((f, i) => ({ path: `${companyId}/ncr/${id}/${i}-${f.name.replace(/[^\w.-]/g, "_")}`, blob: f }));
      await enqueue({
        id, kind: "ncr", files: queued, measurements: [],
        record: {
          id, company_id: companyId, status: "open", severity, owner_id: null, evidence: queued.map((f) => f.path),
          title: title.trim() || "Shop-floor problem (see voice note)",
          description: `Reported from Shop-floor Lite${navigator.onLine ? "" : " (captured offline)"}. ${files.length ? `${files.length} attachment(s).` : ""}`,
        },
      });
      if (navigator.onLine) {
        try { await syncOutbox(); return router.push(`/ncr/${id}`); } catch {}
      }
      setTitle(""); setFiles([]); setSaved(true); setBusy(false);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }


  return (
    <div className="space-y-5">
      <textarea value={title} onChange={(e) => setTitle(e.target.value)} rows={2} placeholder={t(lang, "qr.placeholder")}
        className="w-full rounded-xl border bg-background/50 p-4 text-lg outline-none focus:border-primary" />
      <div className="grid grid-cols-3 gap-2">
        {SEVERITY.map(([k, l, bg]) => (
          <button key={k} type="button" onClick={() => setSeverity(k)}
            className={cn("h-16 rounded-xl text-lg font-semibold text-white transition", bg, severity === k ? "ring-4 ring-primary/60" : "opacity-50")}>{t(lang, l)}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="glass flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md text-xs text-muted-foreground hover:text-primary">
          <Camera className="size-6" />{t(lang, "qr.photo")}
          <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => (setFiles([...files, ...Array.from(e.target.files ?? [])]), (e.target.value = ""))} />
        </label>
        <VoiceNoteButton onRecorded={(f) => setFiles([...files, f])} />
        {files.map((f, i) => <Preview key={i} file={f} onRemove={() => setFiles(files.filter((_, j) => j !== i))} onEdit={() => setEditing(i)} />)}
      </div>
      {editing !== null && <PhotoAnnotator file={files[editing]} onClose={() => setEditing(null)} onSave={(f) => (setFiles(files.map((x, j) => (j === editing ? f : x))), setEditing(null))} />}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {saved && <p className="rounded-md border border-primary/40 p-3 text-sm">{t(lang, "qr.offline")}</p>}
      <Button size="lg" className="h-16 w-full text-lg" onClick={submit} disabled={busy}>{busy && <Loader2 className="animate-spin" />}{t(lang, "qr.send")}</Button>
      <p className="text-xs text-muted-foreground">{t(lang, "qr.note")}</p>
    </div>
  );
}
