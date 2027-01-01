import { Gift, Lock, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SALES_MAIL } from "@/components/site-chrome";
import { Card } from "@/components/ui/card";
import { FREE_LIMITS, PLANS, inr, isPaidPlan, priceFor } from "@/lib/pricing";
import { PAYMENT_STATUS } from "@/lib/payment";
import { getTenant } from "@/lib/supabase/server";
import { chooseFree, startPayment } from "./actions";

export const metadata: Metadata = { title: "Plan & billing" };
export const dynamic = "force-dynamic";

const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
const STATUS: Record<string, string> = { trialing: "Free trial", launch_offer: "Launch offer", active: "Active", expired: "Expired", cancelled: "Cancelled", disabled: "Paused" };

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { supabase, companyId } = await getTenant();
  const { data: payments } = await supabase.from("payment_requests")
    .select("id,plan,billing_cycle,amount,reference,status,created_at").eq("company_id", companyId ?? "").order("created_at", { ascending: false }).limit(10);
  const { data: sub } = await supabase.from("subscriptions")
    .select("plan,status,billing_cycle,trial_ends_at,free_until,upgrade_locked_until,current_period_end").eq("company_id", companyId ?? "").maybeSingle();
  const current = PLANS.find((p) => p.id === sub?.plan);
  const locked = sub?.upgrade_locked_until && new Date(sub.upgrade_locked_until) > new Date();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-4xl">Plan & billing</h1>

      <Card className="p-6">
        <p className="text-sm text-muted-foreground">Current plan</p>
        {sub ? (
          <>
            <p className="mt-1 text-2xl font-semibold">{current?.name ?? sub.plan} <span className="ml-2 rounded-full bg-muted px-2 py-0.5 align-middle text-xs font-normal">{STATUS[sub.status] ?? sub.status}</span></p>
            {current && <p className="mt-1 text-sm text-muted-foreground">{current.plants} · {current.users}</p>}
            {sub.status === "launch_offer" && <p className="mt-3 flex items-center gap-2 text-sm"><Gift className="size-4 text-primary" />Starter is free until {fmt(sub.free_until)} under the website launch offer.</p>}
            {sub.status === "trialing" && <p className="mt-3 text-sm text-muted-foreground">Free trial ends {fmt(sub.trial_ends_at)}.</p>}
            {sub.status === "active" && sub.current_period_end && <p className="mt-3 text-sm text-muted-foreground">Paid {sub.billing_cycle} — access until {fmt(sub.current_period_end)}.</p>}
          </>
        ) : <p className="mt-1 text-sm text-muted-foreground">Billing isn&apos;t set up for this workspace yet.</p>}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {PLANS.filter((p) => isPaidPlan(p.id) || p.id === "enterprise").map((p) => (
          <Card key={p.id} className="p-6">
            <h2 className="font-sans text-lg font-semibold">{p.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{p.plants} · {p.users}</p>
            <p className="mt-3 text-sm">{isPaidPlan(p.id) ? `${inr(priceFor(p.id, "monthly"))}/month or ${inr(priceFor(p.id, "annual"))}/year` : "Custom pricing"}</p>
            {locked && p.id !== "starter"
              ? <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Lock className="size-4" />Available from {fmt(sub!.upgrade_locked_until)}</p>
              : isPaidPlan(p.id)
                ? <form action={startPayment} className="mt-4 flex flex-wrap gap-2">
                    <input type="hidden" name="plan" value={p.id} />
                    <button name="cycle" value="monthly" className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Pay monthly</button>
                    <button name="cycle" value="annual" className="rounded-md border px-3 py-2 text-sm font-medium hover:border-primary">Pay annually</button>
                  </form>
                : <a href={SALES_MAIL} className="mt-4 inline-block text-sm font-medium text-primary hover:underline">Contact sales to discuss Enterprise</a>}
          </Card>
        ))}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {sub && sub.plan !== "free" && (
        <form action={chooseFree} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm">
          <span><strong>Free / Solo</strong> — {FREE_LIMITS.users} users, 1 plant, {FREE_LIMITS.inspectionsPerMonth} inspections/month, free forever. Your data is kept.</span>
          <button className="rounded-md border px-3 py-2 font-medium hover:border-primary">Switch to Free</button>
        </form>
      )}

      {!!payments?.length && (
        <Card className="p-6">
          <h2 className="font-sans text-lg font-semibold">Payments</h2>
          <ul className="mt-3 divide-y text-sm">
            {payments.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/billing/pay/${x.id}`} className="font-mono text-primary hover:underline">{x.reference}</Link>
                <span>{PLANS.find((p) => p.id === x.plan)?.name} · {x.billing_cycle} · {inr(x.amount)}</span>
                <span className="text-muted-foreground">{PAYMENT_STATUS[x.status]} · {fmt(x.created_at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <p className="flex items-start gap-2 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        Pay by UPI or bank transfer using your unique payment reference, then submit the transaction ID. Every payment is verified manually by our team before your plan is activated. <Link href="/pricing" className="text-primary hover:underline">Compare plans</Link>
      </p>
    </div>
  );
}
