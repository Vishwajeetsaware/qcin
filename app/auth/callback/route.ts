import { NextResponse, after } from "next/server";
import { sendMail, welcomeMail } from "@/lib/mailer";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const raw = searchParams.get("next");
  const next = raw && /^\/(?![/\\])/.test(raw) ? raw : "/dashboard"; // same-origin paths only
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // One welcome email per account (claim_welcome is atomic), sent after the redirect so sign-in isn't delayed
      const { data: first } = await supabase.rpc("claim_welcome");
      const u = data.user;
      if (first && u?.email) after(() => sendMail(welcomeMail(u.email!, (u.user_metadata.full_name as string) || u.email!.split("@")[0])).then(() => {}));
      return NextResponse.redirect(`${origin}${next}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
