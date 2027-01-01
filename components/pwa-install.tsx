"use client";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const DISMISS_KEY = "qcin-install-dismissed";
const DISMISS_DAYS = 30;
// Hide on in-app work screens so the button never covers forms or actions
const HIDDEN = ["/inspections", "/ncr", "/complaints", "/traceability", "/suppliers", "/documents", "/calibration", "/audits", "/training", "/reports", "/settings", "/billing", "/portal"];

export function PwaInstall() {
  const path = usePathname();
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [guide, setGuide] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    const dismissed = Number(localStorage.getItem(DISMISS_KEY) ?? 0) > Date.now() - DISMISS_DAYS * 864e5;
    if (standalone || dismissed) return;
    const ua = navigator.userAgent;
    const iOSDevice = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    // Only Safari can add to the home screen on older iOS; other iOS browsers get the same guide but it may not apply
    if (iOSDevice && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)) setIos(true);
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    const onInstalled = () => { setEvt(null); setIos(false); };
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    return () => { removeEventListener("beforeinstallprompt", onPrompt); removeEventListener("appinstalled", onInstalled); };
  }, []);

  useEffect(() => { if (guide) dialog.current?.showModal(); else dialog.current?.close(); }, [guide]);

  if ((!evt && !ios) || HIDDEN.some((p) => path.startsWith(p))) return null;

  const dismiss = () => { localStorage.setItem(DISMISS_KEY, String(Date.now())); setEvt(null); setIos(false); setGuide(false); };
  const install = async () => {
    if (!evt) return setGuide(true);
    await evt.prompt();
    const { outcome } = await evt.userChoice;
    if (outcome === "dismissed") dismiss();
    setEvt(null); // a prompt event can only be used once
  };

  return (
    <>
      <div className="glass fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-1 rounded-full p-1 pl-1 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Button size="sm" className="rounded-full" onClick={install}><Download />Install App</Button>
        <Button size="icon" variant="ghost" className="size-8 rounded-full" onClick={dismiss} aria-label="Dismiss install suggestion"><X /></Button>
      </div>
      {ios && (
        <dialog ref={dialog} onClose={() => setGuide(false)} aria-labelledby="ios-install-title"
          className="glass m-auto w-[min(22rem,calc(100vw-2rem))] rounded-2xl p-6 text-foreground backdrop:bg-black/50">
          <h2 id="ios-install-title" className="font-sans text-lg font-semibold">Install QCIN on iPhone or iPad</h2>
          <ol className="mt-4 space-y-3 text-sm">
            <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold">1</span>Open this page in <strong>Safari</strong>.</li>
            <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold">2</span><span>Tap the <strong>Share</strong> button <Share className="inline size-4 align-text-bottom" aria-label="Share icon" /> in the toolbar.</span></li>
            <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold">3</span><span>Choose <strong>Add to Home Screen</strong> <SquarePlus className="inline size-4 align-text-bottom" aria-label="Add icon" />, then tap <strong>Add</strong>.</span></li>
          </ol>
          <p className="mt-4 text-xs text-muted-foreground">QCIN opens full-screen from your home screen. It is a web app — nothing is downloaded from the App Store.</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={dismiss}>Don&apos;t show again</Button>
            <Button size="sm" onClick={() => setGuide(false)} autoFocus>Got it</Button>
          </div>
        </dialog>
      )}
    </>
  );
}
