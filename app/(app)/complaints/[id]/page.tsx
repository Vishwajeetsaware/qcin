import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ComplaintFiles } from "@/components/complaint-files";
import { ComplaintSidebar } from "@/components/complaint-sidebar";
import { CustomFieldValues } from "@/components/custom-fields";
import { Thread } from "@/components/thread";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { CHANNELS, complaintFiles, type Complaint, type Message, type Rma } from "@/lib/customer";
import { SEVERITY } from "@/lib/ncr";
import { fieldsFor, getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Complaint" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, { data: msgs }, { data: rmas }] = await Promise.all([
    supabase.from("complaints").select("*, customers(name), lots(code), ncrs(number,status)").eq("id", id).maybeSingle(),
    supabase.from("complaint_messages").select("id,body,internal,from_customer,created_at").eq("complaint_id", id).order("created_at"),
    supabase.from("rmas").select("*").eq("complaint_id", id).order("created_at"),
  ]);
  if (!data) notFound();
  const c = data as Complaint;
  const [files, settings] = await Promise.all([complaintFiles(supabase, c.company_id, c.id), getSettings(supabase, c.company_id)]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Button variant="ghost" size="sm" asChild><Link href="/complaints"><ArrowLeft />All complaints</Link></Button>
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-muted-foreground">{c.number}</span>
          <span className={cn("rounded-full px-2 py-0.5 font-medium capitalize", SEVERITY[c.severity])}>{c.severity}</span>
          <span className="rounded-full bg-muted px-2 py-0.5">{CHANNELS[c.channel as keyof typeof CHANNELS]}</span>
        </div>
        <h1 className="text-4xl sm:text-5xl">{c.subject}</h1>
        <p className="text-sm text-muted-foreground">{c.customers?.name} · opened {new Date(c.created_at).toLocaleString()}{c.serial && <> · serial <span className="font-mono">{c.serial}</span></>}</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card><CardTitle>Customer&apos;s report</CardTitle><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{c.description || "No details provided."}</p>
            <div className="mt-4"><CustomFieldValues fields={fieldsFor(settings, "complaints")} values={(data as { custom: Record<string, string> | null }).custom} /></div></Card>
          <Thread complaintId={c.id} companyId={c.company_id} messages={(msgs ?? []) as Message[]} mode="staff" />
        </div>
        <div className="space-y-4">
          <ComplaintSidebar c={c} rmas={(rmas ?? []) as Rma[]} />
          <ComplaintFiles companyId={c.company_id} complaintId={c.id} files={files} />
        </div>
      </div>
    </div>
  );
}
