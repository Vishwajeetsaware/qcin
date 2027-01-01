"use client";
import { FileText, Loader2, Paperclip } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { complaintFilePath } from "@/lib/customer";
import { createClient } from "@/lib/supabase/client";

export function ComplaintFiles({ companyId, complaintId, files }: { companyId: string; complaintId: string; files: { name: string; url: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    setError("");
    const storage = createClient().storage.from("evidence");
    for (const f of Array.from(list)) {
      const { error } = await storage.upload(complaintFilePath(companyId, complaintId, f), f);
      if (error) setError(error.message);
    }
    setBusy(false);
    router.refresh();
  };

  return (
    <Card className="space-y-3">
      <CardTitle className="flex items-center gap-2"><Paperclip className="size-4" />Attachments <span className="opacity-60">({files.length})</span></CardTitle>
      {files.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {files.map((f) => (
            <a key={f.url} href={f.url} target="_blank" rel="noreferrer" title={f.name} className="group aspect-square overflow-hidden rounded-md border transition hover:opacity-80">
              {/\.(png|jpe?g|webp|gif|heic)$/i.test(f.name) ? <img src={f.url} alt={f.name} className="size-full object-cover" />
                : <span className="flex size-full flex-col items-center justify-center gap-1 p-1 text-center text-[10px] text-muted-foreground"><FileText className="size-5" /><span className="line-clamp-2 break-all">{f.name}</span></span>}
            </a>
          ))}
        </div>
      )}
      <label className="glass flex cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm text-muted-foreground transition hover:text-primary">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Paperclip className="size-4" />}Add photos or files
        <input type="file" multiple accept="image/*,video/*,application/pdf" hidden disabled={busy} onChange={(e) => upload(e.target.files)} />
      </label>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </Card>
  );
}
