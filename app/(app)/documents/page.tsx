import { BookCheck, FileText, Globe, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DocumentForm } from "@/components/document-form";
import { Card, CardTitle } from "@/components/ui/card";
import { appliesTo, DOC_KIND, DOC_STATUS, nextReview, reviewDue, type Doc } from "@/lib/documents";
import { getTenant } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Document control" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const { q = "", f = "all" } = await searchParams;
  const { supabase, user, companyId, role } = await getTenant();
  if (!companyId) return <p className="text-muted-foreground">You&apos;re not part of a workspace yet.</p>;
  const [{ data }, { data: pending }, { data: myAcks }] = await Promise.all([
    supabase.from("documents").select("*").eq("company_id", companyId).neq("kind", "coa").order("code"),
    supabase.from("document_versions").select("document_id").eq("company_id", companyId).eq("status", "pending_review"),
    supabase.from("acknowledgments").select("document_id,version").eq("user_id", user.id),
  ]);
  const docs = (data ?? []) as Doc[];
  const inReview = new Set((pending ?? []).map((p) => p.document_id as string));
  const acked = new Set((myAcks ?? []).map((a) => `${a.document_id}:${a.version}`));
  const toRead = docs.filter((d) => d.status === "open" && appliesTo(d, role) && !acked.has(`${d.id}:${d.version}`));
  const term = q.trim().toLowerCase();
  const rows = docs
    .filter((d) => !term || `${d.code} ${d.title}`.toLowerCase().includes(term))
    .filter((d) => f === "all" || (f === "review" ? inReview.has(d.id) : f === "due" ? reviewDue(d) : f === "read" ? toRead.includes(d) : d.kind === f));

  const stats = [
    ["Effective documents", docs.filter((d) => d.status === "open").length],
    ["Awaiting approval", inReview.size],
    ["Overdue for review", docs.filter((d) => reviewDue(d)).length],
    ["To read (you)", toRead.length],
  ];
  const filters: [string, string][] = [["all", "All"], ["read", "To read"], ["review", "In review"], ["due", "Review due"], ...Object.entries(DOC_KIND).filter(([k]) => k !== "coa")];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Document control</h1>
          <p className="mt-1 text-sm text-muted-foreground">Versioned SOPs and work instructions — approved, effective and acknowledged by the right people.</p>
        </div>
        <DocumentForm companyId={companyId} userId={user.id} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v]) => <Card key={l}><CardTitle>{l}</CardTitle><p className={cn("mt-2 text-2xl font-semibold tabular-nums sm:text-3xl", l === "To read (you)" && Number(v) > 0 && "text-primary")}>{v}</p></Card>)}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <form className="glass flex min-w-64 flex-1 items-center gap-2 rounded-lg px-4">
          <Search className="size-4 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="Search number or title…" className="h-11 flex-1 bg-transparent text-sm outline-none" />
          <input type="hidden" name="f" value={f} />
        </form>
        <nav className="flex gap-1 overflow-x-auto" aria-label="Filter documents">
          {filters.map(([k, l]) => (
            <Link key={k} href={`/documents?f=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={cn("whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition", f === k ? "bg-primary/15 text-primary ring-1 ring-primary/30" : "text-muted-foreground hover:bg-muted")}>{l}</Link>
          ))}
        </nav>
      </div>
      {rows.length === 0 ? (
        <Card className="py-16 text-center">
          <FileText className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-3xl">{docs.length ? "Nothing matches" : "Bring your SOPs under control"}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Upload a procedure, route it for approval and see who has read it — audit-ready from day one.</p>
        </Card>
      ) : (
        <Card className="divide-y p-0">
          {rows.map((d) => {
            const review = nextReview(d);
            return (
              <Link key={d.id} href={`/documents/${d.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-muted/50">
                <span className="w-20 shrink-0 font-mono text-sm font-semibold">{d.code}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{d.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{DOC_KIND[d.kind]}{d.version > 0 && ` · Rev ${d.version}`}{review && ` · review ${review.toLocaleDateString()}`}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {toRead.includes(d) && <BookCheck className="size-4 text-primary" aria-label="You need to read this" />}
                  {d.share_with_customers && <Globe className="size-4 text-muted-foreground" aria-label="Shared with customers" />}
                  {inReview.has(d.id) && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-500">In review</span>}
                  {reviewDue(d) && <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs text-destructive">Review due</span>}
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", DOC_STATUS[d.status].tone)}>{DOC_STATUS[d.status].label}</span>
                </div>
              </Link>
            );
          })}
        </Card>
      )}
    </div>
  );
}
