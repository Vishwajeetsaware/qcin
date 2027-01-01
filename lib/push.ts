// Server-only Web Push sender (VAPID). Removes dead subscriptions (uninstalled app / revoked permission) automatically.
import type { SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";

export type PushMsg = { title: string; body?: string; url?: string; tag?: string };

let ready: boolean | null = null;
export function pushConfigured() {
  if (ready === null) {
    const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: sub } = process.env;
    ready = !!(pub && priv);
    if (ready) webpush.setVapidDetails(sub || "mailto:qcintechnology@gmail.com", pub!, priv!);
  }
  return ready;
}

/** Sends to every device of the given users. Returns the number of devices reached. */
export async function pushToUsers(db: SupabaseClient, userIds: string[], msg: PushMsg) {
  if (!userIds.length || !pushConfigured()) return 0;
  const { data: subs } = await db.from("push_subscriptions").select("id,endpoint,p256dh,auth").in("user_id", [...new Set(userIds)]);
  const payload = JSON.stringify(msg);
  const dead: string[] = [];
  let ok = 0;
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86_400, timeout: 10_000 });
      ok++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) dead.push(s.id);
    }
  }));
  if (dead.length) await db.from("push_subscriptions").delete().in("id", dead);
  return ok;
}
