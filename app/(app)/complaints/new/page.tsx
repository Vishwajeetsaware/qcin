import type { Metadata } from "next";
import Link from "next/link";
import { ComplaintForm } from "@/components/complaint-form";
import { fieldsFor, getSettings } from "@/lib/settings";
import { getTenant } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Log complaint" };

export default async function Page() {
  const { supabase, companyId } = await getTenant();
  const { data } = await supabase.from("customers").select("id,name,company_id").order("name");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-4xl sm:text-5xl">Log a customer complaint</h1>
        <p className="mt-1 text-sm text-muted-foreground">The SLA clock starts now. Lot and serial numbers are traced automatically.</p>
      </div>
      {data?.length ? <ComplaintForm customers={data} customFields={companyId ? fieldsFor(await getSettings(supabase, companyId), "complaints") : []} /> : (
        <p className="glass rounded-lg p-6 text-sm">First, <Link href="/complaints/customers" className="font-medium text-primary hover:underline">add a customer</Link> and set their response SLA.</p>
      )}
    </div>
  );
}
