import { PackageOpen } from "lucide-react";
import type { Metadata } from "next";
import { CsNav } from "@/components/cs-nav";
import { RmaTable } from "@/components/rma-table";
import { Card, CardTitle } from "@/components/ui/card";
import type { Rma } from "@/lib/customer";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Returns & warranty" };

export default async function Page() {
  const supabase = await createClient();
  const { data } = await supabase.from("rmas").select("*, customers(name), complaints(number)").order("created_at", { ascending: false }).limit(300);
  const rmas = (data ?? []) as Rma[];
  const warranty = rmas.filter((r) => r.is_warranty);
  const stats = [
    ["Open RMAs", rmas.filter((r) => r.status !== "closed").length.toLocaleString()],
    ["Units returned", rmas.reduce((s, r) => s + (r.qty ?? 0), 0).toLocaleString()],
    ["Claims pending", warranty.filter((r) => r.claim_status === "submitted").length.toLocaleString()],
    ["Warranty cost", `$${warranty.filter((r) => ["approved", "paid"].includes(r.claim_status)).reduce((s, r) => s + (r.approved_amount ?? r.claim_amount ?? 0), 0).toLocaleString()}`],
  ];
  return (
    <div className="space-y-6">
      <CsNav active="/complaints/rma" title="Returns & warranty" subtitle="Authorize, receive, inspect and disposition returns — and settle warranty claims." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v]) => <Card key={l}><CardTitle>{l}</CardTitle><p className="mt-2 text-2xl font-semibold tabular-nums sm:text-3xl">{v}</p></Card>)}
      </div>
      {rmas.length ? <RmaTable rmas={rmas} /> : (
        <Card className="py-16 text-center">
          <PackageOpen className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">No returns. Your customers are happy.</h2>
          <p className="mt-2 text-sm text-muted-foreground">Issue an RMA from any complaint when parts need to come back.</p>
        </Card>
      )}
    </div>
  );
}
