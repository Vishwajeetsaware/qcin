import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuditWorkspace } from "@/components/audit-workspace";
import { Button } from "@/components/ui/button";
import { A_TYPE, type Audit, type Finding } from "@/lib/audit";
import { getMembers, getTenant } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Audit" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, companyId } = await getTenant();
  const [{ data }, { data: findings }, members] = await Promise.all([
    supabase.from("audits").select("*, suppliers(name), plants(name)").eq("id", id).maybeSingle(),
    supabase.from("audit_findings").select("*, ncrs(number,status)").eq("audit_id", id).order("created_at"),
    companyId ? getMembers(supabase, companyId) : Promise.resolve([]),
  ]);
  if (!data) notFound();
  const audit = data as Audit;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="print:hidden"><Button variant="ghost" size="sm" asChild><Link href="/audits"><ArrowLeft />Audit programme</Link></Button></div>
      <header className="space-y-2 print:hidden">
        <p className="text-xs text-muted-foreground"><span className="font-mono">{audit.number}</span> · {A_TYPE[audit.type]}{audit.standard && ` · ${audit.standard}`}</p>
        <h1 className="text-4xl sm:text-5xl">{audit.title}</h1>
        <p className="text-sm text-muted-foreground">
          {[audit.scheduled_at && new Date(audit.scheduled_at).toLocaleDateString(), audit.suppliers?.name ?? audit.plants?.name, audit.area, audit.scope].filter(Boolean).join(" · ")}
        </p>
      </header>
      <AuditWorkspace audit={audit} findings={(findings ?? []) as Finding[]} members={members} />
    </div>
  );
}
