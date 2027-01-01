import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {}
      },
    },
  });
}

export async function getTenant() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data } = await supabase.from("memberships").select("company_id,role").eq("user_id", user!.id).limit(1).maybeSingle();
  return { supabase, user: user!, companyId: data?.company_id as string | undefined, role: data?.role as string | undefined };
}

export async function getMembers(supabase: Awaited<ReturnType<typeof createClient>>, companyId: string) {
  const { data: m } = await supabase.from("memberships").select("user_id,role").eq("company_id", companyId);
  const ids = (m ?? []).map((x) => x.user_id as string);
  const { data: p } = ids.length ? await supabase.from("profiles").select("id,full_name").in("id", ids) : { data: [] };
  const names = new Map((p ?? []).map((x) => [x.id as string, x.full_name as string | null]));
  return (m ?? []).map((x) => ({ id: x.user_id as string, role: x.role as string, name: names.get(x.user_id as string) || "Team member" }));
}
