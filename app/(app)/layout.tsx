import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getLocale } from "@/lib/i18n-server";
import { createClient } from "@/lib/supabase/server";

export const metadata = { robots: { index: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: m } = await supabase.from("memberships").select("role,company_id,companies(name)").eq("user_id", user.id).limit(1).maybeSingle();
  const company = (m?.companies as unknown as { name: string } | null)?.name ?? "Your workspace";
  const name = (user.user_metadata.full_name as string) || user.email!.split("@")[0];
  const account = { id: user.id, email: user.email!, name, avatar: user.user_metadata.avatar_url as string | undefined, role: m?.role as string | undefined, provider: user.app_metadata.provider as string | undefined };
  // Disabled (by owner) or lapsed workspaces can only open Plan & billing and My Plans
  const { data: sub } = await supabase.from("subscriptions").select("status,current_period_end").eq("company_id", m?.company_id ?? "").maybeSingle();
  const lapsed = sub && (sub.status === "disabled" || sub.status === "expired" || (sub.status === "active" && sub.current_period_end && new Date(sub.current_period_end) < new Date()));
  const path = (await headers()).get("x-path") ?? "";
  const onBilling = path.startsWith("/billing") || path.startsWith("/my-plans"); // purchased items stay reachable
  return (
    <AppShell user={account} company={company} lang={await getLocale()}>
      {lapsed && !onBilling ? (
        <div className="mx-auto max-w-lg rounded-xl border p-8 text-center">
          <h1 className="text-3xl">{sub.status === "disabled" ? "Workspace paused" : "Subscription expired"}</h1>
          <p className="mt-3 text-muted-foreground">Your data is safe. Renew your plan to continue using QCIN.</p>
          <Link href="/billing" className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Go to Plan & billing</Link>
        </div>
      ) : children}
    </AppShell>
  );
}
