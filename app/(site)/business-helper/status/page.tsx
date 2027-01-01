import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { findOrder } from "../actions";

export const metadata: Metadata = { title: "My orders – Business Helper", robots: { index: false, follow: true } };

export default async function Status({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="text-4xl">My orders</h1>
      <p className="mt-2 text-muted-foreground">Enter your order reference (e.g. QCN-7KD2PX) and the email you used. Your order link was also emailed to you.</p>
      <form action={findOrder} className="mt-6 space-y-4">
        <div><Label htmlFor="ref">Order reference</Label><Input id="ref" name="reference" required pattern="[A-Za-z]{3}-[A-Za-z0-9]{6}" className="font-mono uppercase" /></div>
        <div><Label htmlFor="em">Email</Label><Input id="em" name="email" type="email" required /></div>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" className="w-full">Find my order</Button>
      </form>
    </div>
  );
}
