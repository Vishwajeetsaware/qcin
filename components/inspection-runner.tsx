"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Camera, Check, CheckCircle2, Loader2, Minus, ScanLine, ShieldCheck, X, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { AnnotateHint, PhotoAnnotator, VoiceNoteButton } from "@/components/media-tools";
import { usable, type GaugeLite } from "@/lib/calibration";
import { complete, enqueue, evaluate, syncOutbox, type Answer, type Step, type Template } from "@/lib/inspection";
import { cn } from "@/lib/utils";

const Scanner = dynamic(() => import("@/components/scanner").then((m) => m.Scanner), { ssr: false });
type Opt = { id: string; name: string };
type Props = { companyId: string; userId: string; templates: Template[]; plants: Opt[]; lines: (Opt & { plant_id: string })[]; initial?: { type?: string; lot?: string }; gauges?: GaugeLite[] };

const EMPTY: Answer = { value: "", files: [], note: "" };
const sel = "glass h-11 w-full rounded-md px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30";

function Thumb({ file, onRemove, onReplace }: { file: File; onRemove: () => void; onReplace: (f: File) => void }) {
  const [annotate, setAnnotate] = useState(false);
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return (
    <div className="relative size-20 overflow-hidden rounded-md border">
      {url && (file.type.startsWith("video") ? <video src={url} className="size-full object-cover" />
        : file.type.startsWith("audio") ? <audio src={url} controls className="absolute inset-x-0 bottom-0 w-full scale-75" />
        : <button type="button" onClick={() => setAnnotate(true)} aria-label="Annotate photo" className="size-full"><img src={url} alt="" className="size-full object-cover" /></button>)}
      {annotate && <PhotoAnnotator file={file} onClose={() => setAnnotate(false)} onSave={(f) => (setAnnotate(false), onReplace(f))} />}
      <button type="button" onClick={onRemove} aria-label="Remove file" className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white"><X className="size-3" /></button>
    </div>
  );
}

function SignaturePad({ canvas, onSign }: { canvas: RefObject<HTMLCanvasElement | null>; onSign: (v: boolean) => void }) {
  const drawing = useRef(false);
  useEffect(() => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    c.width = r.width * 2;
    c.height = r.height * 2;
    const ctx = c.getContext("2d")!;
    ctx.scale(2, 2);
    Object.assign(ctx, { lineWidth: 2.2, lineCap: "round", lineJoin: "round", strokeStyle: "#0d9488" });
  }, [canvas]);
  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  return (
    <div className="relative">
      <canvas
        ref={canvas}
        className="h-40 w-full touch-none rounded-md border border-dashed bg-background/60"
        onPointerDown={(e) => {
          drawing.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const ctx = e.currentTarget.getContext("2d")!;
          ctx.beginPath();
          ctx.moveTo(...pos(e));
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = e.currentTarget.getContext("2d")!;
          ctx.lineTo(...pos(e));
          ctx.stroke();
          onSign(true);
        }}
        onPointerUp={() => (drawing.current = false)}
      />
      <button type="button" className="absolute right-3 top-2 text-xs text-muted-foreground hover:text-foreground"
        onClick={() => { const c = canvas.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); onSign(false); }}>
        Clear
      </button>
      <p className="mt-1.5 text-center text-xs text-muted-foreground">Sign above to certify this inspection</p>
    </div>
  );
}

export function InspectionRunner({ companyId, userId, templates, plants, lines, initial, gauges = [] }: Props) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const [setup, setSetup] = useState({ template: templates[0]?.id ?? "", plant: plants[0]?.id ?? "", line: "", shift: "A", type: initial?.type ?? "in_process", lot: initial?.lot ?? "" });
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [qty, setQty] = useState({ inspected: 1, defects: 0 });
  const [scanFor, setScanFor] = useState<string | null>(null);
  const [gaugeMsg, setGaugeMsg] = useState("");
  const [signed, setSigned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const sig = useRef<HTMLCanvasElement>(null);

  const tpl = templates.find((t) => t.id === setup.template);
  const steps = tpl?.steps ?? [];
  const step: Step | undefined = steps[idx - 1];
  const isSummary = idx === steps.length + 1;
  const ans = (id: string) => answers[id] ?? EMPTY;
  const patch = (id: string, p: Partial<Answer>) => setAnswers((a) => ({ ...a, [id]: { ...(a[id] ?? EMPTY), ...p } }));
  const failures = steps.filter((s) => !evaluate(s, ans(s.id)));
  const okGauges = gauges.filter(usable);
  const needsGauge = (s: Step) => s.type === "measure" && gauges.length > 0 && !ans(s.id).gauge;
  const canNext = idx === 0 ? steps.length > 0 : step ? complete(step, ans(step.id)) && !needsGauge(step) : true;
  const go = (d: number) => (setDir(d), setSigned(false), setIdx((i) => i + d));

  if (!templates.length)
    return (
      <Card className="mx-auto max-w-lg py-14 text-center">
        <ShieldCheck className="mx-auto size-10 text-primary" />
        <h2 className="mt-4 text-3xl">No checklists yet</h2>
        <p className="mt-2 text-sm text-muted-foreground">Build your first digital checklist — it takes about a minute.</p>
        <Button className="mt-6" asChild><Link href="/inspections/templates">Create a checklist</Link></Button>
      </Card>
    );

  const submit = async () => {
    if (!signed) return setError("Please sign to certify this inspection.");
    setSaving(true);
    setError("");
    try {
      const id = crypto.randomUUID();
      const base = `${companyId}/${id}`;
      const files: { path: string; blob: Blob }[] = [];
      const results = steps.map((s) => {
        const a = ans(s.id);
        const paths = a.files.map((f, i) => {
          const path = `${base}/${s.id}-${i}-${f.name.replace(/[^\w.-]/g, "_")}`;
          files.push({ path, blob: f });
          return path;
        });
        return { step_id: s.id, title: s.title, type: s.type, value: a.value, note: a.note, pass: evaluate(s, a), files: paths, unit: s.unit, lsl: s.lsl, usl: s.usl, gauge_id: a.gauge ?? null };
      });
      const evidence = files.map((f) => f.path);
      const signature = await new Promise<Blob>((r) => sig.current!.toBlob((b) => r(b!), "image/png"));
      files.push({ path: `${base}/signature.png`, blob: signature });
      await enqueue({
        id,
        lot_code: setup.lot.trim() || undefined,
        files,
        record: {
          id, company_id: companyId, plant_id: setup.plant || null, line_id: setup.line || null, template_id: tpl!.id, type: setup.type,
          inspector_id: userId, gauge_ids: [...new Set(steps.map((s) => ans(s.id).gauge).filter(Boolean))], results, passed: !failures.length && qty.defects === 0, inspected_qty: qty.inspected, defect_qty: qty.defects,
          signature_url: `${base}/signature.png`, evidence, shift: setup.shift, status: "closed",
        },
        measurements: steps
          .filter((s) => s.type === "measure" && ans(s.id).value !== "")
          .map((s) => ({ company_id: companyId, inspection_id: id, characteristic: s.characteristic || s.title, value: parseFloat(ans(s.id).value), lsl: s.lsl ?? null, usl: s.usl ?? null, target: s.target ?? null })),
      });
      if (navigator.onLine) {
        try {
          await syncOutbox();
          return router.push(`/inspections/${id}`);
        } catch {}
      }
      router.push("/inspections?queued=1");
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  const renderStep = (s: Step) => {
    const a = ans(s.id);
    const pass = evaluate(s, a);
    return (
      <div className="space-y-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-primary">Step {idx} of {steps.length}{s.required ? "" : " · optional"}</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">{s.title}</h2>
          {s.instruction && <p className="mt-2 text-sm text-muted-foreground">{s.instruction}</p>}
        </div>

        {s.type === "check" && (
          <div className="grid grid-cols-3 gap-3">
            {([["pass", "Pass", Check, "bg-accent/15 text-accent ring-accent"], ["fail", "Fail", X, "bg-destructive/15 text-destructive ring-destructive"], ["na", "N/A", Minus, "bg-muted ring-muted-foreground"]] as const).map(([v, l, Icon, on]) => (
              <motion.button whileTap={{ scale: 0.95 }} key={v} type="button" onClick={() => patch(s.id, { value: v })}
                className={cn("glass flex h-24 flex-col items-center justify-center gap-2 rounded-lg text-sm font-medium transition", a.value === v && `ring-2 ${on}`)}>
                <Icon className="size-6" />{l}
              </motion.button>
            ))}
          </div>
        )}

        {s.type === "measure" && (
          <div className="space-y-3">
            <div className="relative">
              <Input type="number" inputMode="decimal" step="any" autoFocus value={a.value} onChange={(e) => patch(s.id, { value: e.target.value })}
                className={cn("h-16 pr-14 text-3xl font-semibold tabular-nums", a.value && (pass ? "border-accent" : "border-destructive"))} placeholder="0.000" />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{s.unit}</span>
            </div>
            <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
              <span>LSL {s.lsl ?? "—"}</span><span>Target {s.target ?? "—"}</span><span>USL {s.usl ?? "—"}</span>
            </div>
            {gauges.length > 0 && (
              <div className="space-y-1.5">
                <Label>Gauge used</Label>
                <div className="flex gap-2">
                  <select className={sel} value={a.gauge ?? ""} onChange={(e) => patch(s.id, { gauge: e.target.value || undefined })}>
                    <option value="">Select a calibrated gauge…</option>
                    {okGauges.map((g) => <option key={g.id} value={g.id} className="bg-background">{g.code} · {g.name}</option>)}
                  </select>
                  <Button type="button" variant="outline" className="h-11" onClick={() => (setGaugeMsg(""), setScanFor(`gauge:${s.id}`))}><ScanLine />Scan</Button>
                </div>
                {gaugeMsg && <p className="text-xs font-medium text-destructive">{gaugeMsg}</p>}
                {gauges.length > okGauges.length && <p className="text-[11px] text-muted-foreground">{gauges.length - okGauges.length} gauge(s) hidden — overdue, quarantined or out of service.</p>}
              </div>
            )}
            {a.value && (
              <p className={cn("flex items-center gap-1.5 text-sm font-medium", pass ? "text-accent" : "text-destructive")}>
                {pass ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}{pass ? "Within specification" : "Out of specification"}
              </p>
            )}
          </div>
        )}

        {s.type === "text" && (
          <textarea value={a.value} onChange={(e) => patch(s.id, { value: e.target.value })} rows={4} placeholder="Type your observations…"
            className="w-full rounded-md border bg-background/50 p-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15" />
        )}

        {s.type === "scan" && (
          <div className="flex gap-2">
            <Input value={a.value} onChange={(e) => patch(s.id, { value: e.target.value })} placeholder="Scan or type code" className="h-14 font-mono text-lg" />
            <Button type="button" size="lg" className="h-14" onClick={() => setScanFor(s.id)}><ScanLine />Scan</Button>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><Label>{s.type === "photo" ? "Photo / video evidence" : "Evidence & voice notes (optional)"}</Label>{a.files.some((f) => f.type.startsWith("image")) && <AnnotateHint />}</div>
          <div className="flex flex-wrap gap-2">
            {a.files.map((f, i) => <Thumb key={i} file={f} onRemove={() => patch(s.id, { files: a.files.filter((_, j) => j !== i) })} onReplace={(nf) => patch(s.id, { files: a.files.map((x, j) => (j === i ? nf : x)) })} />)}
            <label className="glass flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md text-xs text-muted-foreground transition hover:text-primary">
              <Camera className="size-5" />Add
              <input type="file" accept="image/*,video/*" capture="environment" multiple hidden
                onChange={(e) => (patch(s.id, { files: [...a.files, ...Array.from(e.target.files ?? [])] }), (e.target.value = ""))} />
            </label>
            <VoiceNoteButton onRecorded={(f) => patch(s.id, { files: [...a.files, f] })} />
          </div>
        </div>
        {s.type !== "text" && <Input value={a.note} onChange={(e) => patch(s.id, { note: e.target.value })} placeholder="Add a note (optional)" />}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 h-1.5 overflow-hidden rounded-full bg-muted">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400" animate={{ width: `${(idx / (steps.length + 1)) * 100}%` }} transition={{ type: "spring", damping: 25 }} />
      </div>

      <Card className="overflow-hidden p-6 sm:p-8">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div key={idx} custom={dir} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.25, ease: "easeOut" }}>
            {idx === 0 && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-primary">New inspection</p>
                  <h2 className="mt-2 text-3xl sm:text-4xl">Let&apos;s set the scene</h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="tpl">Checklist</Label>
                    <select id="tpl" className={sel} value={setup.template} onChange={(e) => (setSetup({ ...setup, template: e.target.value }), setAnswers({}))}>
                      {templates.map((t) => <option key={t.id} value={t.id} className="bg-background">{t.name} · v{t.version} ({t.steps.length} steps)</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="type">Type</Label>
                    <select id="type" className={sel} value={setup.type} onChange={(e) => setSetup({ ...setup, type: e.target.value })}>
                      {[["incoming", "Incoming"], ["in_process", "In-process"], ["final", "Final"], ["audit", "Audit"]].map(([v, l]) => <option key={v} value={v} className="bg-background">{l}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="shift">Shift</Label>
                    <select id="shift" className={sel} value={setup.shift} onChange={(e) => setSetup({ ...setup, shift: e.target.value })}>
                      {["A", "B", "C"].map((v) => <option key={v} value={v} className="bg-background">Shift {v}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="plant">Plant</Label>
                    <select id="plant" className={sel} value={setup.plant} onChange={(e) => setSetup({ ...setup, plant: e.target.value, line: "" })}>
                      {plants.map((p) => <option key={p.id} value={p.id} className="bg-background">{p.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="line">Line</Label>
                    <select id="line" className={sel} value={setup.line} onChange={(e) => setSetup({ ...setup, line: e.target.value })}>
                      <option value="" className="bg-background">Any line</option>
                      {lines.filter((l) => l.plant_id === setup.plant).map((l) => <option key={l.id} value={l.id} className="bg-background">{l.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="lot">Lot / batch / serial</Label>
                    <div className="flex gap-2">
                      <Input id="lot" value={setup.lot} onChange={(e) => setSetup({ ...setup, lot: e.target.value })} placeholder="e.g. LOT-2026-0412" className="font-mono" />
                      <Button type="button" variant="outline" className="h-11" onClick={() => setScanFor("lot")}><ScanLine />Scan</Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step && renderStep(step)}

            {isSummary && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-primary">Review & sign</p>
                  <h2 className="mt-2 text-3xl sm:text-4xl">{failures.length ? `${failures.length} check${failures.length > 1 ? "s" : ""} failed` : "Everything looks great"}</h2>
                </div>
                <ul className="divide-y rounded-md border">
                  {steps.map((s) => {
                    const a = ans(s.id);
                    const ok = evaluate(s, a);
                    return (
                      <li key={s.id} className="flex items-center gap-3 px-3.5 py-2.5 text-sm">
                        {ok ? <CheckCircle2 className="size-4 shrink-0 text-accent" /> : <XCircle className="size-4 shrink-0 text-destructive" />}
                        <span className="flex-1 truncate">{s.title}</span>
                        <span className="truncate font-mono text-xs text-muted-foreground">{a.value || (a.files.length ? `${a.files.length} file(s)` : "—")} {a.value && s.unit}</span>
                      </li>
                    );
                  })}
                </ul>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5"><Label htmlFor="iq">Quantity inspected</Label>
                    <Input id="iq" type="number" min={1} value={qty.inspected} onChange={(e) => setQty({ ...qty, inspected: Math.max(1, +e.target.value) })} /></div>
                  <div className="space-y-1.5"><Label htmlFor="dq">Defective quantity</Label>
                    <Input id="dq" type="number" min={0} max={qty.inspected} value={qty.defects} onChange={(e) => setQty({ ...qty, defects: Math.min(qty.inspected, Math.max(0, +e.target.value)) })} /></div>
                </div>
                <SignaturePad canvas={sig} onSign={setSigned} />
                {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </Card>

      <div className="mt-5 flex justify-between gap-3">
        <Button variant="outline" size="lg" disabled={idx === 0 || saving} onClick={() => go(-1)}><ArrowLeft />Back</Button>
        {isSummary ? (
          <Button size="lg" onClick={submit} disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <ShieldCheck />}Submit inspection</Button>
        ) : (
          <Button size="lg" disabled={!canNext} onClick={() => go(1)}>{idx === 0 ? "Start" : "Next"}<ArrowRight /></Button>
        )}
      </div>

      <AnimatePresence>
        {scanFor && (
          <Scanner onClose={() => setScanFor(null)}
            onResult={(code) => {
              if (scanFor.startsWith("gauge:")) {
                const g = gauges.find((x) => x.code.toLowerCase() === code.trim().toLowerCase());
                setGaugeMsg(!g ? `No gauge with ID ${code}.` : !usable(g) ? `${g.code} is ${g.status === "in_service" ? "out of calibration" : g.status.replace("_", " ")} — do not use it.` : "");
                if (g && usable(g)) patch(scanFor.slice(6), { gauge: g.id });
              } else if (scanFor === "lot") setSetup((s) => ({ ...s, lot: code }));
              else patch(scanFor, { value: code });
              setScanFor(null);
            }} />
        )}
      </AnimatePresence>
    </div>
  );
}
