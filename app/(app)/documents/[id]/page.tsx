import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentWorkspace } from "@/components/document-workspace";
import { Button } from "@/components/ui/button";
import { DOC_KIND, DOC_STATUS, nextReview, reviewDue, roleLabel, type Ack, type Doc, type DocVersion } from "@/lib/documents";
import { getMembers, getTenant } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Document" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, companyId, role } = await getTenant();
  const [{ data }, { data: versions }, { data: acks }, members] = await Promise.all([
    supabase.from("documents").select("*").eq("id", id).maybeSingle(),
    supabase.from("document_versions").select("*").eq("document_id", id).order("version", { ascending: false }),
    supabase.from("acknowledgments").select("user_id,version,acknowledged_at").eq("document_id", id),
    companyId ? getMembers(supabase, companyId) : Promise.resolve([]),
  ]);
  if (!data) notFound();
  const doc = data as Doc;
  const review = nextReview(doc);
  const meta = [
    ["Type", DOC_KIND[doc.kind]], ["Current revision", doc.version ? `Rev ${doc.version}` : "None yet"],
    ["Effective since", doc.effective_at && new Date(doc.effective_at).toLocaleDateString()], ["Next review", review?.toLocaleDateString()],
    ["Owner", members.find((m) => m.id === doc.owner_id)?.name], ["Audience", doc.audience.length ? doc.audience.map(roleLabel).join(", ") : "Everyone"],
  ];

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild><Link href="/documents"><ArrowLeft />All documents</Link></Button>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-muted-foreground">{doc.code}</span>
          <span className={cn("rounded-full px-2 py-0.5 font-medium", DOC_STATUS[doc.status].tone)}>{DOC_STATUS[doc.status].label}</span>
          {reviewDue(doc) && <span className="rounded-full bg-destructive/15 px-2 py-0.5 font-medium text-destructive">Periodic review overdue</span>}
        </div>
        <h1 className="text-4xl sm:text-5xl">{doc.title}</h1>
        {doc.description && <p className="max-w-3xl text-sm text-muted-foreground">{doc.description}</p>}
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          {meta.filter(([, v]) => v).map(([l, v]) => <div key={l}><dt className="text-xs text-muted-foreground">{l}</dt><dd className="text-sm font-medium">{v}</dd></div>)}
        </dl>
      </header>
      <DocumentWorkspace doc={doc} versions={(versions ?? []) as DocVersion[]} acks={(acks ?? []) as Ack[]} members={members} me={{ id: user.id, role }} />
    </div>
  );
}
