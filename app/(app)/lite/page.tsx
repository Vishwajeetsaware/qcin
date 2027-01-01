import { ClipboardCheck, GitBranch, ListChecks } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { QuickReport } from "@/components/quick-report";
import { SyncBar } from "@/components/sync-bar";
import { Card } from "@/components/ui/card";
import { t, type Key } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { getTenant } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Shop-floor Lite" };

// Big-button mode for operators on phones / gloves: start an inspection or report a problem with photo + voice.
const TILES = [
  { href: "/inspections/new", label: "lite.start" as Key, icon: ClipboardCheck },
  { href: "/traceability", label: "lite.scan" as Key, icon: GitBranch },
  { href: "/inspections", label: "lite.mine" as Key, icon: ListChecks },
];

export default async function LitePage() {
  const [{ companyId }, lang] = await Promise.all([getTenant(), getLocale()]);
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-4xl">{t(lang, "lite.title")}</h1>
      <SyncBar />
      <div className="grid grid-cols-3 gap-3">
        {TILES.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="glass flex h-28 flex-col items-center justify-center gap-2 rounded-2xl text-center text-sm font-medium transition hover:text-primary">
            <Icon className="size-8 text-primary" />{t(lang, label)}
          </Link>
        ))}
      </div>
      <Card className="p-5">
        <h2 className="mb-4 font-sans text-xl font-semibold">{t(lang, "lite.report")}</h2>
        <QuickReport companyId={companyId} lang={lang} />
      </Card>
    </div>
  );
}
