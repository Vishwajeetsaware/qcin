import { Gift, Heart } from "lucide-react";
import type { Metadata } from "next";
import QRCode from "qrcode";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { CHARITY, LAUNCH_OFFER_LAST_DAY, TRIAL_DAYS, launchOfferActive } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Start your free trial",
  description: `Create your QCIN workspace. Every new company starts on Starter with a ${TRIAL_DAYS}-day free trial — no card required.`,
  alternates: { canonical: "/signup" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const starter = (await searchParams).plan === "starter";
  const qr = starter && CHARITY.name && /^https:\/\//.test(CHARITY.url) ? await QRCode.toString(CHARITY.url, { type: "svg", margin: 1, color: { dark: "#050b1a", light: "#ffffff" } }) : null;

  return (
    <div className="w-full max-w-md space-y-5">
      <p className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm">
        <Gift className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <span>{launchOfferActive() ? `Launch offer: register by ${LAUNCH_OFFER_LAST_DAY} and Starter is free for your first 2 months.` : `Every new company starts on Starter with a ${TRIAL_DAYS}-day free trial.`}</span>
      </p>
      <Suspense><AuthForm mode="signup" /></Suspense>
      {starter && qr && (
        <aside aria-labelledby="charity" className="glass flex items-center gap-4 rounded-2xl p-4">
          <div className="w-24 shrink-0 overflow-hidden rounded-lg bg-white p-1" role="img" aria-label={`QR code for ${CHARITY.name}`} dangerouslySetInnerHTML={{ __html: qr }} />
          <div className="text-sm">
            <p id="charity" className="flex items-center gap-1.5 font-medium"><Heart className="size-4 text-rose-500" aria-hidden />Pay it forward</p>
            <p className="mt-1 text-muted-foreground">Starter is on us. If QCIN saves your team time, consider a small donation to <a href={CHARITY.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{CHARITY.name}</a>. Entirely optional — it doesn&apos;t affect your account.</p>
          </div>
        </aside>
      )}
    </div>
  );
}
