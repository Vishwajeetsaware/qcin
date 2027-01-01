import Link from "next/link";
import { Card } from "@/components/ui/card";
import { findItem } from "@/lib/business-helper";
import { createClient } from "@/lib/supabase/server";

// Approved Business Helper purchases for the signed-in user (matched by confirmed email)
export async function MyPlans({ empty = false }: { empty?: boolean }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_bh_orders");
  if (!data?.length) return empty ? <p className="mx-auto mt-8 max-w-6xl px-4 text-sm text-muted-foreground">No approved purchases yet. Items appear here once your payment is verified. <Link href="/business-helper" className="text-primary hover:underline">Browse Business Helper</Link></p> : null;
  return (
    <section className="mx-auto mt-8 max-w-6xl px-4">
      <h2 className="text-2xl">My Plans</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((o: { item_id: string; amount: number; reference: string; access_token: string; decided_at: string | null }) => (
          <Card key={o.reference} className="p-4 text-sm">
            <p className="font-medium">{findItem(o.item_id)?.item.name ?? o.item_id}</p>
            <p className="text-muted-foreground">₹{o.amount.toLocaleString("en-IN")} · {o.reference}{o.decided_at && ` · ${new Date(o.decided_at).toLocaleDateString("en-IN")}`}</p>
            <Link href={`/business-helper/order/${o.access_token}`} className="mt-2 inline-block text-primary hover:underline">Open / download →</Link>
          </Card>
        ))}
      </div>
    </section>
  );
}
