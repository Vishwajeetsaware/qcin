"use client";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, BarChart3, BookOpen, ClipboardCheck, CreditCard, FileText, Gauge, Package, GitBranch, GraduationCap, Headset, LogOut, Menu, Rocket, Settings, Smartphone, ShieldAlert, Truck, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import { NotificationBell } from "@/components/notification-bell";
import { ProfileMenu, signOutEverywhere, type Account } from "@/components/profile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { syncOutbox } from "@/lib/inspection";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { LanguageSelect } from "@/components/lang";
import { t, type Key, type Locale } from "@/lib/i18n";

const nav = [
  { href: "/launchpad", label: "Launchpad", icon: Rocket, ready: true },
  { href: "/dashboard", label: "Dashboard", icon: Activity, ready: true },
  { href: "/lite", label: "Shop-floor Lite", icon: Smartphone, ready: true },
  { href: "/inspections", label: "Inspections", icon: ClipboardCheck, ready: true },
  { href: "/ncr", label: "NCR & CAPA", icon: ShieldAlert, ready: true },
  { href: "/complaints", label: "Customer Quality", icon: Headset, ready: true },
  { href: "/traceability", label: "Traceability", icon: GitBranch, ready: true },
  { href: "/suppliers", label: "Suppliers", icon: Truck, ready: true },
  { href: "/documents", label: "Documents", icon: FileText, ready: true },
  { href: "/calibration", label: "Calibration", icon: Gauge, ready: true },
  { href: "/audits", label: "Audits", icon: BookOpen, ready: true },
  { href: "/training", label: "Training", icon: GraduationCap, ready: true },
  { href: "/reports", label: "Reports", icon: BarChart3, ready: true },
  { href: "/my-plans", label: "My Plans", icon: Package, ready: true },
  { href: "/billing", label: "Plan & billing", icon: CreditCard, ready: true },
  { href: "/settings", label: "Settings", icon: Settings, ready: true },
];

export function AppShell({ user, company, lang = "en", children }: { user: Account & { id: string }; company: string; lang?: Locale; children: React.ReactNode }) {
  const navLabel = (href: string) => t(lang, `app.${href.slice(1)}` as Key);
  const path = usePathname();
  const router = useRouter();
  const { sidebarOpen, set } = useApp();

  useEffect(() => {
    const sync = () => syncOutbox().then((n) => n && router.refresh()).catch(() => {});
    if (navigator.onLine) sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, [router]);

  const signOut = async () => {
    await signOutEverywhere();
    router.replace("/login");
    router.refresh();
  };

  const sidebar = (
    <aside className="glass flex h-full w-64 flex-col rounded-none border-y-0 border-l-0 p-4 lg:rounded-2xl lg:border">
      <div className="flex items-center justify-between px-2 py-1"><Logo />
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => set({ sidebarOpen: false })} aria-label="Close menu"><X /></Button>
      </div>
      <p className="mt-6 truncate px-3 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">{company}</p>
      <nav className="mt-2 flex-1 space-y-0.5 overflow-y-auto" aria-label="Modules">
        {nav.map(({ href, label, icon: Icon, ready }) => {
          const active = path.startsWith(href);
          const cls = "relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition";
          return ready ? (
            <Link key={href} href={href} onClick={() => set({ sidebarOpen: false })} className={cn(cls, active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {active && <motion.span layoutId="nav" className="absolute inset-0 -z-10 rounded-md bg-primary/12 ring-1 ring-primary/25" transition={{ type: "spring", bounce: 0.2 }} />}
              <Icon className={cn("size-4", active && "text-primary")} />{navLabel(href)}
            </Link>
          ) : (
            <span key={href} className={cn(cls, "cursor-not-allowed text-muted-foreground/60")} title="Rolling out next">
              <Icon className="size-4" />{navLabel(href)}<span className="ml-auto rounded-full bg-muted px-1.5 py-0.5 text-[10px]">soon</span>
            </span>
          );
        })}
      </nav>
      <div className="mt-4 flex items-center gap-3 rounded-md border p-2.5">
        <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-blue-500 text-xs font-semibold text-white">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{user.name}</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div>
        <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out"><LogOut /></Button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-dvh gap-4 lg:p-4">
      <div className="sticky top-4 hidden h-[calc(100dvh-2rem)] lg:block print:hidden">{sidebar}</div>
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => set({ sidebarOpen: false })} />
            <motion.div className="fixed inset-y-0 left-0 z-50 lg:hidden" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "spring", damping: 28, stiffness: 260 }}>{sidebar}</motion.div>
          </>
        )}
      </AnimatePresence>
      <div className="min-w-0 flex-1 px-4 pb-10 lg:px-2">
        <header className="sticky top-0 z-20 -mx-4 mb-6 flex print:hidden items-center gap-2 px-4 py-3 backdrop-blur-xl lg:static lg:mx-0 lg:px-0 lg:backdrop-blur-none">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => set({ sidebarOpen: true })} aria-label="Open menu"><Menu /></Button>
          <div className="flex-1" />
          <NotificationBell userId={user.id} />
          <LanguageSelect />
          <ThemeToggle />
          <ProfileMenu account={{ ...user, company }} />
        </header>
        {children}
      </div>
    </div>
  );
}
