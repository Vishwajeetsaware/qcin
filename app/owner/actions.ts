"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bhMail, ownerMail, sendMail } from "@/lib/mailer";
import { checkOwnerCredentials, endOwnerSession, ownerDb, requireOwner, startOwnerSession } from "@/lib/owner";
import { isCycle, isPaidPlan } from "@/lib/pricing";
import { SITE_URL } from "@/lib/utils";

const DAY = 86_400_000;
const done = (msg: string) => { revalidatePath("/owner"); redirect(`/owner?msg=${encodeURIComponent(msg)}`); };
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// ---------- session ----------
export async function ownerLogin(form: FormData) {
  if (!checkOwnerCredentials(str(form, "username"), String(form.get("password") ?? ""))) {
    await new Promise((r) => setTimeout(r, 1200)); // slow down guessing
    redirect("/owner?error=1");
  }
  await startOwnerSession();
  redirect("/owner");
}

export async function ownerLogout() {
  await endOwnerSession();
  redirect("/owner");
}

// ---------- helpers ----------
async function adminEmails(companyIds: string[]) {
  const db = ownerDb();
  const { data } = await db.from("memberships").select("user_id").in("company_id", companyIds).eq("role", "company_admin");
  const emails = await Promise.all((data ?? []).map(async (m) => (await db.auth.admin.getUserById(m.user_id)).data.user?.email));
  return [...new Set(emails.filter(Boolean) as string[])];
}

// Extends from the later of "now" and the current expiry, so early renewals don't lose days
const extendFrom = (current: string | null, ms: number) =>
  new Date(Math.max(Date.now(), current ? new Date(current).getTime() : 0) + ms).toISOString();

async function nextInvoiceNumber() {
  const ym = new Date().toISOString().slice(0, 7).replace("-", "");
  const { count } = await ownerDb().from("invoices").select("id", { count: "exact", head: true }).like("number", `INV-${ym}-%`);
  return `INV-${ym}-${String((count ?? 0) + 1).padStart(4, "0")}`;
}

// ---------- subscriptions ----------
export async function toggleSubscription(form: FormData) {
  await requireOwner();
  const id = str(form, "company_id"), enable = str(form, "enable") === "1";
  const { error } = await ownerDb().from("subscriptions").update({ status: enable ? "active" : "disabled" }).eq("company_id", id);
  done(error ? `Error: ${error.message}` : enable ? "Subscription enabled" : "Subscription disabled");
}

export async function extendSubscription(form: FormData) {
  await requireOwner();
  const id = str(form, "company_id"), days = Math.min(Math.max(Number(form.get("days")) || 0, 1), 3650);
  const db = ownerDb();
  const { data: s } = await db.from("subscriptions").select("status,current_period_end,free_until").eq("company_id", id).single();
  if (!s) return done("Error: subscription not found");
  const paid = s.status === "active" || s.status === "disabled" || s.status === "expired";
  const patch = paid
    ? { current_period_end: extendFrom(s.current_period_end, days * DAY), ...(s.status === "expired" ? { status: "active" } : {}) }
    : { free_until: extendFrom(s.free_until, days * DAY), trial_ends_at: extendFrom(s.free_until, days * DAY) };
  const { error } = await db.from("subscriptions").update(patch).eq("company_id", id);
  done(error ? `Error: ${error.message}` : `Extended by ${days} days`);
}

// ---------- customers ----------
export async function addCustomer(form: FormData) {
  await requireOwner();
  const name = str(form, "name"), email = str(form, "email").toLowerCase(), plan = str(form, "plan"), cycle = str(form, "cycle");
  const months = Math.min(Math.max(Number(form.get("months")) || 1, 1), 36);
  if (!name || !email.includes("@") || !isPaidPlan(plan) || !isCycle(cycle)) return done("Error: fill in all fields");
  const db = ownerDb();

  const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "company"}-${crypto.randomUUID().slice(0, 4)}`;
  const { data: co, error } = await db.from("companies").insert({ name, slug }).select("id,customer_code").single();
  if (error) return done(`Error: ${error.message}`);

  // The insert trigger created a trial row; activate it (service role bypasses the upgrade lock)
  await db.from("subscriptions").update({ plan, billing_cycle: cycle, status: "active", current_period_end: new Date(Date.now() + months * 30 * DAY).toISOString() }).eq("company_id", co.id);

  // Invite the customer admin (or attach an existing account)
  let userId: string | undefined;
  const inv = await db.auth.admin.inviteUserByEmail(email, { redirectTo: `${SITE_URL}/auth/callback?next=/dashboard`, data: { full_name: name } });
  if (inv.data.user) userId = inv.data.user.id;
  else {
    const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
    userId = list?.users.find((u) => u.email?.toLowerCase() === email)?.id;
  }
  if (userId) await db.from("memberships").upsert({ company_id: co.id, user_id: userId, role: "company_admin" });
  done(`Added ${co.customer_code}${userId ? "" : " (invite failed — add the admin manually)"}`);
}

// ---------- payments ----------
export async function decidePayment(form: FormData) {
  await requireOwner();
  const id = str(form, "id"), approve = str(form, "approve") === "1", note = str(form, "note") || null;
  const db = ownerDb();
  const { data: r } = await db.from("payment_requests").select("*, companies(name)").eq("id", id).single();
  if (!r || r.status === "approved" || r.status === "rejected") return done("Error: request already processed");

  if (!approve) {
    await db.from("payment_requests").update({ status: "rejected", owner_note: note, decided_at: new Date().toISOString() }).eq("id", id);
    return done(`Rejected ${r.reference}`);
  }

  const { data: s } = await db.from("subscriptions").select("current_period_end,status").eq("company_id", r.company_id).single();
  const months = r.billing_cycle === "annual" ? 12 : 1;
  const base = s?.status === "active" ? s.current_period_end : null;
  const { error } = await db.from("subscriptions").update({
    plan: r.plan, billing_cycle: r.billing_cycle, status: "active", current_period_end: extendFrom(base, months * 30 * DAY),
  }).eq("company_id", r.company_id);
  if (error) return done(`Error: ${error.message}`);
  await db.from("payment_requests").update({ status: "approved", owner_note: note, decided_at: new Date().toISOString() }).eq("id", id);

  const company = (r.companies as { name: string } | null)?.name ?? "Customer";
  await db.from("invoices").insert({
    number: await nextInvoiceNumber(), company_id: r.company_id, bill_to: company, amount: r.amount, payment_request_id: r.id,
    description: `QCIN ${r.plan} plan — ${r.billing_cycle} subscription (ref ${r.reference}, txn ${r.txn_ref ?? "—"})`,
  });
  for (const to of await adminEmails([r.company_id]))
    await sendMail(ownerMail(to, "Your QCIN payment is verified", `We have received your payment (reference ${r.reference}). Your ${r.plan} plan is now active.\n\nThank you for choosing QCIN.`));
  done(`Approved ${r.reference} — plan activated`);
}

// ---------- email + invoices ----------
export async function emailCustomers(form: FormData) {
  await requireOwner();
  const ids = form.getAll("ids").map(String), subject = str(form, "subject"), body = str(form, "body");
  if (!ids.length || !subject || !body) return done("Error: pick recipients and write a subject and message");
  const to = await adminEmails(ids);
  const results = await Promise.all(to.map((t) => sendMail(ownerMail(t, subject, body))));
  if (results.includes("disabled")) return done("Error: RESEND_API_KEY is not configured");
  done(`Sent ${results.filter((x) => x === "sent").length}/${to.length} emails`);
}

export async function createInvoice(form: FormData) {
  await requireOwner();
  const company_id = str(form, "company_id") || null, bill_to = str(form, "bill_to"), description = str(form, "description");
  const amount = Math.round(Number(form.get("amount")));
  if (!bill_to || !description || !(amount > 0)) return done("Error: fill in all invoice fields");
  const { error } = await ownerDb().from("invoices").insert({ number: await nextInvoiceNumber(), company_id, bill_to, description, amount });
  done(error ? `Error: ${error.message}` : "Invoice created — download it below");
}


// ---------- Business Helper orders (manual UPI verification) ----------
// Approve only after checking the real bank/UPI statement for this amount + reference. A screenshot is never proof on its own.
export async function decideBhOrder(form: FormData) {
  await requireOwner();
  const id = str(form, "id"), approve = str(form, "approve") === "1", note = str(form, "note") || null;
  const db = ownerDb();
  const { data: o } = await db.from("bh_orders").select("reference,access_token,email,name,item_id,status").eq("id", id).single();
  if (!o || o.status === "paid") return done("Error: order not found or already paid");
  const { error } = await db.from("bh_orders").update({ status: approve ? "paid" : "rejected", owner_note: note, decided_at: new Date().toISOString() }).eq("id", id);
  if (error) return done(`Error: ${error.message}`);
  await sendMail(bhMail(o.email, approve ? `Payment verified — order ${o.reference}` : `Payment not verified — order ${o.reference}`,
    approve ? [`Hi ${o.name}, your payment for order ${o.reference} has been verified.`, "Your downloads (or service details) are on your order page."]
            : [`Hi ${o.name}, we could not match your payment for order ${o.reference}${note ? `: ${note}` : "."}`, "If you have paid, please re-submit the correct UPI transaction ID on your order page."],
    ["Open my order", `${SITE_URL}/business-helper/order/${o.access_token}`]));
  done(`${approve ? "Verified" : "Rejected"} ${o.reference}`);
}

// Explicit approve/reject actions: the submitter button's name/value is not reliably sent with server-action forms
const withApprove = (f: FormData, v: "1" | "0") => (f.set("approve", v), f);
export async function approvePayment(f: FormData) { return decidePayment(withApprove(f, "1")); }
export async function rejectPayment(f: FormData) { return decidePayment(withApprove(f, "0")); }
export async function approveBhOrder(f: FormData) { return decideBhOrder(withApprove(f, "1")); }
export async function rejectBhOrder(f: FormData) { return decideBhOrder(withApprove(f, "0")); }
