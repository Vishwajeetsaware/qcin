"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, CircleAlert, Loader2, Plus, Printer, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { A_STAGES, A_TYPE, auditGate, F_KIND, newQuestion, RESPONSES, responseKind, type Audit, type Finding, type FindingKind, type Question, type Response } from "@/lib/audit";
import { stageLabel } from "@/lib/ncr";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Member = { id: string; name: string };
type Res = PromiseLike<{ error: { message: string } | null }>;
const TABS = [["checklist", "Checklist"], ["findings", "Findings"], ["report", "Report"]] as const;
const sel = "h-9 rounded-md border bg-background/50 px-2 text-xs outline-none focus:border-primary";

export function AuditWorkspace({ audit, findings, members }: { audit: Audit; findings: Finding[]; members: Member[] }) {
  const router = useRouter();
  const supabase = useMemo(createClient, []);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>(audit.status === "pending_review" || audit.status === "closed" ? "report" : "checklist");
  const [list, setList] = useState<Question[]>(audit.checklist);
  const [draft, setDraft] = useState({ clause: "", question: "" });
  const [manual, setManual] = useState({ kind: "observation" as FindingKind, clause: "", description: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const name = (id: string | null) => members.find((m) => m.id === id)?.name ?? "Unassigned";
  const fieldwork = audit.status === "in_progress";
  const editable = audit.status === "open" || fieldwork;
  const stage = A_STAGES.findIndex((s) => s.status === audit.status);
  const next = A_STAGES[stage + 1];
  const blocker = auditGate({ ...audit, checklist: list }, findings);

  const run = async (...ps: Res[]) => {
    setBusy(true);
    const results = await Promise.all(ps);
    const err = results.find((r) => r.error)?.error;
    setBusy(false);
    setError(err?.message ?? "");
    if (!err) router.refresh();
    return !err;
  };
  const saveList = (l: Question[]) => (setList(l), supabase.from("audits").update({ checklist: l }).eq("id", audit.id));
  const saveAudit = (patch: Partial<Audit>) => run(supabase.from("audits").update(patch).eq("id", audit.id));
  const saveFinding = (id: string, patch: Partial<Finding>) => run(supabase.from("audit_findings").update(patch).eq("id", id));

  const respond = (qn: Question, r: Response) => {
    const l = list.map((x) => (x.id === qn.id ? { ...x, response: r } : x));
    const existing = findings.find((f) => f.question_id === qn.id);
    const kind = responseKind(r);
    const sync: Res[] = [];
    if (kind && !existing)
      sync.push(supabase.from("audit_findings").insert({ company_id: audit.company_id, audit_id: audit.id, question_id: qn.id, clause: qn.clause, kind, description: qn.notes ? `${qn.question} — ${qn.notes}` : qn.question }));
    else if (kind && existing && existing.kind !== kind) sync.push(supabase.from("audit_findings").update({ kind }).eq("id", existing.id));
    else if (!kind && existing && existing.status === "open" && !existing.ncr_id) sync.push(supabase.from("audit_findings").delete().eq("id", existing.id));
    run(saveList(l), ...sync);
  };

  const raiseNcr = async (f: Finding) => {
    setBusy(true);
    const { data, error } = await supabase.from("ncrs").insert({
      company_id: audit.company_id, status: "open", severity: f.kind === "major" ? "high" : "medium", supplier_id: audit.supplier_id, owner_id: f.owner_id, due_date: f.due_date,
      title: `Audit ${audit.number} finding${f.clause ? ` (${f.clause})` : ""}`, description: `${F_KIND[f.kind].label} raised during ${audit.title}.\n\n${f.description}`,
    }).select("id").single();
    if (error) return (setBusy(false), setError(error.message));
    await saveFinding(f.id, { ncr_id: data.id });
  };

  const counts = (Object.keys(F_KIND) as FindingKind[]).map((k) => [k, findings.filter((f) => f.kind === k).length] as const);
  const answered = list.filter((x) => x.response && x.response !== "na");
  const conformity = answered.length ? Math.round((answered.filter((x) => x.response === "conform" || x.response === "ofi").length / answered.length) * 100) : null;

  return (
    <div className="space-y-6">
      <Card className="print:hidden">
        <ol className="grid grid-cols-4 gap-2">
          {A_STAGES.map((s, i) => (
            <li key={s.status} className="relative flex flex-col items-center gap-2 text-center">
              {i > 0 && <span className="absolute right-1/2 top-4 h-0.5 w-full bg-border"><motion.span className="block h-full bg-primary" initial={{ width: 0 }} animate={{ width: i <= stage ? "100%" : 0 }} /></span>}
              <span className={cn("relative z-10 grid size-8 place-items-center rounded-full border text-xs font-semibold",
                i < stage || audit.status === "closed" ? "border-primary bg-primary text-primary-foreground" : i === stage ? "border-primary bg-background text-primary ring-4 ring-primary/20" : "bg-background text-muted-foreground")}>
                {i < stage || audit.status === "closed" ? <Check className="size-4" /> : i + 1}
              </span>
              <span className={cn("text-xs", i === stage ? "font-medium" : "text-muted-foreground")}>{s.label}</span>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t pt-4">
          {blocker && <p className="mr-auto flex items-center gap-1.5 text-sm text-muted-foreground"><CircleAlert className="size-4 text-amber-500" />{blocker}</p>}
          {audit.status === "closed" ? (
            <Button variant="outline" disabled={busy} onClick={() => saveAudit({ status: "pending_review", completed_at: null })}><RotateCcw />Reopen</Button>
          ) : next && (
            <Button disabled={!!blocker || busy} onClick={() => saveAudit({ status: next.status, ...(next.status === "closed" && { completed_at: new Date().toISOString() }) })}>
              {busy ? <Loader2 className="animate-spin" /> : <ArrowRight />}{{ in_progress: "Start fieldwork", pending_review: "Finish fieldwork", closed: "Close audit" }[next.status as string]}
            </Button>
          )}
        </div>
      </Card>

      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

      <nav className="flex gap-1 border-b print:hidden" aria-label="Audit sections">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("relative px-4 py-2.5 text-sm transition", tab === k ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {l}{k === "findings" && findings.length > 0 && <span className="ml-1.5 rounded-full bg-muted px-1.5 text-[10px]">{findings.length}</span>}
            {tab === k && <motion.span layoutId="audit-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-primary" />}
          </button>
        ))}
      </nav>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {tab === "checklist" && (
            <Card className="space-y-4">
              {audit.status === "open" && <p className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">Tailor the checklist now, then start fieldwork to record responses.</p>}
              <ol className="divide-y">
                {list.map((qn, i) => (
                  <li key={qn.id} className="space-y-2 py-4">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 w-12 shrink-0 font-mono text-xs font-semibold text-primary">{qn.clause || i + 1}</span>
                      <p className="flex-1 text-sm">{qn.question}</p>
                      {audit.status === "open" && <button onClick={() => run(saveList(list.filter((x) => x.id !== qn.id)))} aria-label="Remove question" className="text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pl-15">
                      {RESPONSES.map((r) => (
                        <button key={r.v} disabled={!fieldwork || busy} onClick={() => respond(qn, r.v)}
                          className={cn("rounded-full px-3 py-1 text-xs font-medium transition disabled:cursor-not-allowed", qn.response === r.v ? cn(r.tone, "ring-1") : "border text-muted-foreground enabled:hover:bg-muted")}>
                          {r.label}
                        </button>
                      ))}
                    </div>
                    {(fieldwork || qn.notes) && (
                      <Input className="ml-15 h-9 w-[calc(100%-3.75rem)] text-xs" defaultValue={qn.notes} disabled={!fieldwork} placeholder="Objective evidence: records sampled, people interviewed, observations…"
                        onBlur={(e) => e.target.value !== qn.notes && run(saveList(list.map((x) => (x.id === qn.id ? { ...x, notes: e.target.value } : x))))} />
                    )}
                  </li>
                ))}
              </ol>
              {editable && (
                <div className="flex gap-2 border-t pt-4">
                  <Input className="h-10 w-24 font-mono" placeholder="Clause" value={draft.clause} onChange={(e) => setDraft({ ...draft, clause: e.target.value })} />
                  <Input className="h-10" placeholder="Add a question…" value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })}
                    onKeyDown={(e) => e.key === "Enter" && draft.question.trim() && (run(saveList([...list, newQuestion(draft.clause, draft.question.trim())])), setDraft({ clause: "", question: "" }))} />
                  <Button disabled={!draft.question.trim() || busy} onClick={() => (run(saveList([...list, newQuestion(draft.clause, draft.question.trim())])), setDraft({ clause: "", question: "" }))}><Plus />Add</Button>
                </div>
              )}
            </Card>
          )}

          {tab === "findings" && (
            <div className="space-y-4">
              {findings.length === 0 ? <Card className="py-10 text-center text-sm text-muted-foreground">No findings yet. Nonconformities and OFIs from the checklist land here automatically.</Card> : findings.map((f) => (
                <Card key={f.id} className="space-y-3">
                  <div className="flex flex-wrap items-start gap-2">
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", F_KIND[f.kind].tone)}>{F_KIND[f.kind].label}</span>
                    {f.clause && <span className="font-mono text-xs text-muted-foreground">{f.clause}</span>}
                    <span className={cn("ml-auto rounded-full px-2 py-0.5 text-xs", f.status === "closed" ? "bg-accent/15 text-accent" : "bg-muted")}>{f.status === "closed" ? "Closed" : "Open"}</span>
                  </div>
                  <textarea defaultValue={f.description} rows={2} disabled={f.status === "closed"} onBlur={(e) => e.target.value !== f.description && saveFinding(f.id, { description: e.target.value })}
                    className="w-full rounded-md border bg-background/50 p-2.5 text-sm outline-none focus:border-primary disabled:opacity-70" />
                  <div className="flex flex-wrap items-center gap-2">
                    <select className={sel} defaultValue={f.owner_id ?? ""} onChange={(e) => saveFinding(f.id, { owner_id: e.target.value || null })}>
                      <option value="">Owner</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                    <Input type="date" className="h-9 w-40 text-xs" defaultValue={f.due_date ?? ""} onChange={(e) => saveFinding(f.id, { due_date: e.target.value || null })} />
                    {f.ncr_id ? (
                      <Link href={`/ncr/${f.ncr_id}`} className="flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs transition hover:bg-muted"><ShieldAlert className="size-3.5" />{f.ncrs?.number} · {f.ncrs && stageLabel(f.ncrs.status)}</Link>
                    ) : (f.kind === "major" || f.kind === "minor") && f.status === "open" && (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => raiseNcr(f)}><ShieldAlert />Raise NCR / CAPA</Button>
                    )}
                    <div className="ml-auto">
                      {f.status === "open"
                        ? <Button size="sm" disabled={busy} onClick={() => { const n = prompt("Closure evidence / verification notes"); if (n !== null) saveFinding(f.id, { status: "closed", closure_notes: n, closed_at: new Date().toISOString() }); }}><Check />Close</Button>
                        : <Button size="sm" variant="ghost" disabled={busy} onClick={() => saveFinding(f.id, { status: "open", closed_at: null })}><RotateCcw />Reopen</Button>}
                    </div>
                  </div>
                  {f.closure_notes && <p className="text-xs text-muted-foreground">Closure: {f.closure_notes}</p>}
                </Card>
              ))}
              {audit.status !== "closed" && (
                <Card className="flex flex-wrap gap-2">
                  <select className={cn(sel, "h-10")} value={manual.kind} onChange={(e) => setManual({ ...manual, kind: e.target.value as FindingKind })}>
                    {(Object.keys(F_KIND) as FindingKind[]).map((k) => <option key={k} value={k}>{F_KIND[k].label}</option>)}
                  </select>
                  <Input className="h-10 w-24 font-mono" placeholder="Clause" value={manual.clause} onChange={(e) => setManual({ ...manual, clause: e.target.value })} />
                  <Input className="h-10 min-w-48 flex-1" placeholder="Describe the finding…" value={manual.description} onChange={(e) => setManual({ ...manual, description: e.target.value })} />
                  <Button disabled={busy || manual.description.trim().length < 3} onClick={async () => (await run(supabase.from("audit_findings").insert({ company_id: audit.company_id, audit_id: audit.id, kind: manual.kind, clause: manual.clause || null, description: manual.description.trim() }))) && setManual({ ...manual, clause: "", description: "" })}>
                    <Plus />Add finding
                  </Button>
                </Card>
              )}
            </div>
          )}

          {tab === "report" && (
            <Card className="space-y-6 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-muted-foreground">{audit.number} · Audit report</p>
                  <h2 className="mt-1 text-3xl">{audit.title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[A_TYPE[audit.type], audit.standard, audit.suppliers?.name ?? audit.plants?.name, audit.area, audit.scheduled_at && new Date(audit.scheduled_at).toLocaleDateString(), `Lead auditor: ${name(audit.auditor_id)}`, audit.auditee && `Auditee: ${audit.auditee}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <Button variant="outline" className="print:hidden" onClick={() => window.print()}><Printer />Print / PDF</Button>
              </div>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-md bg-muted/60 p-3"><dd className="text-2xl font-semibold tabular-nums">{conformity != null ? `${conformity}%` : "—"}</dd><dt className="text-xs text-muted-foreground">Conformity</dt></div>
                {counts.map(([k, n]) => <div key={k} className="rounded-md bg-muted/60 p-3"><dd className="text-2xl font-semibold tabular-nums">{n}</dd><dt className="text-xs text-muted-foreground">{F_KIND[k].label}</dt></div>)}
              </dl>
              <div className="space-y-2">
                <h3 className="font-sans text-sm font-semibold">Summary & conclusion</h3>
                <textarea rows={4} defaultValue={audit.summary ?? ""} disabled={audit.status === "closed"} placeholder="Overall effectiveness of the system/process, strengths, key risks, recommendation…"
                  onBlur={(e) => e.target.value !== (audit.summary ?? "") && saveAudit({ summary: e.target.value })}
                  className="w-full rounded-md border bg-background/50 p-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15" />
              </div>
              {findings.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-sans text-sm font-semibold">Findings</h3>
                  <ul className="space-y-2">
                    {findings.map((f) => (
                      <li key={f.id} className="flex gap-3 text-sm print:break-inside-avoid">
                        <span className={cn("h-fit shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", F_KIND[f.kind].tone)}>{F_KIND[f.kind].label}</span>
                        <span className="flex-1">{f.clause && <span className="font-mono text-muted-foreground">{f.clause} </span>}{f.description}
                          <span className="block text-xs text-muted-foreground">{name(f.owner_id)}{f.due_date && ` · due ${new Date(f.due_date).toLocaleDateString()}`} · {f.status}{f.ncrs && ` · ${f.ncrs.number}`}</span></span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="space-y-2">
                <h3 className="font-sans text-sm font-semibold">Checklist results</h3>
                <table className="w-full text-xs">
                  <tbody className="divide-y">
                    {list.map((qn) => (
                      <tr key={qn.id} className="print:break-inside-avoid">
                        <td className="w-14 py-1.5 align-top font-mono text-muted-foreground">{qn.clause}</td>
                        <td className="py-1.5 pr-2">{qn.question}{qn.notes && <span className="block text-muted-foreground">{qn.notes}</span>}</td>
                        <td className="w-20 py-1.5 text-right align-top">{RESPONSES.find((r) => r.v === qn.response)?.label ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
