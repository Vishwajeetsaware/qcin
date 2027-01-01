import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { PortalSignOut } from "@/components/portal-auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Customer portal", robots: { index: false } };

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { data: { user } } = await (await createClient()).auth.getUser();
  return (
    <div className="min-h-dvh">
      <header className="glass sticky top-0 z-20 rounded-none border-x-0 border-t-0">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Logo /><span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">Customer portal</span>
          <div className="flex-1" />
          {user && <span className="hidden text-xs text-muted-foreground sm:block">{user.email}</span>}
          <ThemeToggle />{user && <PortalSignOut />}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10">{children}</main>
    </div>
  );
}
