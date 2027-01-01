import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { findItem } from "@/lib/business-helper";
import { PAYMENT } from "@/lib/payment";
import { createOrder } from "../../actions";

export const metadata: Metadata = { title: "Checkout – Business Helper", robots: { index: false, follow: true } };

export default async function Checkout({ params, searchParams }: { params: Promise<{ item: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ item }, { error }] = await Promise.all([params, searchParams]);
  const found = findItem(item);
  if (!found) notFound();
  const it = found.item;
  return (
    <div className="mx-auto max-w-xl py-10">
      <Link href="/business-helper" className="text-sm text-muted-foreground hover:text-primary">← Business Helper</Link>
      <h1 className="mt-3 text-4xl">{it.name}</h1>
      <p className="mt-2 text-muted-foreground">{it.summary}</p>
      <p className="mt-4 text-3xl font-semibold">₹{it.price.toLocaleString("en-IN")}{found.kind === "service" && <span className="ml-2 text-sm font-normal text-muted-foreground">starting price</span>}</p>
      {!PAYMENT.upiId ? (
        <Card className="mt-6 p-5 text-sm">Online ordering opens soon — payment details are being set up. Meanwhile please <Link href="/business-helper#services" className="text-primary hover:underline">send an enquiry</Link>.</Card>
      ) : (
        <form action={createOrder} className="mt-6 space-y-4">
          <input type="hidden" name="item" value={it.id} />
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          <div><Label htmlFor="name">Your name</Label><Input id="name" name="name" required minLength={2} maxLength={100} autoComplete="name" /></div>
          <div><Label htmlFor="email">Email (order link and downloads are sent here)</Label><Input id="email" name="email" type="email" required autoComplete="email" /></div>
          <div><Label htmlFor="phone">Phone (optional)</Label><Input id="phone" name="phone" type="tel" pattern="[0-9+\s\-]{7,20}" autoComplete="tel" /></div>
          {found.kind === "service" && <div><Label htmlFor="notes">Brief requirements</Label><textarea id="notes" name="notes" rows={3} maxLength={1000} className="w-full rounded-md border bg-background/50 p-3 text-sm" /></div>}
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          <Button type="submit" className="w-full">Continue to UPI payment</Button>
          <p className="text-xs text-muted-foreground">Payments are verified manually. By ordering you accept the <Link href="/terms" className="text-primary hover:underline">terms</Link> and <Link href="/refund-policy" className="text-primary hover:underline">refund policy</Link>.</p>
        </form>
      )}
    </div>
  );
}
