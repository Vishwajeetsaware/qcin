"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Building2, CreditCard, Factory, Loader2, Settings2, UserPlus, Users, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

// Shown to signed-in users with no workspace (e.g. first Google sign-in without an invitation)
export function CreateWorkspace() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [code, setCode] = useState("");
  return (
    <Card className="mx-auto mt-10 max-w-lg space-y-4">
      <CardTitle className="flex items-center gap-2"><Building2 className="size-5 text-primary" />Create your company workspace</CardTitle>
      <p className="text-sm text-muted-foreground">You&apos;ll be the workspace owner and can invite your team. Waiting for an invitation from your company? Ask your admin to invite this email address — you&apos;ll join automatically.</p>
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        const { error } = await createClient().rpc("create_workspace", { cname: name });
        setBusy(false);
        if (error) return setErr(error.message);
        router.refresh();
      }}>
        <div className="space-y-1.5"><Label htmlFor="cname">Company name</Label><Input id="cname" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Mfg." /></div>
        {err && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
        <Button className="w-full" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Building2 />}Create workspace</Button>
      </form>
      <form className="space-y-3 border-t pt-4" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        const { error } = await createClient().rpc("join_workspace", { invite_code: code });
        setBusy(false);
        if (error) return setErr(error.message);
        router.refresh();
      }}>
        <div className="space-y-1.5"><Label htmlFor="icode">Or join an existing company with an invite code</Label><Input id="icode" required minLength={4} maxLength={40} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ACME-MFG-482913" /></div>
        <Button className="w-full" variant="outline" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <UserPlus />}Join workspace</Button>
      </form>
    </Card>
  );
}

const ACTIONS: [string, string, typeof Users][] = [
  ["Invite employees", "/settings?tab=users", UserPlus],
  ["Manage members & roles", "/settings?tab=users", Users],
  ["Workspace & workflows", "/settings?tab=company", Settings2],
  ["Plants & lines", "/settings?tab=plants", Factory],
  ["Plan & billing", "/billing", CreditCard],
];

// Floating management button: rendered only for the verified workspace owner (checked on the server)
export function OwnerFab() {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2 print:hidden">
      <AnimatePresence>
        {open && (
          <motion.nav initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="glass w-60 rounded-2xl p-2 shadow-xl" aria-label="Workspace management">
            <p className="px-3 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">Owner tools</p>
            {ACTIONS.map(([l, h, Icon]) => (
              <Link key={l} href={h} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition hover:bg-muted"><Icon className="size-4 text-primary" />{l}</Link>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close workspace management" : "Workspace management"} title="Workspace management"
        className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        {open ? <X className="size-5" /> : <Settings2 className="size-5" />}
      </button>
    </div>
  );
}
