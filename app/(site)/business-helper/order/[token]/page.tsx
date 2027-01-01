import { CheckCircle2, Clock, Download, ShieldCheck, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { findItem, ORDER_STATUS, PRODUCTS } from "@/lib/business-helper";
import { ownerDb } from "@/lib/owner";
import { PAYMENT, upiLink } from "@/lib/payment";
import { CONTACT_EMAIL } from "@/lib/utils";
import { submitPayment } from "../../actions";

// Private order page: reachable only with the 64-char token. Never indexed or cached.
export const metadata: Metadata = { title: "Your order – Business Helper", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Order({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ token }, { error }] = await Promise.all([params, searchParams]);
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const { data: o } = await ownerDb().from("bh_orders").select("reference,item_id,item_kind,amount,status,txn_ref,owner_note,created_at").eq("access_token", token).maybeSingle();
  if (!o) notFound();
  const item = findItem(o.item_id)?.item;
  const canPay = o.status !== "paid" && !!PAYMENT.upiId;
  const qr = canPay ? await QRCode.toString(upiLink(o.amount, o.reference), { type: "svg", margin: 1 }) : null;
  const Icon = { paid: CheckCircle2, rejected: XCircle }[o.status as string] ?? Clock;

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-10">
      <div>
        <p className="font-mono text-sm text-muted-foreground">Order {o.reference}</p>
        <h1 className="mt-1 text-4xl">{item?.name ?? o.item_id}</h1>
        <p className="mt-2 flex items-center gap-2"><Icon className="size-5 text-primary" /><span className="font-medium">{ORDER_STATUS[o.status]}</span> · ₹{o.amount.toLocaleString("en-IN")}</p>
      </div>

      {o.status === "paid" && (o.item_kind === "product" ? (
        <Card className="space-y-3 p-5">
          <h2 className="font-sans font-semibold">Your downloads</h2>
          {PRODUCTS.find((p) => p.id === o.item_id)?.files.map((f) => (
            <a key={f} href={`/api/bh/download?t=${token}&f=${encodeURIComponent(f)}`} className="flex items-center gap-2 text-sm text-primary hover:underline"><Download className="size-4" />{f}</a>
          ))}
          <p className="text-xs text-muted-foreground">Keep this page&apos;s link private — it is your access to the files.</p>
        </Card>
      ) : <Card className="p-5 text-sm">Payment verified. We will contact you by email to collect your content and start work. Expected timeline: {item && "delivery" in item ? item.delivery.toLowerCase() : "as agreed"}.</Card>)}

      {o.status === "rejected" && <Card className="p-5 text-sm">We could not match this payment in our records{o.owner_note ? `: ${o.owner_note}` : "."} If you have paid, re-submit the correct UPI transaction ID below or email {CONTACT_EMAIL} with your order reference.</Card>}

      {canPay && (
        <>
          <Card className="grid gap-5 p-5 sm:grid-cols-[12rem_1fr]">
            <div className="mx-auto w-48 rounded-xl bg-white p-2" role="img" aria-label={`UPI QR code to pay ₹${o.amount} to ${PAYMENT.payee}`} dangerouslySetInnerHTML={{ __html: qr! }} />
            <div className="space-y-2 text-sm">
              <h2 className="font-sans text-lg font-semibold">Pay by UPI</h2>
              <p>Payee: <strong>{PAYMENT.payee}</strong></p>
              <p>UPI ID: <strong className="select-all">{PAYMENT.upiId}</strong></p>
              <p>Amount: <strong>₹{o.amount.toLocaleString("en-IN")}</strong></p>
              <p>Note / reference: <strong className="select-all font-mono">{o.reference}</strong></p>
              <p className="text-xs text-muted-foreground">Scan with any UPI app — amount and reference are pre-filled. On a phone, you can also <a href={upiLink(o.amount, o.reference)} className="text-primary hover:underline">open your UPI app directly</a>.</p>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-sans font-semibold">{o.status === "pending_verification" ? "Update your payment details" : "After paying, submit your transaction ID"}</h2>
            {o.status === "pending_verification" && <p className="mt-1 text-sm text-muted-foreground">Received transaction <span className="font-mono">{o.txn_ref}</span>. We verify manually, usually within 1 working day.</p>}
            <form action={submitPayment} className="mt-4 space-y-3">
              <input type="hidden" name="token" value={token} />
              <div><Label htmlFor="txn">UPI transaction ID / UTR</Label><Input id="txn" name="txn" required pattern="[A-Za-z0-9\-]{6,40}" defaultValue={o.txn_ref ?? ""} className="font-mono" /></div>
              <div><Label htmlFor="ss">Payment screenshot (optional, image up to 3 MB)</Label><Input id="ss" name="screenshot" type="file" accept="image/*" className="pt-2.5" /></div>
              {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
              <Button type="submit">Submit for verification</Button>
            </form>
          </Card>
        </>
      )}

      <p className="flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />QR payments are checked manually against our bank records; a screenshot alone does not confirm payment. We never ask for your UPI PIN, OTP or bank password. <Link href="/refund-policy" className="text-primary hover:underline">Refund policy</Link></p>
    </div>
  );
}
