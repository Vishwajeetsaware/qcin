import { ArrowLeft, Check, CircleDashed } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ComplaintFiles } from "@/components/complaint-files";
import { Portal8dButton } from "@/components/portal-8d-button";
import { Thread } from "@/components/thread";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { C_STATUS, complaintFiles, RMA_STATUS, type Complaint, type Message, type Rma } from "@/lib/customer";
import { KINDS, stageLabel, type ActionKind, type Status } from "@/lib/ncr";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

type EightD = {
  number: string; status: Status; problem: string; root_cause: string | null; team: string | null; closure: string | null; closed_at: string | null;
  actions: { kind: ActionKind; description: string; status: Status; verified: boolean | null }[];
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/portal");
  const { data: accounts } = await supabase.from("customers").select("id").eq("portal_user_id", user.id);
  const { data } = await supabase.from("complaints").select("*").eq("id", id).in("customer_id", (accounts ?? []).map((a) => a.id)).maybeSingle();
  if (!data) notFound();
  const c = data as Complaint;
  const [{ data: msgs }, { data: rmas }, { data: d8 }] = await Promise.all([
    supabase.from("complaint_messages").select("id,body,internal,from_customer,created_at").eq("complaint_id", id).eq("internal", false).order("created_at"),
    supabase.from("rmas").select("id,number,qty,status,is_warranty,claim_status").eq("complaint_id", id),
    supabase.rpc("portal_8d", { cid: id }),
  ]);
  const report = d8 as EightD | null;
  const files = await complaintFiles(supabase, c.company_id, c.id);
  const at = c.status === "closed" ? 2 : c.status === "open" ? 0 : 1;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild><Link href="/portal"><ArrowLeft />Your cases</Link></Button>
      <header>
        <p className="font-mono text-xs text-muted-foreground">{c.number}</p>
        <h1 className="mt-1 text-4xl">{c.subject}</h1>
        <ol className="mt-5 flex items-center gap-2">
          {["Received", "Investigating", "Resolved"].map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2">
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs", i <= at ? "bg-primary text-primary-foreground" : "border text-muted-foreground")}>
                {i < at || c.status === "closed" ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={cn("text-sm", i === at ? "font-medium" : "text-muted-foreground")}>{s}</span>
              {i < 2 && <span className={cn("h-px flex-1", i < at ? "bg-primary" : "bg-border")} />}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-muted-foreground">Current status: {C_STATUS[c.status]}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="space-y-3">
          <h2 className="text-2xl">Conversation</h2>
          <Thread complaintId={c.id} companyId={c.company_id} messages={(msgs ?? []) as Message[]} mode="portal" />
        </section>
        <aside className="space-y-4">
          {report && (
            <Card className="space-y-3">
              <CardTitle>8D investigation · <span className="font-mono">{report.number}</span></CardTitle>
              <p className="text-xs text-muted-foreground">Stage: {stageLabel(report.status)}</p>
              {report.root_cause && <div><p className="text-xs font-medium">Root cause</p><p className="text-sm">{report.root_cause}</p></div>}
              {(["containment", "corrective", "preventive"] as const).map((k) => {
                const list = report.actions.filter((a) => a.kind === k);
                return list.length ? (
                  <div key={k}>
                    <p className="text-xs font-medium">{KINDS[k].label} actions</p>
                    <ul className="mt-1 space-y-1">
                      {list.map((a, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-sm">
                          {a.status === "closed" ? <Check className="mt-0.5 size-3.5 shrink-0 text-accent" /> : <CircleDashed className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />}
                          <span>{a.description}{a.verified && <span className="text-xs text-accent"> · verified effective</span>}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null;
              })}
              {report.closure && <div><p className="text-xs font-medium">Closure</p><p className="text-sm">{report.closure}</p></div>}
              {report.status === "closed" && <Portal8dButton data={{
                company: "8D Report", number: report.number, title: report.problem, created_at: c.created_at, closed_at: report.closed_at,
                root_cause: report.root_cause, team: report.team, closure: report.closure, customer: null,
                actions: report.actions.map((a) => ({ kind: a.kind, description: a.description, status: a.status, verified: a.verified })),
              }} />}
            </Card>
          )}
          {((rmas ?? []) as Rma[]).map((r) => (
            <Card key={r.id} className="space-y-1">
              <CardTitle>Return <span className="font-mono">{r.number}</span></CardTitle>
              <p className="text-sm">{r.qty ?? "—"} pcs · {RMA_STATUS[r.status]}</p>
              {r.is_warranty && <p className="text-xs capitalize text-muted-foreground">Warranty claim: {r.claim_status}</p>}
            </Card>
          ))}
          <ComplaintFiles companyId={c.company_id} complaintId={c.id} files={files} />
          <Card><CardTitle>Your report</CardTitle><p className="mt-2 whitespace-pre-wrap text-sm">{c.description || "—"}</p></Card>
        </aside>
      </div>
    </div>
  );
}
