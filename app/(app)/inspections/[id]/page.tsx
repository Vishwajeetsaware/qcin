import { ArrowLeft, CheckCircle2, ShieldAlert, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Inspection report" };

type Result = { step_id: string; title: string; type: string; value: string; note: string; pass: boolean; files: string[]; unit?: string; lsl?: number | null; usl?: number | null };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: i } = await supabase
    .from("inspections")
    .select("*, checklist_templates(name,version), lots(code), plants(name), lines(name)")
    .eq("id", id)
    .maybeSingle();
  if (!i) notFound();

  const paths: string[] = [...(i.evidence ?? []), i.signature_url].filter(Boolean);
  const { data: signed } = paths.length ? await supabase.storage.from("evidence").createSignedUrls(paths, 3600) : { data: [] };
  const url = Object.fromEntries((signed ?? []).map((s) => [s.path, s.signedUrl]));
  const results = (i.results ?? []) as Result[];
  const meta = [
    ["Lot", i.lots?.code], ["Plant", i.plants?.name], ["Line", i.lines?.name], ["Shift", i.shift],
    ["Type", i.type?.replace("_", "-")], ["Defective", `${i.defect_qty} / ${i.inspected_qty}`], ["Date", new Date(i.created_at).toLocaleString()],
    ["Checklist", i.checklist_templates && `${i.checklist_templates.name} · v${i.checklist_templates.version}`],
  ];

  return (
    <article className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" asChild><Link href="/inspections"><ArrowLeft />All inspections</Link></Button>
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="mr-auto text-4xl sm:text-5xl">{i.checklist_templates?.name ?? "Inspection"}</h1>
        <span className={cn("inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium", i.passed ? "bg-accent/15 text-accent" : "bg-destructive/15 text-destructive")}>
          {i.passed ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}{i.passed ? "Passed" : "Failed"}
        </span>
        {i.lot_id && <Button variant="outline" asChild><Link href={`/traceability/${i.lot_id}`}>Trace lot</Link></Button>}
        {!i.passed && <Button asChild><Link href={`/ncr/new?inspection=${i.id}`}><ShieldAlert />Raise NCR</Link></Button>}
      </header>

      <Card className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {meta.map(([l, v]) => <div key={l}><CardTitle className="text-xs">{l}</CardTitle><p className="mt-1 truncate text-sm font-medium">{v || "—"}</p></div>)}
      </Card>

      <Card className="divide-y p-0">
        {results.map((r) => (
          <section key={r.step_id} className="space-y-2 px-5 py-4">
            <div className="flex items-start gap-3">
              {r.pass ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{r.title}</p>
                {r.note && <p className="text-sm text-muted-foreground">{r.note}</p>}
              </div>
              <div className="text-right font-mono text-sm">
                {r.value ? `${r.value}${r.unit ? ` ${r.unit}` : ""}` : "—"}
                {r.type === "measure" && <p className="text-xs text-muted-foreground">{r.lsl ?? "—"} – {r.usl ?? "—"}</p>}
              </div>
            </div>
            {r.files.length > 0 && (
              <div className="flex flex-wrap gap-2 pl-7">
                {r.files.map((f) => url[f] && (/voice-note-/.test(f)
                  ? <audio key={f} src={url[f]} controls className="h-10 self-center" aria-label="Voice note" />
                  : <a key={f} href={url[f]} target="_blank" rel="noreferrer" className="size-24 overflow-hidden rounded-md border transition hover:opacity-80">
                    {/\.(mp4|mov|webm|m4v)$/i.test(f) ? <video src={url[f]} className="size-full object-cover" /> : <img src={url[f]} alt={r.title} className="size-full object-cover" />}
                  </a>
                ))}
              </div>
            )}
          </section>
        ))}
      </Card>

      {i.signature_url && url[i.signature_url] && (
        <Card>
          <CardTitle>Inspector signature</CardTitle>
          <img src={url[i.signature_url]} alt="Inspector signature" className="mt-3 h-28 rounded-md bg-white p-2" />
        </Card>
      )}
    </article>
  );
}
