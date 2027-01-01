import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createMailer, mailerConfig, notificationMail } from "@/lib/mailer";
import { SITE_URL } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 60;

// Scheduled (vercel.json): run escalations, then email unread notifications via Resend
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is not configured" }, { status: 500 });
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });

  const { data: escalated, error } = await supabase.rpc("run_escalations");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const cfg = mailerConfig();
  if (!cfg) return NextResponse.json({ escalated, emailed: 0, failed: 0, email: "disabled" });

  const { data: queue, error: qErr } = await supabase.rpc("claim_notification_emails", { lim: 100 });
  if (qErr) return NextResponse.json({ escalated, error: qErr.message }, { status: 500 });

  const mailer = createMailer(cfg);
  const failedIds: string[] = [];
  let emailed = 0;
  for (const n of (queue ?? []) as { id: string; email: string; title: string; body: string | null; link: string | null }[]) {
    const ok = await mailer.send(notificationMail(n.email, n.title, n.body, n.link ? `${SITE_URL}${n.link}` : SITE_URL));
    if (ok) emailed++;
    else failedIds.push(n.id);
  }
  mailer.close();

  // Release failed sends so the next run retries them (claim already marked them as emailed)
  if (failedIds.length) await supabase.from("notifications").update({ emailed_at: null }).in("id", failedIds);
  return NextResponse.json({ escalated, emailed, failed: failedIds.length, email: "resend" });
}
