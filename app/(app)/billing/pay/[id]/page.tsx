import { CheckCircle2, Clock, Landmark, Smartphone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { PAYMENT, PAYMENT_STATUS, upiLink } from "@/lib/payment";
import { PLANS, inr } from "@/lib/pricing";
import { getTenant } from "@/lib/supabase/server";
import { submitTransaction } from "../../actions";

export const metadata = { title: "Complete payment" };
export const dynamic = "force-dynamic";

const TBA = <span className="text-muted-foreground">[to be added]</span>;
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="flex justify-between gap-4 border-b py-2 text-sm last:border-0"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{v}</span></div>
);

export default async function PayPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const { supabase } = await getTenant();
  const { data: r } = await supabase.from("payment_requests").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();
  const plan = PLANS.find((p) => p.id === r.plan)!;
  const qr = PAYMENT.upiId ? await QRCode.toString(upiLink(r.amount, r.reference), { type: "svg", margin: 1 }) : null;
  const b = PAYMENT.bank;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/billing" className="text-sm text-muted-foreground hover:text-primary">← Plan & billing</Link>
        <h1 className="mt-2 text-4xl">Pay for {plan.name} ({r.billing_cycle})</h1>
        <p className="mt-2 text-muted-foreground">Amount: <strong className="text-foreground">{inr(r.amount)}</strong> · Status: {PAYMENT_STATUS[r.status]}</p>
      </div>

      <Card className="border-primary/40 p-5">
        <p className="text-sm text-muted-foreground">Your payment reference — add it to the UPI note / bank remarks</p>
        <p className="mt-1 select-all font-mono text-3xl font-semibold tracking-wider text-primary">{r.reference}</p>
      </Card>

      {r.status === "pending" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-sans font-semibold"><Smartphone className="size-4 text-primary" />Pay by UPI</h2>
            {qr ? <div className="mx-auto mt-4 w-48 rounded-xl bg-white p-2" role="img" aria-label="UPI payment QR code" dangerouslySetInnerHTML={{ __html: qr }} /> : null}
            <div className="mt-4"><Row k="UPI ID" v={PAYMENT.upiId ? <span className="select-all">{PAYMENT.upiId}</span> : TBA} /><Row k="Payee" v={PAYMENT.payee} /><Row k="Amount" v={inr(r.amount)} /></div>
            <p className="mt-3 text-xs text-muted-foreground">Scan with any UPI app (GPay, PhonePe, Paytm, BHIM). The amount and reference are pre-filled.</p>
          </Card>
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-sans font-semibold"><Landmark className="size-4 text-primary" />Bank transfer (NEFT / IMPS / RTGS)</h2>
            <div className="mt-4">
              <Row k="Account name" v={b.accountName || TBA} /><Row k="Account no." v={b.accountNumber ? <span className="select-all">{b.accountNumber}</span> : TBA} />
              <Row k="IFSC" v={b.ifsc || TBA} /><Row k="Bank" v={b.bankName || TBA} /><Row k="Remarks" v={r.reference} />
            </div>
          </Card>
        </div>
      )}

      {r.status === "pending" || r.status === "submitted" ? (
        <Card className="p-5">
          <h2 className="font-sans font-semibold">{r.status === "pending" ? "After paying, submit your transaction reference" : "Update transaction reference"}</h2>
          {r.status === "submitted" && <p className="mt-2 flex items-center gap-2 text-sm"><Clock className="size-4 text-primary" />Received <span className="font-mono">{r.txn_ref}</span>. We verify payments manually, usually within 1 business day — your plan is activated after verification.</p>}
          <form action={submitTransaction} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <input type="hidden" name="id" value={r.id} />
            <div className="flex-1"><Label htmlFor="txn">UPI transaction ID / UTR number</Label><Input id="txn" name="txn" required minLength={6} maxLength={40} placeholder="e.g. 428917365012" defaultValue={r.txn_ref ?? ""} /></div>
            <Button type="submit">{r.status === "pending" ? "I have paid — submit" : "Update"}</Button>
          </form>
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        </Card>
      ) : (
        <Card className="p-5 text-sm">
          {r.status === "approved"
            ? <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" />Payment verified and your plan is active. Thank you!</p>
            : <p>This payment could not be verified{r.owner_note ? `: ${r.owner_note}` : "."} Please contact support with your reference.</p>}
        </Card>
      )}
    </div>
  );
}
