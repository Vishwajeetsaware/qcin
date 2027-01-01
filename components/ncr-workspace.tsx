"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, CircleAlert, Download, Loader2, Plus, Printer, RotateCcw, ThumbsDown, ThumbsUp, Trash2, X } from "lucide-react";
import { downloadEightD } from "@/lib/eight-d-pdf";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CustomFieldValues } from "@/components/custom-fields";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  BONES, DISPOSITIONS, gate, isOverdue, KINDS, SEVERITY, STAGES, type Action, type ActionKind, type Bone, type Member, type Ncr,
} from "@/lib/ncr";
import type { CustomField } from "@/lib/settings";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Props = { ncr: Ncr; actions: Action[]; members: Member[]; rules?: { containment: boolean; effectiveness: boolean }; customFields?: CustomField[] };
type Res = PromiseLike<{ error: { message: string } | null }>;

const TABS = [["overview", "Overview"], ["root", "Root cause"], ["actions", "CAPA"], ["8d", "8D report"]] as const;
const sel = "h-10 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";
const area = "w-full rounded-md border bg-background/50 p-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15";

export function NcrWorkspace({ ncr, actions, members, rules, customFields = [] }: Props) {
  const router = useRouter();
  const supabase = useMemo(createClient, []);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>(ncr.status === "open" ? "actions" : ncr.status === "in_progress" ? "root" : "overview");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const name = (id: string | null) => members.find((m) => m.id === id)?.name ?? "Unassigned";

  const run = async (p: Res) => {
    setBusy(true);
    const { error } = await p;
    setBusy(false);
    setMsg(error?.message ?? "");
    if (!error) router.refresh();
    return !error;
  };
  const save = (patch: Partial<Ncr>) => run(supabase.from("ncrs").update(patch).eq("id", ncr.id));
  const saveAction = (id: string, patch: Partial<Action>) => run(supabase.from("capa_actions").update(patch).eq("id", id));

  const stage = STAGES.findIndex((s) => s.status === ncr.status);
  const next = STAGES[stage + 1];
  const blocker = gate(ncr, actions, rules);
  const overdue = isOverdue(ncr.due_date, ncr.status);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="print:hidden">
        <Button variant="ghost" size="sm" asChild><Link href="/ncr"><ArrowLeft />All NCRs</Link></Button>
      </div>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-muted-foreground">{ncr.number}</span>
          <span className={cn("rounded-full px-2 py-0.5 font-medium capitalize", SEVERITY[ncr.severity])}>{ncr.severity}</span>
          {overdue && <span className="rounded-full bg-destructive/15 px-2 py-0.5 font-medium text-destructive">Overdue</span>}
        </div>
        <h1 className="text-4xl sm:text-5xl">{ncr.title}</h1>
      </header>

      <Card className="print:hidden">
        <ol className="grid grid-cols-4 gap-2">
          {STAGES.map((s, i) => (
            <li key={s.status} className="relative flex flex-col items-center gap-2 text-center">
              {i > 0 && <span className="absolute right-1/2 top-4 h-0.5 w-full bg-border"><motion.span className="block h-full bg-primary" initial={{ width: 0 }} animate={{ width: i <= stage ? "100%" : 0 }} transition={{ delay: i * 0.12 }} /></span>}
              <span className={cn("relative z-10 grid size-8 place-items-center rounded-full border text-xs font-semibold transition",
                i < stage || ncr.status === "closed" ? "border-primary bg-primary text-primary-foreground" : i === stage ? "border-primary bg-background text-primary ring-4 ring-primary/20" : "bg-background text-muted-foreground")}>
                {i < stage || ncr.status === "closed" ? <Check className="size-4" /> : i + 1}
              </span>
              <span className={cn("text-xs", i === stage ? "font-medium" : "text-muted-foreground")}>{s.label}</span>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t pt-4">
          {blocker && <p className="mr-auto flex items-center gap-1.5 text-sm text-muted-foreground"><CircleAlert className="size-4 text-amber-500" />{blocker}</p>}
          {ncr.status === "closed" ? (
            <Button variant="outline" disabled={busy} onClick={() => save({ status: "in_progress", closed_at: null })}><RotateCcw />Reopen</Button>
          ) : next && (
            <Button disabled={!!blocker || busy} onClick={() => save({ status: next.status, closed_at: next.status === "closed" ? new Date().toISOString() : null })}>
              {busy ? <Loader2 className="animate-spin" /> : <ArrowRight />}{next.status === "closed" ? "Close NCR" : `Move to ${next.label}`}
            </Button>
          )}
        </div>
      </Card>

      {msg && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{msg}</p>}

      <nav className="flex gap-1 overflow-x-auto border-b print:hidden" aria-label="NCR sections">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("relative px-4 py-2.5 text-sm transition", tab === k ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {l}
            {tab === k && <motion.span layoutId="ncr-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-primary" />}
          </button>
        ))}
      </nav>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {tab === "overview" && <Overview ncr={ncr} members={members} save={save} customFields={customFields} />}
          {tab === "root" && <RootCause ncr={ncr} save={save} busy={busy} />}
          {tab === "actions" && <Capa ncr={ncr} actions={actions} members={members} name={name} run={run} saveAction={saveAction} busy={busy} />}
          {tab === "8d" && <EightD ncr={ncr} actions={actions} name={name} save={save} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Overview({ ncr, members, save, customFields }: { ncr: Ncr; members: Member[]; save: (p: Partial<Ncr>) => Promise<boolean>; customFields: CustomField[] }) {
  const links = [
    ["Lot", ncr.lots?.code], ["Customer", ncr.customers?.name], ["Supplier", ncr.suppliers?.name], ["Defect type", ncr.defect_code],
    ["Qty affected", ncr.qty_affected?.toLocaleString()], ["Raised", new Date(ncr.created_at).toLocaleDateString()],
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="space-y-4 lg:col-span-2">
        <CardTitle>Description</CardTitle>
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{ncr.description || "No description provided."}</p>
        <dl className="grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-3">
          {links.map(([l, v]) => <div key={l}><dt className="text-xs text-muted-foreground">{l}</dt><dd className="mt-0.5 truncate text-sm font-medium">{v || "—"}</dd></div>)}
        </dl>
        <CustomFieldValues fields={customFields} values={ncr.custom} />
        <div className="flex flex-wrap gap-2">
          {ncr.inspection_id && <Button variant="outline" size="sm" asChild><Link href={`/inspections/${ncr.inspection_id}`}>View source inspection<ArrowRight /></Link></Button>}
          {ncr.lot_id && <Button variant="outline" size="sm" asChild><Link href={`/traceability/${ncr.lot_id}`}>Trace lot {ncr.lots?.code}<ArrowRight /></Link></Button>}
        </div>
      </Card>
      <Card className="space-y-4">
        <div className="space-y-1.5"><Label>Owner</Label>
          <select className={sel} defaultValue={ncr.owner_id ?? ""} onChange={(e) => save({ owner_id: e.target.value || null })}>
            <option value="">Unassigned</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select></div>
        <div className="space-y-1.5"><Label>Due date</Label>
          <Input type="date" className="h-10" defaultValue={ncr.due_date ?? ""} onChange={(e) => save({ due_date: e.target.value || null })} /></div>
        <div className="space-y-1.5"><Label>Disposition</Label>
          <select className={sel} defaultValue={ncr.disposition ?? ""} onChange={(e) => save({ disposition: e.target.value || null })}>
            <option value="">Decide later</option>{Object.entries(DISPOSITIONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        <div className="space-y-1.5"><Label>Cost of poor quality ($)</Label>
          <Input type="number" step="any" className="h-10" defaultValue={ncr.cost ?? 0} onBlur={(e) => +e.target.value !== ncr.cost && save({ cost: +e.target.value || 0 })} /></div>
      </Card>
    </div>
  );
}

function RootCause({ ncr, save, busy }: { ncr: Ncr; save: (p: Partial<Ncr>) => Promise<boolean>; busy: boolean }) {
  const [whys, setWhys] = useState(() => Array.from({ length: 5 }, (_, i) => ncr.five_why?.[i] ?? ""));
  const [root, setRoot] = useState(ncr.root_cause ?? "");
  const [bones, setBones] = useState<Partial<Record<Bone, string[]>>>(ncr.fishbone ?? {});
  const [draft, setDraft] = useState<Partial<Record<Bone, string>>>({});
  const last = [...whys].reverse().find((w) => w.trim());

  const add = (b: Bone) => {
    const v = draft[b]?.trim();
    if (!v) return;
    setBones({ ...bones, [b]: [...(bones[b] ?? []), v] });
    setDraft({ ...draft, [b]: "" });
  };
  const bone = (b: Bone) => (
    <div key={b} className="rounded-lg border bg-background/40 p-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">{b}</p>
      <ul className="mt-2 space-y-1">
        {(bones[b] ?? []).map((c, i) => (
          <li key={i} className="group flex items-start gap-1.5 text-sm">
            <span className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" /><span className="flex-1">{c}</span>
            <button onClick={() => setBones({ ...bones, [b]: bones[b]!.filter((_, j) => j !== i) })} className="opacity-0 transition group-hover:opacity-100" aria-label="Remove cause"><X className="size-3.5" /></button>
          </li>
        ))}
      </ul>
      <Input value={draft[b] ?? ""} onChange={(e) => setDraft({ ...draft, [b]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add(b))}
        placeholder="Add cause ↵" className="mt-2 h-8 text-xs" />
    </div>
  );

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div><CardTitle>5-Why analysis</CardTitle><p className="mt-1 text-xs text-muted-foreground">Start from the problem and keep asking “why?” until you reach a cause you can act on.</p></div>
        <p className="rounded-md bg-muted px-3 py-2 text-sm"><span className="font-medium">Problem:</span> {ncr.title}</p>
        <ol className="space-y-2">
          {whys.map((w, i) => (
            <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3" style={{ paddingLeft: i * 12 }}>
              <span className="w-14 shrink-0 text-xs font-semibold text-primary">Why {i + 1}</span>
              <Input value={w} onChange={(e) => setWhys(whys.map((x, j) => (j === i ? e.target.value : x)))} placeholder={i === 0 ? "Why did this happen?" : "Why is that?"} className="h-10" />
            </motion.li>
          ))}
        </ol>
      </Card>

      <Card className="space-y-4">
        <CardTitle>Fishbone (Ishikawa)</CardTitle>
        <div className="grid items-center gap-4 lg:grid-cols-[1fr_12rem]">
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">{BONES.slice(0, 3).map(bone)}</div>
            <div className="hidden h-1 rounded-full bg-gradient-to-r from-primary/10 via-primary/50 to-primary sm:block" />
            <div className="grid gap-3 sm:grid-cols-3">{BONES.slice(3).map(bone)}</div>
          </div>
          <div className="rounded-lg bg-primary/10 p-4 text-sm font-medium text-primary ring-1 ring-primary/30">{ncr.title}</div>
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="root" className="text-sm">Confirmed root cause</Label>
          {last && last !== root && <button onClick={() => setRoot(last)} className="text-xs text-primary hover:underline">Use last “why”</button>}
        </div>
        <textarea id="root" rows={3} value={root} onChange={(e) => setRoot(e.target.value)} placeholder="The verified, actionable root cause…" className={area} />
        <div className="flex justify-end">
          <Button disabled={busy} onClick={() => save({ five_why: whys, fishbone: bones, root_cause: root.trim() || null })}>
            {busy ? <Loader2 className="animate-spin" /> : <Check />}Save analysis
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Capa({ ncr, actions, members, name, run, saveAction, busy }: {
  ncr: Ncr; actions: Action[]; members: Member[]; name: (id: string | null) => string; run: (p: Res) => Promise<boolean>;
  saveAction: (id: string, p: Partial<Action>) => Promise<boolean>; busy: boolean;
}) {
  const [form, setForm] = useState<{ kind: ActionKind; description: string; owner_id: string; due_date: string }>({
    kind: ncr.status === "open" ? "containment" : "corrective", description: "", owner_id: "", due_date: "",
  });
  const add = async () => {
    if (form.description.trim().length < 3) return;
    const ok = await run(createClient().from("capa_actions").insert({
      company_id: ncr.company_id, ncr_id: ncr.id, kind: form.kind, description: form.description.trim(),
      owner_id: form.owner_id || null, due_date: form.due_date || null, status: "open",
    }));
    if (ok) setForm({ ...form, description: "" });
  };

  return (
    <div className="space-y-4">
      {(Object.keys(KINDS) as ActionKind[]).map((k) => {
        const list = actions.filter((a) => a.kind === k);
        return (
          <Card key={k} className="space-y-3">
            <div><CardTitle className="text-foreground">{KINDS[k].label} actions <span className="text-muted-foreground">({list.length})</span></CardTitle>
              <p className="text-xs text-muted-foreground">{KINDS[k].hint}</p></div>
            {list.length === 0 ? <p className="rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">Nothing here yet.</p> : (
              <ul className="divide-y rounded-md border">
                {list.map((a) => {
                  const done = a.status === "closed";
                  return (
                    <li key={a.id} className="space-y-2 px-3.5 py-3">
                      <div className="flex items-start gap-3">
                        <button onClick={() => saveAction(a.id, { status: done ? "open" : "closed", ...(done && { effectiveness_verified: null }) })} aria-label={done ? "Mark open" : "Mark done"}
                          className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition", done ? "border-accent bg-accent text-white" : "hover:border-primary")}>
                          {done && <Check className="size-3" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className={cn("text-sm", done && "text-muted-foreground line-through")}>{a.description}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {name(a.owner_id)}{a.due_date && <> · <span className={cn(isOverdue(a.due_date, a.status) && "font-medium text-destructive")}>due {new Date(a.due_date).toLocaleDateString()}</span></>}
                          </p>
                        </div>
                        <button onClick={() => confirm("Delete this action?") && run(createClient().from("capa_actions").delete().eq("id", a.id))} aria-label="Delete action" className="text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
                      </div>
                      {done && k !== "containment" && (
                        <div className="ml-8 flex flex-wrap items-center gap-2 rounded-md bg-muted/60 p-2.5">
                          <span className="text-xs font-medium">Effective?</span>
                          {([[true, "Effective", ThumbsUp, "bg-accent/15 text-accent"], [false, "Not effective", ThumbsDown, "bg-destructive/15 text-destructive"]] as const).map(([v, l, Icon, on]) => (
                            <button key={l} onClick={() => saveAction(a.id, { effectiveness_verified: v })}
                              className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition", a.effectiveness_verified === v ? on : "hover:bg-background")}><Icon className="size-3" />{l}</button>
                          ))}
                          <Input defaultValue={a.effectiveness_notes ?? ""} onBlur={(e) => e.target.value !== (a.effectiveness_notes ?? "") && saveAction(a.id, { effectiveness_notes: e.target.value })}
                            placeholder="Evidence of effectiveness (data, audit, recurrence check)…" className="h-8 min-w-48 flex-1 text-xs" />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        );
      })}

      <Card className="space-y-3">
        <CardTitle className="text-foreground">Add action</CardTitle>
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <select className={sel} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as ActionKind })}>
            {(Object.keys(KINDS) as ActionKind[]).map((k) => <option key={k} value={k}>{KINDS[k].label}</option>)}
          </select>
          <Input className="h-10" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Describe the action…" />
          <select className={sel} value={form.owner_id} onChange={(e) => setForm({ ...form, owner_id: e.target.value })}>
            <option value="">Owner</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <div className="flex gap-3">
            <Input type="date" className="h-10" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            <Button onClick={add} disabled={busy || form.description.trim().length < 3}><Plus />Add</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function EightD({ ncr, actions, name, save }: { ncr: Ncr; actions: Action[]; name: (id: string | null) => string; save: (p: Partial<Ncr>) => Promise<boolean> }) {
  const of = (k: ActionKind) => actions.filter((a) => a.kind === k);
  const list = (items: Action[], verify = false) => items.length ? (
    <ul className="space-y-1 text-sm">
      {items.map((a) => (
        <li key={a.id}>• {a.description} <span className="text-muted-foreground">— {name(a.owner_id)}, {a.status === "closed" ? "done" : "open"}{verify && a.effectiveness_verified != null && `, ${a.effectiveness_verified ? "verified effective" : "not effective"}`}</span></li>
      ))}
    </ul>
  ) : <p className="text-sm text-muted-foreground">Not yet defined.</p>;
  const note = (key: "team" | "d8", placeholder: string) => (
    <textarea rows={2} defaultValue={ncr.eight_d?.[key] ?? ""} placeholder={placeholder} className={area}
      onBlur={(e) => e.target.value !== (ncr.eight_d?.[key] ?? "") && save({ eight_d: { ...ncr.eight_d, [key]: e.target.value } })} />
  );
  const fish = BONES.filter((b) => ncr.fishbone?.[b]?.length).map((b) => `${b}: ${ncr.fishbone[b]!.join("; ")}`);
  const sections: [string, string, React.ReactNode][] = [
    ["D1", "Team", note("team", "Champion, team leader and members…")],
    ["D2", "Problem description", <p key="d2" className="whitespace-pre-wrap text-sm">{ncr.description || ncr.title}{ncr.lots?.code && `\nLot: ${ncr.lots.code}`}{ncr.qty_affected != null && ` · Qty: ${ncr.qty_affected}`}</p>],
    ["D3", "Containment actions", list(of("containment"))],
    ["D4", "Root cause", <div key="d4" className="space-y-1 text-sm">
      <p className="font-medium">{ncr.root_cause || "Not yet confirmed."}</p>
      {ncr.five_why?.filter(Boolean).map((w, i) => <p key={i} className="text-muted-foreground">Why {i + 1}: {w}</p>)}
      {fish.map((f) => <p key={f} className="text-muted-foreground">{f}</p>)}
    </div>],
    ["D5", "Permanent corrective actions", list(of("corrective"))],
    ["D6", "Implementation & validation", list(of("corrective"), true)],
    ["D7", "Prevent recurrence", list(of("preventive"), true)],
    ["D8", "Closure & team recognition", note("d8", "Lessons learned, recognition, closure summary…")],
  ];

  return (
    <Card className="space-y-6 p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{ncr.number} · 8D Report</p>
          <h2 className="mt-1 text-3xl">{ncr.title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {ncr.customers?.name && `Customer: ${ncr.customers.name} · `}Opened {new Date(ncr.created_at).toLocaleDateString()}{ncr.closed_at && ` · Closed ${new Date(ncr.closed_at).toLocaleDateString()}`}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={() => downloadEightD({
            company: (ncr as Ncr & { companies?: { name: string } | null }).companies?.name ?? "QCIN", number: ncr.number, title: ncr.title, description: ncr.description,
            customer: ncr.customers?.name, lot: ncr.lots?.code, qty: ncr.qty_affected, created_at: ncr.created_at, closed_at: ncr.closed_at, root_cause: ncr.root_cause,
            five_why: ncr.five_why, fishbone: ncr.fishbone as Record<string, string[]>, team: ncr.eight_d?.team, closure: ncr.eight_d?.d8,
            actions: actions.map((a) => ({ kind: a.kind, description: a.description, status: a.status, verified: a.effectiveness_verified })),
          })}><Download />8D PDF</Button>
          <Button variant="outline" onClick={() => window.print()}><Printer />Print</Button>
        </div>
      </div>
      <ol className="space-y-5">
        {sections.map(([d, title, body]) => (
          <li key={d} className="grid gap-3 border-t pt-5 sm:grid-cols-[3rem_1fr] print:break-inside-avoid">
            <span className="grid size-10 place-items-center rounded-md bg-primary/10 font-mono text-sm font-semibold text-primary">{d}</span>
            <div className="space-y-2"><h3 className="font-sans text-sm font-semibold">{title}</h3>{body}</div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
