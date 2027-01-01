"use client";
import { Loader2, LogOut, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

export function PortalLogin() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ busy?: boolean; ok?: boolean; error?: string }>({});
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ busy: true });
    const { error } = await createClient().auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/auth/callback?next=/portal` } });
    setState(error ? { error: error.message } : { ok: true });
  };
  return (
    <Card className="mx-auto w-full max-w-md space-y-5 p-8">
      <div>
        <h1 className="text-4xl">Customer portal</h1>
        <p className="mt-2 text-sm text-muted-foreground">Report quality issues, follow investigations and track returns — securely, in real time.</p>
      </div>
      {state.ok ? (
        <p className="rounded-md bg-primary/10 px-3 py-3 text-sm text-primary">Check your inbox — your secure sign-in link is on its way.</p>
      ) : (
        <form onSubmit={send} className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="email">Your work email</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@customer.com" /></div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <Button size="lg" className="w-full" disabled={state.busy}>{state.busy ? <Loader2 className="animate-spin" /> : <Mail />}Email me a sign-in link</Button>
        </form>
      )}
    </Card>
  );
}

export function PortalSignOut() {
  const router = useRouter();
  return (
    <Button variant="ghost" size="icon" aria-label="Sign out" onClick={async () => (await createClient().auth.signOut(), router.refresh())}><LogOut /></Button>
  );
}
