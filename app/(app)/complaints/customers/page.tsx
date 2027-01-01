import type { Metadata } from "next";
import { CsNav } from "@/components/cs-nav";
import { CustomerManager } from "@/components/customer-manager";
import { scorecard, type Complaint, type Customer, type Rma } from "@/lib/customer";
import { getTenant } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Customer scorecards" };

export default async function Page() {
  const { supabase, companyId } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  const since = new Date(Date.now() - 365 * 864e5).toISOString();
  const [cu, co, rm] = await Promise.all([
    supabase.from("customers").select("id,name,email,sla_hours,portal_user_id").eq("company_id", companyId).order("name"),
    supabase.from("complaints").select("customer_id,severity,status,created_at,first_response_at,sla_due_at").eq("company_id", companyId).gte("created_at", since),
    supabase.from("rmas").select("customer_id,qty,is_warranty,claim_amount,approved_amount").eq("company_id", companyId).gte("created_at", since),
  ]);
  const complaints = (co.data ?? []) as Complaint[];
  const rmas = (rm.data ?? []) as Rma[];
  const rows = ((cu.data ?? []) as Customer[])
    .map((customer) => ({ customer, stats: scorecard(complaints.filter((c) => c.customer_id === customer.id), rmas.filter((r) => r.customer_id === customer.id)) }))
    .sort((a, b) => a.stats.score - b.stats.score);
  return (
    <div className="space-y-6">
      <CsNav active="/complaints/customers" title="Customer scorecards" subtitle="Relationship health over the last 12 months — SLA performance, complaint severity and returns." />
      <CustomerManager companyId={companyId} rows={rows} />
    </div>
  );
}
