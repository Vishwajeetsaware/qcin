"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, Mail, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

const schema = z.object({
  email: z.string().email("Enter a valid work email"),
  password: z.string().optional(),
  full_name: z.string().optional(),
  company: z.string().optional(),
});
type Values = z.infer<typeof schema>;

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const supabase = createClient();
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("next");
  const next = raw && /^\/(?![/\\])/.test(raw) ? raw : mode === "signup" ? (params.get("plan") === "free" ? "/billing" : "/launchpad") : "/dashboard"; // same-origin paths only; new sign-ups start on the Launchpad (Free sign-ups on billing to pick Free)
  const [magic, setMagic] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: params.get("email") ?? "" } }); // ?email= prefilled from invitation links
  const redirectTo = () => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const onSubmit = async (v: Values) => {
    setMsg(null);
    if (mode === "signup" && (!v.password || v.password.length < 8)) return setMsg({ ok: false, text: "Password needs at least 8 characters." });
    const { error } = magic
      ? await supabase.auth.signInWithOtp({ email: v.email, options: { emailRedirectTo: redirectTo() } })
      : mode === "signup"
        ? await supabase.auth.signUp({
            email: v.email, password: v.password!,
            options: { emailRedirectTo: redirectTo(), data: { full_name: v.full_name, company: v.company } },
          })
        : await supabase.auth.signInWithPassword({ email: v.email, password: v.password ?? "" });
    if (error) return setMsg({ ok: false, text: error.message });
    if (magic || mode === "signup") return setMsg({ ok: true, text: "Check your inbox — your secure link is on its way." });
    router.replace(next);
    router.refresh();
  };

  const google = () => supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="glass w-full max-w-md rounded-2xl p-8">
      <h1 className="text-4xl">{mode === "login" ? "Welcome back" : "Start your quality journey"}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {mode === "login" ? "Sign in to your quality command center." : "Create your workspace in under a minute. No credit card."}
      </p>

      <Button variant="outline" className="mt-6 w-full" onClick={google} type="button">
        <svg viewBox="0 0 24 24" className="size-4"><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1a5.98 5.98 0 0 1 0-11.96c1.84 0 3.07.78 3.78 1.46l2.58-2.48C16.7 3.64 14.56 2.7 12 2.7a9.3 9.3 0 0 0 0 18.6c5.37 0 8.93-3.77 8.93-9.08 0-.61-.07-1.08-.16-1.54z" /></svg>
        Continue with Google
      </Button>
      <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {mode === "signup" && !magic && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="full_name">Full name</Label><Input id="full_name" {...register("full_name")} placeholder="Ada Lovelace" /></div>
            <div className="space-y-1.5"><Label htmlFor="company">Company</Label><Input id="company" {...register("company")} placeholder="Acme Mfg." /></div>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">Work email</Label>
          <Input id="email" type="email" autoComplete="email" {...register("email")} placeholder="you@company.com" />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        {!magic && (
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} {...register("password")} placeholder="••••••••" />
          </div>
        )}
        {msg && <p className={`rounded-md px-3 py-2 text-sm ${msg.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>{msg.text}</p>}
        <Button className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" /> : magic ? <Mail /> : <ArrowRight />}
          {magic ? "Send magic link" : mode === "login" ? "Sign in" : "Create workspace"}
        </Button>
      </form>

      <button type="button" onClick={() => setMagic(!magic)} className="mt-4 flex w-full items-center justify-center gap-1.5 text-xs text-muted-foreground transition hover:text-primary">
        <Sparkles className="size-3.5" />{magic ? "Use a password instead" : "Email me a magic link instead"}
      </button>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {mode === "login" ? "New to QCIN? " : "Already have an account? "}
        <Link href={mode === "login" ? "/signup" : "/login"} className="font-medium text-primary hover:underline">
          {mode === "login" ? "Create a workspace" : "Sign in"}
        </Link>
      </p>
    </motion.div>
  );
}
