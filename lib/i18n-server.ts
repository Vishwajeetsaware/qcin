import { cookies } from "next/headers";
import { LANG_COOKIE, isLocale, type Locale } from "@/lib/i18n";

// Server components (app area is already dynamic, so reading the cookie costs nothing extra)
export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLocale(v) ? v : "en";
}
