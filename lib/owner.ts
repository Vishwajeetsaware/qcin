// Server-only module (node:crypto + service role key) — never import from a client component.
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Owner console auth: credentials live only in server env (OWNER_USERNAME / OWNER_PASSWORD), never in client code.
// Session = HMAC-signed expiry timestamp in an httpOnly cookie. Separate from Supabase auth on purpose.
const COOKIE = "qcin_owner";
const TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

const secret = () => {
  const s = process.env.OWNER_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("OWNER_SESSION_SECRET is not configured");
  return s;
};
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("hex");
const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function checkOwnerCredentials(user: string, pass: string) {
  const u = process.env.OWNER_USERNAME, p = process.env.OWNER_PASSWORD;
  if (!u || !p) return false;
  // evaluate both to keep timing uniform
  const okU = safeEq(user, u), okP = safeEq(pass, p);
  return okU && okP;
}

export async function startOwnerSession() {
  const exp = String(Date.now() + TTL_MS);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/owner", maxAge: TTL_MS / 1000 });
}

export async function endOwnerSession() {
  (await cookies()).delete({ name: COOKIE, path: "/owner" });
}

export async function isOwner() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return false;
  const [exp, mac] = raw.split(".");
  return !!exp && !!mac && safeEq(mac, sign(exp)) && Number(exp) > Date.now();
}

/** Throws unless the caller holds a valid owner session. Call at the top of every owner server action. */
export async function requireOwner() {
  if (!(await isOwner())) throw new Error("Unauthorized");
}

// Service-role client: bypasses RLS, so it is only ever used behind requireOwner()
export function ownerDb() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
}
