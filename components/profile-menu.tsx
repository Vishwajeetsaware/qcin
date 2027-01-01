"use client";
import { BookOpenCheck, LayoutDashboard, LogOut, Settings, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/components/lang";
import { roleLabel } from "@/lib/documents";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/client";

export type Account = { name: string; email: string; avatar?: string | null; company?: string | null; role?: string | null; provider?: string | null };

export async function signOutEverywhere() {
  await createClient().auth.signOut();
  // Drop cached app pages so the next user of a shared device can't see them offline
  if (window.caches) await Promise.all((await caches.keys()).filter((k) => k.startsWith("qcin-pages")).map((k) => caches.delete(k)));
}

export function Avatar({ account, size = "size-8" }: { account: Account; size?: string }) {
  return account.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={account.avatar} alt="" referrerPolicy="no-referrer" className={`${size} rounded-full object-cover`} />
  ) : (
    <span className={`${size} grid place-items-center rounded-full bg-gradient-to-br from-teal-400 to-blue-500 text-xs font-semibold text-white`}>{account.name.slice(0, 1).toUpperCase()}</span>
  );
}

export function ProfileMenu({ account, inApp = true }: { account: Account; inApp?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const lang = useLang();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    // pointerdown covers mouse, touch and pen, so outside taps close it on mobile too
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  const signOut = async () => {
    await signOutEverywhere();
    router.replace(inApp ? "/login" : "/");
    router.refresh();
  };
  const item = "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition hover:bg-muted";
  const links: [string, string, typeof Settings][] = [
    ...(!inApp ? [[t(lang, "menu.dashboard"), "/dashboard", LayoutDashboard] as [string, string, typeof Settings]] : []),
    [t(lang, "menu.prefs"), "/settings?tab=preferences", Settings],
    ...(account.role === "company_admin" ? [[t(lang, "menu.team"), "/settings?tab=users", Users] as [string, string, typeof Settings]] : []),
    [t(lang, "menu.guide"), lang === "en" ? "/getting-started" : `/${lang}/getting-started`, BookOpenCheck],
  ];

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"
        className="grid place-items-center rounded-full ring-offset-2 ring-offset-background transition hover:ring-2 hover:ring-primary/40 focus-visible:ring-2 focus-visible:ring-primary">
        <Avatar account={account} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-[70] max-h-[calc(100dvh-4.5rem)] w-[min(18rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain rounded-xl border bg-background p-2 text-foreground shadow-2xl">
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar account={account} size="size-10" />
            <div className="min-w-0"><p className="truncate font-medium">{account.name}</p><p className="truncate text-xs text-muted-foreground">{account.email}</p></div>
          </div>
          {(account.company || account.provider) && (
            <dl className="mx-3 mb-1 grid grid-cols-[5rem_1fr] gap-y-1 border-t pt-2 text-xs">
              {account.company && <><dt className="text-muted-foreground">{t(lang, "menu.workspace")}</dt><dd className="truncate">{account.company}</dd></>}
              {account.role && <><dt className="text-muted-foreground">{t(lang, "menu.role")}</dt><dd>{roleLabel(account.role)}</dd></>}
              {account.provider && <><dt className="text-muted-foreground">{t(lang, "menu.signedin")}</dt><dd>{account.provider === "google" ? "with Google" : "with email"}</dd></>}
            </dl>
          )}
          <div className="border-t pt-1">
            {links.map(([l, h, Icon]) => <Link key={h} href={h} role="menuitem" className={item} onClick={() => setOpen(false)}><Icon className="size-4 text-muted-foreground" />{l}</Link>)}
            <button type="button" role="menuitem" onClick={signOut} className={`${item} w-full text-destructive`}><LogOut className="size-4" />{t(lang, "menu.signout")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

// Marketing header: shows the profile icon once signed in, otherwise the sign-in / trial buttons (session read locally, no network call)
export function SiteAccount() {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  useEffect(() => {
    const supabase = createClient();
    const load = (u: { email?: string; user_metadata: Record<string, unknown>; app_metadata: Record<string, unknown> } | null | undefined) =>
      setAccount(u?.email ? { name: (u.user_metadata.full_name as string) || u.email.split("@")[0], email: u.email, avatar: u.user_metadata.avatar_url as string, provider: u.app_metadata.provider as string } : null);
    supabase.auth.getSession().then(({ data }) => load(data.session?.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => load(s?.user));
    return () => subscription.unsubscribe();
  }, []);
  if (account) return <ProfileMenu account={account} inApp={false} />;
  return (
    <>
      <Button variant="ghost" size="sm" className="hidden sm:inline-flex" asChild><Link href="/login">Sign in</Link></Button>
      <Button size="sm" asChild><Link href="/signup">Start free trial</Link></Button>
    </>
  );
}
