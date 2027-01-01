"use client";

import { Briefcase, Calculator, CreditCard, FileSpreadsheet, FileText, Globe, PackageSearch, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Not shown on sign-in screens, the product app, the customer portal or the owner console
const HIDDEN = /^\/(login|signup|auth|owner|portal|api|launchpad|lite|dashboard|inspections|ncr|complaints|traceability|suppliers|documents|calibration|audits|training|reports|billing|settings)(\/|$)/;

const LINKS = [
  { href: "/business-helper/tools", icon: Calculator, t: "Free business tools", d: "Profit, invoice & expense calculators" },
  { href: "/business-helper#products", icon: FileSpreadsheet, t: "Digital products", d: "Templates from ₹49" },
  { href: "/business-helper#services", icon: Globe, t: "Website & digital services", d: "Landing pages, websites, setup" },
  { href: "/business-starter", icon: FileText, t: "Business templates", d: "Plan, proposal & pricing worksheet" },
  { href: "/business-helper#payments", icon: CreditCard, t: "How payments work", d: "UPI, manually verified" },
  { href: "/business-helper/status", icon: PackageSearch, t: "My orders", d: "Check order status" },
];

/** Bottom-left "Business Hub" button with a small navigation panel. Pure CSS animations; reduced-motion safe. */
export function BusinessHelperFab() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>("a")?.focus();
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) {
        setOpen(false);
        if (e instanceof KeyboardEvent) btn.current?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  if (HIDDEN.test(path)) return null;
  return (
    <div ref={box} className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-40 print:hidden">
      {open && (
        <div id="bh-panel" role="dialog" aria-label="Business Helper"
          className="absolute bottom-16 left-0 w-[min(22rem,calc(100vw-2rem))] origin-bottom-left animate-in fade-in zoom-in-95 slide-in-from-bottom-2 rounded-2xl border bg-background p-4 shadow-2xl duration-200 motion-reduce:animate-none">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-sans font-semibold">Business Helper</p>
              <p className="text-xs text-muted-foreground">Free tools, templates and simple services for small businesses.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-md p-1 text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
          </div>
          <nav className="mt-3 grid max-h-[60dvh] grid-cols-2 gap-2 overflow-y-auto">
            {LINKS.map(({ href, icon: Icon, t, d }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)}
                className="rounded-xl border p-3 transition hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <Icon className="size-4 text-primary" aria-hidden />
                <p className="mt-1.5 text-sm font-medium leading-tight">{t}</p>
                <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">{d}</p>
              </Link>
            ))}
          </nav>
          <Link href="/business-helper" onClick={() => setOpen(false)} className="mt-3 block text-center text-sm font-medium text-primary hover:underline">Open Business Helper →</Link>
        </div>
      )}

      <div className="group flex items-center gap-2">
        <button ref={btn} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="bh-panel" aria-label="Business Hub: free tools, business templates and services"
          className="relative grid size-14 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          {/* soft glow + slow rotating ring */}
          <span className="absolute inset-0 animate-ping rounded-full bg-teal-400/25 [animation-duration:3s] motion-reduce:hidden" aria-hidden />
          <span className="absolute -inset-1 animate-spin rounded-full bg-[conic-gradient(from_0deg,#2dd4bf,#3b82f6,#a78bfa,#2dd4bf)] opacity-80 [animation-duration:8s] motion-reduce:animate-none" aria-hidden />
          <span className="absolute inset-[3px] rounded-full bg-gradient-to-br from-teal-500 to-blue-600 shadow-lg shadow-teal-500/30 transition group-hover:scale-105 motion-reduce:transition-none" aria-hidden />
          {open ? <X className="relative size-6 text-white" aria-hidden /> : <Briefcase className="relative size-6 text-white" aria-hidden />}
        </button>
        <span className="hidden rounded-full border bg-background/90 px-3 py-1 text-xs font-medium shadow-sm backdrop-blur sm:inline" aria-hidden>Business Hub</span>
        {!open && <span role="tooltip" className="pointer-events-none absolute bottom-full left-0 mb-2 hidden w-56 rounded-lg bg-foreground px-3 py-2 text-xs text-background opacity-0 shadow-lg transition group-hover:opacity-100 sm:block [.group:has(:focus-visible)_&]:opacity-100">
          Explore free tools, business templates and services
        </span>}
      </div>
    </div>
  );
}
