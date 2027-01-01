"use client";
import { Languages } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LANG_COOKIE, LOCALES, LOCALE_NAMES, readLangCookie, t, type Key, type Locale } from "@/lib/i18n";

const EVENT = "qcin-lang";
// Pages that have their own indexable language routes (/hi/..., /gu/...)
const LOCALIZED = ["/getting-started"];
const basePath = (p: string) => p.replace(/^\/(hi|gu)(?=\/|$)/, "") || "/";

/** Current language: URL prefix wins (localized routes), else the cookie. Updates live when the selector changes. */
export function useLang(): Locale {
  const path = usePathname();
  const fromUrl = path.match(/^\/(hi|gu)(?=\/|$)/)?.[1] as Locale | undefined;
  const [lang, setLang] = useState<Locale>(fromUrl ?? "en");
  useEffect(() => {
    if (fromUrl) return setLang(fromUrl);
    const sync = () => setLang(readLangCookie());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, [fromUrl]);
  return lang;
}

/** Translated text for client components / static marketing chrome (renders English first, then the saved language) */
export function T({ k }: { k: Key }) {
  return <>{t(useLang(), k)}</>;
}

/** Link to the localized version of a page when one exists */
export function LocalLink({ href, ...p }: React.ComponentProps<typeof Link> & { href: string }) {
  const lang = useLang();
  return <Link href={lang !== "en" && LOCALIZED.includes(href) ? `/${lang}${href}` : href} {...p} />;
}

export function LanguageSelect({ className }: { className?: string }) {
  const lang = useLang();
  const path = usePathname();
  const router = useRouter();
  const change = (l: Locale) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    window.dispatchEvent(new Event(EVENT));
    const base = basePath(path);
    if (LOCALIZED.includes(base)) router.push(l === "en" ? base : `/${l}${base}`);
    else router.refresh(); // server-rendered app pages re-read the cookie
  };
  return (
    <label className={`relative grid size-9 cursor-pointer place-items-center rounded-md hover:bg-muted ${className ?? ""}`} title={t(lang, "lang.label")}>
      <Languages className="size-4" aria-hidden />
      <span className="sr-only">{t(lang, "lang.label")}</span>
      <select value={lang} onChange={(e) => change(e.target.value as Locale)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={t(lang, "lang.label")}>
        {LOCALES.map((l) => <option key={l} value={l} lang={l}>{LOCALE_NAMES[l]}</option>)}
      </select>
    </label>
  );
}
