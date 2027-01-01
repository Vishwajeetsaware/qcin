"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { paymentReference } from "@/lib/payment";
import { isCycle, isPaidPlan, priceFor } from "@/lib/pricing";
import { getTenant } from "@/lib/supabase/server";

// Creates a payment request (amount is computed server-side, never taken from the form) and opens its instructions page
export async function startPayment(form: FormData) {
  const plan = String(form.get("plan")), cycle = String(form.get("cycle"));
  if (!isPaidPlan(plan) || !isCycle(cycle)) throw new Error("Invalid plan");
  const { supabase, companyId } = await getTenant();
  if (!companyId) redirect("/billing");

  // Reuse an open request for the same plan instead of piling up duplicates
  const { data: open } = await supabase.from("payment_requests").select("id")
    .eq("company_id", companyId).eq("plan", plan).eq("billing_cycle", cycle).eq("status", "pending").limit(1).maybeSingle();
  if (open) redirect(`/billing/pay/${open.id}`);

  const { data, error } = await supabase.from("payment_requests")
    .insert({ company_id: companyId, plan, billing_cycle: cycle, amount: priceFor(plan, cycle), reference: paymentReference() })
    .select("id").single();
  if (error) redirect(`/billing?error=${encodeURIComponent(error.message.includes("row-level") ? "Only a company admin can start a payment." : error.message)}`);
  redirect(`/billing/pay/${data.id}`);
}

// Customer confirms they paid. Status becomes "submitted"; only the owner can approve/activate.
export async function submitTransaction(form: FormData) {
  const id = String(form.get("id")), txn = String(form.get("txn") ?? "");
  const { supabase } = await getTenant();
  const { error } = await supabase.rpc("submit_payment_reference", { req: id, txn });
  revalidatePath(`/billing/pay/${id}`);
  if (error) redirect(`/billing/pay/${id}?error=${encodeURIComponent(error.message)}`);
  redirect(`/billing/pay/${id}`);
}

// Free / Solo tier: allowed any time unless a paid period is still running (enforced in choose_free_plan)
export async function chooseFree() {
  const { supabase, companyId } = await getTenant();
  const { error } = await supabase.rpc("choose_free_plan", { cid: companyId });
  revalidatePath("/billing");
  redirect(error ? `/billing?error=${encodeURIComponent(error.message)}` : "/billing");
}
