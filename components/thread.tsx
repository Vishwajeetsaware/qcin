"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Lock, MessagesSquare, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Message } from "@/lib/customer";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Props = { complaintId: string; companyId: string; messages: Message[]; mode: "staff" | "portal" };

export function Thread({ complaintId, companyId, messages, mode }: Props) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    const ch = supabase
      .channel(`thread-${complaintId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "complaint_messages", filter: `complaint_id=eq.${complaintId}` }, () => router.refresh())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [complaintId, router]);

  const send = async () => {
    if (!body.trim()) return;
    setBusy(true);
    const { error } = await createClient().from("complaint_messages").insert({
      company_id: companyId, complaint_id: complaintId, body: body.trim(), internal: mode === "staff" && internal, from_customer: mode === "portal",
    });
    setBusy(false);
    setError(error?.message ?? "");
    if (!error) (setBody(""), router.refresh());
  };

  const mine = (m: Message) => (mode === "portal" ? m.from_customer : !m.from_customer);

  return (
    <div className="space-y-4">
      {messages.length === 0 ? (
        <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
          <MessagesSquare className="mx-auto mb-2 size-6 text-primary" />
          {mode === "staff" ? "No replies yet — the SLA clock is ticking. Say hello." : "Our quality team will reply here. You'll see updates in real time."}
        </div>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {messages.map((m) => (
              <motion.li key={m.id} layout initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn("flex", mine(m) && "justify-end")}>
                <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
                  m.internal ? "border border-dashed border-amber-500/40 bg-amber-500/10" : mine(m) ? "rounded-br-sm bg-primary text-primary-foreground" : "glass rounded-bl-sm")}>
                  <p className={cn("mb-0.5 flex items-center gap-1 text-[11px] font-medium", mine(m) && !m.internal ? "text-primary-foreground/75" : "text-muted-foreground")}>
                    {m.internal && <Lock className="size-3" />}{m.internal ? "Internal note" : m.from_customer ? "Customer" : "Quality team"} · {new Date(m.created_at).toLocaleString()}
                  </p>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      <div className={cn("glass rounded-lg p-2 transition", internal && "ring-1 ring-amber-500/40")}>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && send()}
          placeholder={internal ? "Internal note — never visible to the customer" : mode === "staff" ? "Reply to the customer…" : "Write a message…"}
          className="w-full resize-none bg-transparent p-2 text-sm outline-none" />
        <div className="flex items-center justify-between gap-2">
          {mode === "staff" ? (
            <label className="flex items-center gap-2 px-2 text-xs text-muted-foreground"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} className="accent-amber-500" />Internal note</label>
          ) : <span className="px-2 text-xs text-muted-foreground">Ctrl + Enter to send</span>}
          <Button size="sm" onClick={send} disabled={busy || !body.trim()}>{busy ? <Loader2 className="animate-spin" /> : <Send />}{internal ? "Add note" : "Send"}</Button>
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
