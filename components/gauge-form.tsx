"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Pencil, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { G_STATUS, type Gauge, type GaugeStatus } from "@/lib/calibration";
import { createClient } from "@/lib/supabase/client";

type Opt = { id: string; name: string };
const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";
const TEXT: [keyof Gauge, string, string][] = [
  ["name", "Description", "Digital caliper 0–150 mm"], ["type", "Type", "Caliper"], ["manufacturer", "Manufacturer", "Mitutoyo"],
  ["serial", "Serial number", ""], ["location", "Location", "QC lab, cabinet 2"], ["range", "Range", "0–150 mm"], ["resolution", "Resolution", "0.01 mm"],
];

export function GaugeForm({ companyId, plants, gauge }: { companyId: string; plants: Opt[]; gauge?: Gauge }) {
  const router = useRouter();
  const [g, setG] = useState<Partial<Gauge> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof Gauge, v: unknown) => setG((x) => ({ ...x, [k]: v }));

  const save = async () => {
    if (!g?.code?.trim() || !g.name?.trim()) return setError("Gauge ID and description are required.");
    setBusy(true);
    const interval = Number(g.interval_days) || 365;
    const next_due = g.next_due || (g.last_calibrated ? new Date(+new Date(g.last_calibrated) + interval * 864e5).toISOString().slice(0, 10) : null);
    const values = {
      code: g.code.trim(), name: g.name.trim(), type: g.type || null, manufacturer: g.manufacturer || null, serial: g.serial || null, location: g.location || null,
      range: g.range || null, resolution: g.resolution || null, tolerance: g.tolerance === undefined || g.tolerance === null || String(g.tolerance) === "" ? null : Number(g.tolerance),
      plant_id: g.plant_id || null, interval_days: interval, external: !!g.external, status: g.status ?? "in_service",
      last_calibrated: g.last_calibrated || null, next_due,
    };
    const supabase = createClient();
    const { data, error } = g.id
      ? await supabase.from("gauges").update(values).eq("id", g.id).select("id").single()
      : await supabase.from("gauges").insert({ ...values, company_id: companyId }).select("id").single();
    setBusy(false);
    if (error) return setError(error.code === "23505" ? "A gauge with this ID already exists." : error.message);
    setG(null);
    gauge ? router.refresh() : router.push(`/calibration/${data.id}`);
  };

  return (
    <>
      {gauge ? <Button variant="outline" size="sm" onClick={() => (setError(""), setG(gauge))}><Pencil />Edit</Button>
        : <Button onClick={() => (setError(""), setG({ interval_days: 365, plant_id: plants[0]?.id }))}><Plus />Add gauge</Button>}
      <AnimatePresence>
        {g && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setG(null)}>
            <motion.div initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="glass w-full max-w-2xl space-y-4 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl">{g.id ? "Edit gauge" : "Register gauge"}</h2>
                <Button variant="ghost" size="icon" onClick={() => setG(null)} aria-label="Close"><X /></Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5"><Label htmlFor="gcode">Gauge ID</Label><Input id="gcode" className="font-mono" value={g.code ?? ""} onChange={(e) => set("code", e.target.value)} placeholder="GA-0042" /></div>
                {TEXT.map(([k, l, ph]) => (
                  <div key={k} className={k === "name" ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
                    <Label htmlFor={`g-${k}`}>{l}</Label><Input id={`g-${k}`} value={(g[k] as string) ?? ""} onChange={(e) => set(k, e.target.value)} placeholder={ph} />
                  </div>
                ))}
                <div className="space-y-1.5"><Label htmlFor="gtol">Accuracy (±)</Label><Input id="gtol" type="number" step="any" value={g.tolerance ?? ""} onChange={(e) => set("tolerance", e.target.value)} placeholder="0.02" /></div>
                <div className="space-y-1.5"><Label htmlFor="gplant">Plant</Label>
                  <select id="gplant" className={sel} value={g.plant_id ?? ""} onChange={(e) => set("plant_id", e.target.value)}><option value="">—</option>{plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div className="space-y-1.5"><Label htmlFor="gint">Interval (days)</Label><Input id="gint" type="number" min={1} value={g.interval_days ?? 365} onChange={(e) => set("interval_days", e.target.value)} /></div>
                {!g.id && <div className="space-y-1.5"><Label htmlFor="glast">Last calibrated</Label><Input id="glast" type="date" value={g.last_calibrated ?? ""} onChange={(e) => set("last_calibrated", e.target.value)} /></div>}
                {g.id && (
                  <div className="space-y-1.5"><Label htmlFor="gstatus">Status</Label>
                    <select id="gstatus" className={sel} value={g.status} onChange={(e) => set("status", e.target.value as GaugeStatus)}>
                      {Object.entries(G_STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
                    </select></div>
                )}
                <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={!!g.external} onChange={(e) => set("external", e.target.checked)} className="accent-teal-500" />Calibrated by external lab</label>
              </div>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button className="w-full" disabled={busy} onClick={save}>{busy && <Loader2 className="animate-spin" />}Save gauge</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
