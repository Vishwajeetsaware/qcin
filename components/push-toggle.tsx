"use client";

import { BellRing, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const toBytes = (b64: string) => Uint8Array.from(atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

type State = "loading" | "unsupported" | "denied" | "off" | "on";

/** Enables / disables Web Push for this browser or phone. One subscription per device, stored in push_subscriptions. */
export function PushToggle() {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) return setState("unsupported");
    if (Notification.permission === "denied") return setState("denied");
    navigator.serviceWorker.getRegistration().then((r) => r?.pushManager.getSubscription()).then((s) => setState(s ? "on" : "off"));
  }, []);

  async function enable() {
    setBusy(true); setErr("");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setState("denied");
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(KEY!) });
      const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const { error } = await createClient().from("push_subscriptions")
        .upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: navigator.userAgent.slice(0, 200) }, { onConflict: "endpoint" });
      if (error) throw error;
      setState("on");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (sub) {
      await createClient().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off"); setBusy(false);
  }

  if (state === "loading") return null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <BellRing className="size-5 text-primary" />
        <div className="flex-1">
          <p className="text-sm font-medium">Push notifications on this device</p>
          <p className="text-xs text-muted-foreground">
            {state === "unsupported" ? "Not supported in this browser. On iPhone, first add QCIN to your Home Screen (iOS 16.4+)."
              : state === "denied" ? "Blocked — allow notifications for this site in your browser settings."
              : "Instant alerts for NCRs, failed inspections, complaints, assignments and escalations — even when QCIN is closed."}
          </p>
        </div>
        {(state === "on" || state === "off") && (
          <Button size="sm" variant={state === "on" ? "outline" : "default"} disabled={busy} onClick={state === "on" ? disable : enable}>
            {busy && <Loader2 className="animate-spin" />}{state === "on" ? "Turn off" : "Turn on"}
          </Button>
        )}
      </div>
      {err && <p className="text-xs text-destructive">{err}</p>}
    </div>
  );
}
