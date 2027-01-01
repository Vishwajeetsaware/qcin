"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Note = { id: string; title: string; body: string | null; link: string | null; read: boolean; created_at: string };

const ago = (iso: string) => {
  const m = Math.round((Date.now() - +new Date(iso)) / 6e4);
  return m < 1 ? "now" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
};

export function NotificationBell({ userId }: { userId: string }) {
  const router = useRouter();
  const supabase = useMemo(createClient, []);
  const [notes, setNotes] = useState<Note[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = notes.filter((n) => !n.read).length;

  useEffect(() => {
    supabase.from("notifications").select("id,title,body,link,read,created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(30)
      .then(({ data }) => setNotes((data ?? []) as Note[]));
    const ch = supabase.channel(`notes-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (p) => setNotes((n) => [p.new as Note, ...n].slice(0, 30)))
      .subscribe();
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => { supabase.removeChannel(ch); document.removeEventListener("mousedown", close); };
  }, [supabase, userId]);

  const markRead = async (ids: string[]) => {
    if (!ids.length) return;
    setNotes((n) => n.map((x) => (ids.includes(x.id) ? { ...x, read: true } : x)));
    await supabase.from("notifications").update({ read: true }).in("id", ids);
  };

  return (
    <div ref={ref} className="relative">
      <Button variant="ghost" size="icon" aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`} onClick={() => setOpen(!open)}>
        <Bell />
        {unread > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white">{unread > 9 ? "9+" : unread}</motion.span>}
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }}
            className="glass absolute right-0 top-11 z-50 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              <button onClick={() => markRead(notes.filter((n) => !n.read).map((n) => n.id))} disabled={!unread} className="flex items-center gap-1 text-xs text-primary disabled:opacity-40"><CheckCheck className="size-3.5" />Mark all read</button>
            </div>
            <ul className="max-h-[26rem] divide-y overflow-y-auto">
              {notes.length === 0 ? <li className="px-4 py-10 text-center text-sm text-muted-foreground">You&apos;re all caught up. ✨</li> : notes.map((n) => (
                <li key={n.id}>
                  <button className={cn("flex w-full gap-3 px-4 py-3 text-left transition hover:bg-muted/60", !n.read && "bg-primary/5")}
                    onClick={() => { markRead([n.id]); setOpen(false); if (n.link) router.push(n.link); }}>
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{n.title}</span>
                      {n.body && <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span>}
                    </span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{ago(n.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
