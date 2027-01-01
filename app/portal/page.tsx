import { ChevronRight, FileText, Inbox } from "lucide-react";
import Link from "next/link";
import { ComplaintForm } from "@/components/complaint-form";
import { PortalLogin } from "@/components/portal-auth";
import { PortalWarranty } from "@/components/portal-warranty";
import { Card } from "@/components/ui/card";
import { C_STATUS, fmtDur, scorecard, type Complaint, type Rma } from "@/lib/customer";
import { DOC_KIND, type Doc } from "@/lib/documents";
import { createClient } from "@/lib/supabase/server";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <PortalLogin />;
  await supabase.rpc("claim_portal");
  const { data: accounts } = await supabase.from("customers").select("id,name,company_id").eq("portal_user_id", user.id);
  if (!accounts?.length)
    return (
      <Card className="mx-auto max-w-lg py-14 text-center">
        <Inbox className="mx-auto size-10 text-primary" />
        <h1 className="mt-4 text-3xl">No account linked yet</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          We couldn&apos;t find a customer account for {user.email}. Ask your supplier&apos;s quality team to add this email to your account.
        </p>
      </Card>
    );
  const { data } = await supabase
    .from("complaints")
    .select("id,number,subject,status,severity,created_at,first_response_at,sla_due_at")
    .in("customer_id", accounts.map((a) => a.id))
    .order("created_at", { ascending: false });
  const complaints = (data ?? []) as Complaint[];
  const { data: rmaRows } = await supabase.from("rmas").select("*").in("customer_id", accounts.map((a) => a.id)).order("created_at", { ascending: false });
  const rmas = (rmaRows ?? []) as (Rma & { serial: string | null; purchase_date: string | null; in_warranty: boolean | null })[];
  // Supplier scorecard as seen by this customer (last 12 months)
  const yearAgo = Date.now() - 365 * 86_400_000;
  const card = scorecard(complaints.filter((c) => +new Date(c.created_at) > yearAgo), rmas.filter((r) => +new Date(r.created_at) > yearAgo));
  const { data: shared } = await supabase
    .from("documents")
    .select("id,code,title,kind,version,file_path,effective_at")
    .eq("share_with_customers", true)
    .eq("status", "open")
    .in("company_id", [...new Set(accounts.map((a) => a.company_id))])
    .order("code");
  const docs = (shared ?? []) as Doc[];
  const paths = docs.map((d) => d.file_path).filter(Boolean) as string[];
  const { data: urls } = paths.length ? await supabase.storage.from("documents").createSignedUrls(paths, 3600) : { data: [] };
  const url = new Map((urls ?? []).map((u) => [u.path, u.signedUrl]));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <section className="space-y-8">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-sm text-muted-foreground">Our quality performance for you · last 12 months</p><h2 className="mt-1 font-sans text-lg font-semibold">Supplier scorecard</h2></div>
            <span className="grid size-14 place-items-center rounded-xl bg-primary/10 text-3xl font-semibold text-primary" aria-label={`Grade ${card.grade}`}>{card.grade}</span>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {([["Cases", card.complaints], ["Open", card.open], ["Response on time", `${Math.round(card.slaPct)}%`], ["Avg. first response", card.avgResponse ? fmtDur(card.avgResponse) : "—"],
              ["Units returned", card.returnedQty], ["Warranty claims", rmas.filter((r) => r.is_warranty).length], ["Warranty value", `₹${card.warrantyCost.toLocaleString("en-IN")}`], ["Score", `${card.score}/100`]] as const).map(([k, v]) => (
              <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-lg font-semibold">{v}</dd></div>
            ))}
          </dl>
        </Card>
        <div className="space-y-4">
          <h1 className="text-4xl">Report a quality issue</h1>
          <ComplaintForm customers={accounts} portal />
        </div>
        <PortalWarranty accounts={accounts} claims={rmas.filter((r) => r.is_warranty)} />
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl">Your cases</h2>
        {complaints.length === 0 ? <p className="glass rounded-lg p-6 text-sm text-muted-foreground">No cases yet. We hope it stays that way.</p> : (
          <Card className="divide-y p-0">
            {complaints.map((c) => (
              <Link key={c.id} href={`/portal/${c.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-muted/50">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{c.subject}</p>
                  <p className="text-xs text-muted-foreground"><span className="font-mono">{c.number}</span> · {C_STATUS[c.status]}</p>
                </div>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </Card>
        )}
        <h2 className="pt-4 text-2xl">Shared documents</h2>
        {docs.length === 0 ? <p className="glass rounded-lg p-6 text-sm text-muted-foreground">Certificates, specifications and quality agreements shared with you will appear here.</p> : (
          <Card className="divide-y p-0">
            {docs.map((d) => (
              <a key={d.id} href={url.get(d.file_path!) ?? "#"} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-3 transition hover:bg-muted/50">
                <FileText className="size-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{d.title}</p>
                  <p className="text-xs text-muted-foreground"><span className="font-mono">{d.code}</span> · {DOC_KIND[d.kind]} · Rev {d.version}</p>
                </div>
              </a>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
