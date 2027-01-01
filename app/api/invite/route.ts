import { NextResponse } from "next/server";
import { z } from "zod";
import { inviteMail, sendMail } from "@/lib/mailer";
import { ROLES, roleLabel } from "@/lib/documents";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const body = z.object({ email: z.string().trim().toLowerCase().email().max(254), role: z.enum(ROLES) });

// Invite a colleague: authorization is enforced by the invite_member RPC (RLS + admin/owner checks) under the caller's session.
export async function POST(request: Request) {
  // JSON only: blocks cross-site form posts (CSRF)
  if (!request.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ error: "Unsupported request" }, { status: 415 });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and role" }, { status: 400 });
  const { email, role } = parsed.data;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { data: m } = await supabase.from("memberships").select("company_id,companies(name)").eq("user_id", user.id).limit(1).maybeSingle();
  if (!m) return NextResponse.json({ error: "You're not part of a workspace" }, { status: 403 });

  const { data: result, error } = await supabase.rpc("invite_member", { cid: m.company_id, addr: email, r: role });
  if (error) return NextResponse.json({ error: error.message }, { status: 403 });

  const company = (m.companies as unknown as { name: string } | null)?.name ?? "your company";
  const inviter = (user.user_metadata.full_name as string) || user.email!;
  const { data: inv } = await supabase.from("invitations").select("code").eq("company_id", m.company_id).eq("email", email.trim().toLowerCase()).maybeSingle();
  const mail = await sendMail(inviteMail(email, company, inviter, roleLabel(role), result === "added", inv?.code ?? undefined));
  return NextResponse.json({ result, mail, code: inv?.code ?? null });
}
