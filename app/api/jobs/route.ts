import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { postWebhook, sendCallMeBot, sendTelegram, sendWhatsApp, whatsappConfigured } from "@/lib/channels";
import { eightDPdf } from "@/lib/eight-d-pdf";
import { pushToUsers } from "@/lib/push";
import { digestMail, eightDMail, escalationMail, sendMail, type DigestStats } from "@/lib/mailer";
import { SITE_URL } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 60;

// Called by pg_net (instant kick after each event) and pg_cron every 5 minutes. Each step is bounded so a run stays < 60s.
async function handler(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is not configured" }, { status: 500 });
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });

  const result: Record<string, unknown> = {};
  for (const [name, step] of [["push", pushNotifications], ["outbox", outbox], ["eightD", eightD], ["escalations", escalations], ["digests", digests]] as const) {
    try {
      result[name] = await step(db);
    } catch (e) {
      result[name] = `error: ${(e as Error).message}`;
    }
  }
  return NextResponse.json(result);
}
export { handler as GET, handler as POST };

type Integ = { telegram_chat_id: string | null; whatsapp_phone: string | null; whatsapp_apikey: string | null; zapier_url: string | null; sheets_url: string | null; webhook_url: string | null; alert_events: string[] };
const DEFAULT_ALERTS = ["ncr.created", "inspection.failed", "complaint.created", "complaint.sla_breached"];
type OutRow = { id: number; attempts: number; company_id: string; event: string; title: string; link: string | null; payload: Record<string, unknown>; created_at: string };

// 1. Alerts + data sync with retries (claim_outbox applies backoff; a row is done only when every channel succeeded)
async function outbox(db: SupabaseClient) {
  const { data: rows, error } = await db.rpc("claim_outbox", { lim: 50 });
  if (error) throw error;
  const cache = new Map<string, { integ: Integ | null; company: string }>();
  let sent = 0, failed = 0;
  for (const r of (rows ?? []) as OutRow[]) {
    if (!cache.has(r.company_id)) {
      const [{ data: integ }, { data: co }] = await Promise.all([
        db.from("integrations").select("*").eq("company_id", r.company_id).maybeSingle(),
        db.from("companies").select("name").eq("id", r.company_id).single(),
      ]);
      cache.set(r.company_id, { integ, company: co?.name ?? "" });
    }
    const { integ, company } = cache.get(r.company_id)!;
    const isAlert = r.event === "test" || (integ?.alert_events ?? DEFAULT_ALERTS).includes(r.event);
    // Web Push to managers: first attempt only (it's best-effort and must not repeat on channel retries)
    if (isAlert && r.attempts === 1) {
      const { data: mgrs } = await db.from("memberships").select("user_id").eq("company_id", r.company_id).in("role", ["company_admin", "plant_manager", "quality_manager"]);
      await pushToUsers(db, (mgrs ?? []).map((m) => m.user_id), { title: r.title, body: company, url: r.link ?? "/dashboard", tag: `ev-${r.id}` });
    }
    if (!integ) { await db.from("event_outbox").update({ sent_at: new Date().toISOString(), last_error: null }).eq("id", r.id); continue; }

    const url = `${SITE_URL}${r.link ?? ""}`;
    const text = `QCIN · ${company}\n${r.title}\n${url}`;
    const body = { event: r.event, title: r.title, link: url, company, sent_at: r.created_at, data: r.payload };
    const jobs: Promise<string | null>[] = [];
    if (isAlert) {
      if (integ.telegram_chat_id) jobs.push(sendTelegram(integ.telegram_chat_id, text));
      if (integ.whatsapp_phone) {
        if (whatsappConfigured()) jobs.push(sendWhatsApp(integ.whatsapp_phone, `${company}: ${r.title} ${url}`));
        else if (integ.whatsapp_apikey) jobs.push(sendCallMeBot(integ.whatsapp_phone, integ.whatsapp_apikey, text));
      }
    }
    for (const u of [integ.zapier_url, integ.sheets_url, integ.webhook_url]) if (u) jobs.push(postWebhook(u, body));
    const errors = (await Promise.all(jobs)).filter(Boolean);
    // Note: on partial failure the whole row is retried, so a webhook may receive a duplicate — consumers should dedupe on data.id
    if (errors.length) { failed++; await db.from("event_outbox").update({ last_error: errors.join(" | ").slice(0, 500) }).eq("id", r.id); }
    else { sent++; await db.from("event_outbox").update({ sent_at: new Date().toISOString(), last_error: null }).eq("id", r.id); }
  }
  return { sent, failed };
}

// 0. Every in-app notification → Web Push to that user's devices
async function pushNotifications(db: SupabaseClient) {
  const { data } = await db.from("notifications").select("id,user_id,title,body,link")
    .is("pushed_at", null).gte("created_at", new Date(Date.now() - 86_400_000).toISOString()).limit(200);
  if (!data?.length) return { pushed: 0 };
  await db.from("notifications").update({ pushed_at: new Date().toISOString() }).in("id", data.map((n) => n.id)); // claim first
  let pushed = 0;
  for (const n of data) pushed += await pushToUsers(db, [n.user_id], { title: n.title, body: n.body ?? "", url: n.link ?? "/dashboard", tag: `n-${n.id}` });
  return { pushed };
}

// 2. Automatic 8D PDF to the customer when an NCR linked to their complaint is closed
async function eightD(db: SupabaseClient) {
  const { data: ncrs } = await db.from("ncrs")
    .select("id,company_id,number,title,description,qty_affected,created_at,closed_at,root_cause,five_why,fishbone,eight_d,lots(code),companies(name)")
    .eq("status", "closed").is("eight_d_sent_at", null).limit(5);
  let emailed = 0;
  for (const n of ncrs ?? []) {
    // mark first so a crash can never cause repeated emails
    await db.from("ncrs").update({ eight_d_sent_at: new Date().toISOString() }).eq("id", n.id);
    const { data: cases } = await db.from("complaints").select("number,customers(name,email,notify_customer)").eq("ncr_id", n.id);
    const targets = (cases ?? []).map((c) => ({ number: c.number as string, cust: c.customers as unknown as { name: string; email: string | null; notify_customer: boolean } | null }))
      .filter((c) => c.cust?.email && c.cust.notify_customer);
    if (!targets.length) continue;
    const { data: acts } = await db.from("capa_actions").select("kind,description,status,effectiveness_verified").eq("ncr_id", n.id).order("created_at");
    const company = (n.companies as unknown as { name: string } | null)?.name ?? "Your supplier";
    const pdf = Buffer.from(await eightDPdf({
      company, number: n.number, title: n.title, description: n.description, lot: (n.lots as unknown as { code: string } | null)?.code, qty: n.qty_affected,
      created_at: n.created_at, closed_at: n.closed_at, root_cause: n.root_cause, five_why: n.five_why, fishbone: n.fishbone,
      team: n.eight_d?.team, closure: n.eight_d?.d8, customer: targets[0].cust!.name,
      actions: (acts ?? []).map((a) => ({ kind: a.kind, description: a.description, status: a.status, verified: a.effectiveness_verified })),
    })).toString("base64");
    for (const t of targets) if ((await sendMail(eightDMail(t.cust!.email!, company, n.number, t.number, pdf))) === "sent") emailed++;
  }
  return { emailed };
}

// 3. Customer escalation: first-response SLA missed → apologise + escalate to the customer, note it in the case thread, alert management
async function escalations(db: SupabaseClient) {
  const { data } = await db.from("complaints").select("id,company_id,number,subject,customers(email,notify_customer),companies(name)")
    .is("escalated_at", null).is("first_response_at", null).not("status", "in", "(closed,cancelled)").lt("sla_due_at", new Date().toISOString()).limit(20);
  let n = 0;
  for (const c of data ?? []) {
    await db.from("complaints").update({ escalated_at: new Date().toISOString() }).eq("id", c.id);
    const cust = c.customers as unknown as { email: string | null; notify_customer: boolean } | null;
    const company = (c.companies as unknown as { name: string } | null)?.name ?? "Your supplier";
    if (cust?.email && cust.notify_customer) await sendMail(escalationMail(cust.email, company, c.number, c.subject));
    await db.from("complaint_messages").insert({ company_id: c.company_id, complaint_id: c.id, author_id: null, internal: false, from_customer: false,
      body: "Automatic notice: the response time for this case was exceeded and it has been escalated to management." });
    await db.from("event_outbox").insert({ company_id: c.company_id, event: "complaint.sla_breached", title: `SLA breached — complaint ${c.number} escalated: ${c.subject}`, link: `/complaints/${c.id}`, payload: { id: c.id, number: c.number } });
    n++;
  }
  return { escalated: n };
}

// 4. Daily (08:00 IST onwards) / weekly (Mondays) email digests per user preference
async function digests(db: SupabaseClient) {
  const ist = new Date(Date.now() + 5.5 * 3600_000);
  if (ist.getUTCHours() < 8) return { skipped: "before 08:00 IST" };
  const today = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - 5.5 * 3600_000).toISOString(); // IST midnight
  const { data: users } = await db.from("profiles").select("id,digest,digest_sent_at").neq("digest", "off")
    .or(`digest_sent_at.is.null,digest_sent_at.lt.${today}`).limit(40);
  const due = (users ?? []).filter((u) => u.digest === "daily" || ist.getUTCDay() === 1);
  if (!due.length) return { sent: 0 };

  const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
  const email = new Map((list?.users ?? []).map((u) => [u.id, u.email]));
  const stats = new Map<string, DigestStats>();
  let sent = 0;
  for (const u of due) {
    await db.from("profiles").update({ digest_sent_at: new Date().toISOString() }).eq("id", u.id);
    const to = email.get(u.id);
    const { data: m } = await db.from("memberships").select("company_id,companies(name)").eq("user_id", u.id).limit(1).maybeSingle();
    if (!to || !m) continue;
    const period = u.digest === "daily" ? "daily" : "weekly";
    const k = `${m.company_id}:${period}`;
    if (!stats.has(k)) stats.set(k, await companyStats(db, m.company_id, (m.companies as unknown as { name: string }).name, period));
    if ((await sendMail(digestMail(to, stats.get(k)!))) === "sent") sent++;
  }
  return { sent };
}

async function companyStats(db: SupabaseClient, cid: string, company: string, period: string): Promise<DigestStats> {
  const since = new Date(Date.now() - (period === "daily" ? 1 : 7) * 86_400_000).toISOString();
  const today = new Date().toISOString().slice(0, 10);
  const c = (q: PromiseLike<{ count: number | null }>) => Promise.resolve(q).then((r) => r.count ?? 0);
  const head = (t: string) => db.from(t).select("id", { count: "exact", head: true }).eq("company_id", cid);
  const [inspections, failed, ncrOpen, ncrOverdue, ncrNew, complaintsOpen, slaBreached, gaugesDue] = await Promise.all([
    c(head("inspections").gte("created_at", since)),
    c(head("inspections").gte("created_at", since).eq("passed", false)),
    c(head("ncrs").not("status", "in", "(closed,cancelled)")),
    c(head("ncrs").not("status", "in", "(closed,cancelled)").lt("due_date", today)),
    c(head("ncrs").gte("created_at", since)),
    c(head("complaints").not("status", "in", "(closed,cancelled)")),
    c(head("complaints").not("status", "in", "(closed,cancelled)").is("first_response_at", null).lt("sla_due_at", new Date().toISOString())),
    c(head("gauges").eq("status", "in_service").lte("next_due", new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10))),
  ]);
  return { company, period, inspections, failed, ncrOpen, ncrOverdue, ncrNew, complaintsOpen, slaBreached, gaugesDue };
}
