import { LockKeyhole, LogOut } from "lucide-react";
import { InvoicePdfButton } from "@/components/owner/invoice-pdf";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { isOwner, ownerDb } from "@/lib/owner";
import { PAYMENT_STATUS } from "@/lib/payment";
import { PLANS, inr } from "@/lib/pricing";
import { CONTACT_EMAIL, CONTACT_LOCATION } from "@/lib/utils";
import { addCustomer, approveBhOrder, approvePayment, createInvoice, rejectBhOrder, rejectPayment, emailCustomers, extendSubscription, ownerLogin, ownerLogout, toggleSubscription } from "./actions";

type Sub = { plan: string; status: string; billing_cycle: string | null; created_at: string | null; current_period_end: string | null; free_until: string | null };
type Row = { id: string; name: string; customer_code: string; created_at: string; subscriptions: Sub | null; memberships: { count: number }[]; inspections: { count: number }[]; ncrs: { count: number }[] };

const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const planName = (id?: string) => PLANS.find((p) => p.id === id)?.name ?? id ?? "—";
// Simplified status for the owner: active / trial / disabled / expired
const expiryOf = (s: Sub | null) => (s ? (s.status === "active" || s.status === "disabled" ? s.current_period_end : s.free_until) : null);
function statusOf(s: Sub | null) {
  if (!s) return "none";
  if (s.status === "disabled" || s.status === "cancelled") return "disabled";
  const exp = expiryOf(s);
  if (exp && new Date(exp) < new Date()) return "expired";
  return s.status === "active" ? "active" : "trial";
}
const BADGE: Record<string, string> = { active: "bg-emerald-500/15 text-emerald-500", trial: "bg-sky-500/15 text-sky-500", disabled: "bg-red-500/15 text-red-500", expired: "bg-amber-500/15 text-amber-500", none: "bg-muted" };
const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm";

function Login({ error }: { error: boolean }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <Card className="w-full max-w-sm p-8">
        <LockKeyhole className="size-8 text-primary" />
        <h1 className="mt-4 font-sans text-2xl font-semibold">Owner Access Only</h1>
        <p className="mt-1 text-sm text-muted-foreground">Restricted area.</p>
        <form action={ownerLogin} className="mt-6 space-y-4">
          <div><Label htmlFor="u">Username</Label><Input id="u" name="username" autoComplete="username" required /></div>
          <div><Label htmlFor="p">Password</Label><Input id="p" name="password" type="password" autoComplete="current-password" required /></div>
          {error && <p className="text-sm text-destructive">Invalid username or password.</p>}
          <Button type="submit" className="w-full">Sign in</Button>
        </form>
      </Card>
    </main>
  );
}

export default async function OwnerPage({ searchParams }: { searchParams: Promise<{ error?: string; msg?: string; q?: string }> }) {
  const { error, msg, q } = await searchParams;
  if (!(await isOwner())) return <Login error={!!error} />;

  const db = ownerDb();
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const [{ data: companies }, { data: payments }, { data: invoices }, { data: revenue }, { data: bh }] = await Promise.all([
    db.from("companies").select("id,name,customer_code,created_at,subscriptions(plan,status,billing_cycle,created_at,current_period_end,free_until),memberships(count),inspections(count),ncrs(count)").order("created_at", { ascending: false }),
    db.from("payment_requests").select("*, companies(name,customer_code)").in("status", ["submitted", "pending"]).order("created_at", { ascending: false }).limit(50),
    db.from("invoices").select("*, companies(customer_code)").order("issued_at", { ascending: false }).limit(20),
    db.from("payment_requests").select("amount").eq("status", "approved").gte("decided_at", monthStart),
    db.from("bh_orders").select("id,reference,item_id,amount,name,email,txn_ref,screenshot_path,status,created_at").in("status", ["pending_verification", "pending_payment"]).order("created_at", { ascending: false }).limit(50),
  ]);
  // Screenshots live in a private bucket: short-lived signed links for the owner only
  const shots = (bh ?? []).map((o) => o.screenshot_path).filter(Boolean) as string[];
  const { data: signed } = shots.length ? await db.storage.from("bh-evidence").createSignedUrls(shots, 600) : { data: [] };
  const shotUrl = new Map((signed ?? []).map((x) => [x.path, x.signedUrl]));
  const rows = ((companies ?? []) as unknown as Row[]).filter((c) => !q || `${c.name} ${c.customer_code}`.toLowerCase().includes(q.toLowerCase()));
  const all = (companies ?? []) as unknown as Row[];
  const soon = Date.now() + 7 * 86_400_000;
  const stats = [
    ["Total customers", all.length],
    ["Active (paid)", all.filter((c) => statusOf(c.subscriptions) === "active").length],
    ["On trial", all.filter((c) => statusOf(c.subscriptions) === "trial").length],
    ["Expiring in 7 days", all.filter((c) => { const e = expiryOf(c.subscriptions); return e && new Date(e).getTime() < soon && new Date(e).getTime() > Date.now(); }).length],
    ["Revenue this month", inr((revenue ?? []).reduce((a, r) => a + r.amount, 0))],
    ["Payments to verify", (payments ?? []).filter((p) => p.status === "submitted").length],
  ] as const;

  return (
    <main className="mx-auto max-w-7xl space-y-8 p-4 sm:p-8">
      <header className="flex items-center justify-between">
        <div><p className="text-xs uppercase tracking-widest text-primary">QCIN</p><h1 className="font-sans text-2xl font-semibold">Owner console</h1></div>
        <form action={ownerLogout}><Button variant="outline" size="sm"><LogOut className="size-4" />Sign out</Button></form>
      </header>
      {msg && <p className={`rounded-md border p-3 text-sm ${msg.startsWith("Error") ? "border-destructive text-destructive" : "border-primary/40"}`}>{msg}</p>}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {stats.map(([k, v]) => <Card key={k} className="p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="mt-1 text-2xl font-semibold">{v}</p></Card>)}
      </section>

      {/* Payment verification queue — the ONLY way a paid plan gets activated */}
      <Card className="p-5">
        <h2 className="font-sans text-lg font-semibold">Payments to verify</h2>
        {!payments?.length ? <p className="mt-2 text-sm text-muted-foreground">Nothing pending.</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-2">Reference</th><th>Customer</th><th>Plan</th><th>Amount</th><th>Txn / UTR</th><th>Status</th><th>Decision</th></tr></thead>
              <tbody>{payments.map((p) => (
                <tr key={p.id} className="border-t align-top">
                  <td className="p-2 font-mono">{p.reference}</td>
                  <td>{p.companies?.name}<br /><span className="text-xs text-muted-foreground">{p.companies?.customer_code}</span></td>
                  <td>{planName(p.plan)} · {p.billing_cycle}</td><td>{inr(p.amount)}</td>
                  <td className="font-mono">{p.txn_ref ?? "—"}</td><td>{PAYMENT_STATUS[p.status]}</td>
                  <td>
                    <form action={approvePayment} className="flex flex-wrap items-center gap-1 py-1">
                      <input type="hidden" name="id" value={p.id} />
                      <input name="note" placeholder="Note (optional)" className="h-8 w-32 rounded border bg-transparent px-2 text-xs" />
                      <button formAction={approvePayment} className="h-8 rounded bg-emerald-600 px-2 text-xs text-white">Approve</button>
                      <button formAction={rejectPayment} className="h-8 rounded border px-2 text-xs">Reject</button>
                    </form>
                  </td>
                </tr>))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Business Helper orders — approve ONLY after finding the payment in the bank / UPI statement */}
      <Card className="p-5">
        <h2 className="font-sans text-lg font-semibold">Business Helper orders</h2>
        <p className="text-xs text-muted-foreground">Check your bank / UPI app for the exact amount and reference before approving. Screenshots are not proof.</p>
        {!bh?.length ? <p className="mt-2 text-sm text-muted-foreground">No open orders.</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-2">Reference</th><th>Buyer</th><th>Item</th><th>Amount</th><th>Txn / UTR</th><th>Screenshot</th><th>Decision</th></tr></thead>
              <tbody>{bh.map((o) => (
                <tr key={o.id} className="border-t align-top">
                  <td className="p-2 font-mono">{o.reference}</td>
                  <td>{o.name}<br /><span className="text-xs text-muted-foreground">{o.email}</span></td>
                  <td>{o.item_id}</td><td>₹{o.amount}</td>
                  <td className="font-mono">{o.txn_ref ?? <span className="text-muted-foreground">not paid yet</span>}</td>
                  <td>{o.screenshot_path && shotUrl.get(o.screenshot_path) ? <a href={shotUrl.get(o.screenshot_path)!} target="_blank" rel="noreferrer" className="text-primary hover:underline">View</a> : "—"}</td>
                  <td>{o.status === "pending_verification" ? (
                    <form action={approveBhOrder} className="flex flex-wrap items-center gap-1 py-1">
                      <input type="hidden" name="id" value={o.id} />
                      <input name="note" placeholder="Note (optional)" className="h-8 w-32 rounded border bg-transparent px-2 text-xs" />
                      <button formAction={approveBhOrder} className="h-8 rounded bg-emerald-600 px-2 text-xs text-white">Verified</button>
                      <button formAction={rejectBhOrder} className="h-8 rounded border px-2 text-xs">Reject</button>
                    </form>) : <span className="text-xs text-muted-foreground">Awaiting buyer</span>}</td>
                </tr>))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Customers */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-sans text-lg font-semibold">Customers</h2>
          <form className="flex gap-2"><Input name="q" defaultValue={q} placeholder="Search name or ID" className="h-9 w-56" /><Button size="sm" variant="outline">Search</Button></form>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-2"><span className="sr-only">Select</span></th><th>Customer / ID</th><th>Plan</th><th>Status</th><th>Start</th><th>Expiry</th><th>Usage (users · insp. · NCR)</th><th>Actions</th></tr></thead>
            <tbody>{rows.map((c) => {
              const s = c.subscriptions, st = statusOf(s);
              return (
                <tr key={c.id} className="border-t">
                  <td className="p-2"><input type="checkbox" name="ids" value={c.id} form="email-form" aria-label={`Select ${c.name}`} /></td>
                  <td>{c.name}<br /><span className="font-mono text-xs text-muted-foreground">{c.customer_code}</span></td>
                  <td>{planName(s?.plan)}{s?.billing_cycle ? ` · ${s.billing_cycle}` : ""}</td>
                  <td><span className={`rounded-full px-2 py-0.5 text-xs ${BADGE[st]}`}>{st}</span></td>
                  <td>{fmt(s?.created_at ?? c.created_at)}</td><td>{fmt(expiryOf(s))}</td>
                  <td>{c.memberships[0]?.count ?? 0} · {c.inspections[0]?.count ?? 0} · {c.ncrs[0]?.count ?? 0}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1 py-1">
                      <form action={toggleSubscription}>
                        <input type="hidden" name="company_id" value={c.id} /><input type="hidden" name="enable" value={st === "disabled" ? "1" : "0"} />
                        <button className={`h-8 rounded px-2 text-xs ${st === "disabled" ? "bg-emerald-600 text-white" : "border border-red-500/50 text-red-500"}`}>{st === "disabled" ? "Enable" : "Disable"}</button>
                      </form>
                      <form action={extendSubscription} className="flex gap-1">
                        <input type="hidden" name="company_id" value={c.id} />
                        <select name="days" className="h-8 rounded border bg-transparent text-xs" aria-label="Extend by"><option value="7">+7d</option><option value="30">+30d</option><option value="90">+90d</option><option value="365">+1y</option></select>
                        <button className="h-8 rounded border px-2 text-xs">Extend</button>
                      </form>
                    </div>
                  </td>
                </tr>);
            })}</tbody>
          </table>
          {!rows.length && <p className="p-4 text-sm text-muted-foreground">No customers found.</p>}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-sans text-lg font-semibold">Add customer & activate</h2>
          <form action={addCustomer} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><Label>Company name</Label><Input name="name" required /></div>
            <div><Label>Admin email</Label><Input name="email" type="email" required /></div>
            <div><Label>Plan</Label><select name="plan" className={sel}><option value="starter">Starter</option><option value="professional">Professional</option></select></div>
            <div><Label>Billing</Label><select name="cycle" className={sel}><option value="monthly">Monthly</option><option value="annual">Annual</option></select></div>
            <div><Label>Active for (months)</Label><Input name="months" type="number" min={1} max={36} defaultValue={1} /></div>
            <div className="flex items-end"><Button type="submit" className="w-full">Add & activate</Button></div>
          </form>
          <p className="mt-2 text-xs text-muted-foreground">An invitation email is sent to the admin; they join as Company admin.</p>
        </Card>

        <Card className="p-5">
          <h2 className="font-sans text-lg font-semibold">Email customers</h2>
          <form id="email-form" action={emailCustomers} className="mt-4 space-y-3">
            <p className="text-xs text-muted-foreground">Tick customers in the table above; the message goes to each company&apos;s admins.</p>
            <Input name="subject" placeholder="Subject" required />
            <textarea name="body" required rows={5} placeholder="Message (blank line = new paragraph)" className="w-full rounded-md border bg-background/50 p-3 text-sm" />
            <Button type="submit">Send</Button>
          </form>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="font-sans text-lg font-semibold">Invoices</h2>
        <form action={createInvoice} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto_auto]">
          <select name="company_id" className={sel} aria-label="Customer"><option value="">— Customer (optional) —</option>{all.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.customer_code})</option>)}</select>
          <Input name="bill_to" placeholder="Bill to (name, GSTIN, address)" required />
          <Input name="description" placeholder="Description" required />
          <Input name="amount" type="number" min={1} placeholder="Amount ₹" required className="w-32" />
          <Button type="submit">Create</Button>
        </form>
        <ul className="mt-4 divide-y text-sm">
          {(invoices ?? []).map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="font-mono">{i.number}</span><span className="flex-1 truncate">{i.bill_to} — {i.description}</span>
              <span>{inr(i.amount)}</span><span className="text-muted-foreground">{fmt(i.issued_at)}</span>
              <InvoicePdfButton inv={{ ...i, customer_code: i.companies?.customer_code }} seller={{ name: process.env.NEXT_PUBLIC_BUSINESS_LEGAL_NAME || "QCIN", address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || CONTACT_LOCATION, email: CONTACT_EMAIL }} />
            </li>))}
        </ul>
      </Card>
    </main>
  );
}
