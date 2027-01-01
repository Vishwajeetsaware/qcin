"use client";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { CircleDollarSign, Crosshair, Gauge, Sparkles, Target, TrendingDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import {
  Area, AreaChart, Bar, CartesianGrid, ComposedChart, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Card, CardTitle } from "@/components/ui/card";
import { demoData, kpis, pareto, spc, trend, type Inspection, type Measurement, type Ncr } from "@/lib/quality";
import { useApp } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

type Props = { inspections: Inspection[]; ncrs: Ncr[]; measurements: Measurement[]; plants: { id: string; name: string }[] };

const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false };
const tip = { contentStyle: { background: "var(--card)", backdropFilter: "blur(12px)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 } };

function Counter({ value, decimals = 0, prefix = "", suffix = "" }: { value: number; decimals?: number; prefix?: string; suffix?: string }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => `${prefix}${v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`);
  useEffect(() => animate(mv, value, { duration: 1.4, ease: [0.22, 1, 0.36, 1] }).stop, [mv, value]);
  return <motion.span>{text}</motion.span>;
}

function Select({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: [string, string][]; label: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
      className="glass h-9 cursor-pointer rounded-md px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30">
      {options.map(([v, l]) => <option key={v} value={v} className="bg-background">{l}</option>)}
    </select>
  );
}

export function Dashboard(props: Props) {
  const router = useRouter();
  const { plant, shift, range, set } = useApp();
  const demo = props.inspections.length === 0;
  const src = useMemo(() => (demo ? { ...demoData(), plants: [{ id: "p1", name: "Pune Plant" }, { id: "p2", name: "Detroit Plant" }] } : props), [demo, props]);

  useEffect(() => {
    const supabase = createClient();
    const ch = supabase.channel("dashboard")
      .on("postgres_changes", { event: "*", schema: "public", table: "inspections" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "ncrs" }, () => router.refresh())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [router]);

  const data = useMemo(() => {
    const cutoff = Date.now() - range * 864e5;
    const ins = src.inspections.filter((i) => +new Date(i.created_at) >= cutoff && (plant === "all" || i.plant_id === plant) && (shift === "all" || i.shift === shift));
    const ncrs = src.ncrs.filter((n) => +new Date(n.created_at) >= cutoff);
    return { k: kpis(ins, ncrs), s: spc(src.measurements), p: pareto(ncrs), t: trend(ins) };
  }, [src, plant, shift, range]);

  const { k, s, p, t } = data;
  const cards = [
    { label: "First Pass Yield", value: k.fpy, decimals: 1, suffix: "%", icon: Target, good: k.fpy >= 95 },
    { label: "Scrap Rate", value: k.scrap, decimals: 2, suffix: "%", icon: TrendingDown, good: k.scrap < 1 },
    { label: "Defects PPM", value: k.ppm, icon: Crosshair, good: k.ppm < 5000 },
    { label: "Cpk / Ppk", value: s.cpk, decimals: 2, suffix: ` / ${s.ppk.toFixed(2)}`, icon: Gauge, good: s.cpk >= 1.33 },
    { label: "Cost of Poor Quality", value: k.copq, prefix: "$", icon: CircleDollarSign, good: k.copq < 20000 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Quality command center</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" /><span className="relative size-2 rounded-full bg-accent" /></span>
            Live · {k.openNcrs} open NCRs
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select label="Plant" value={plant} onChange={(v) => set({ plant: v })} options={[["all", "All plants"], ...src.plants.map((x) => [x.id, x.name] as [string, string])]} />
          <Select label="Shift" value={shift} onChange={(v) => set({ shift: v })} options={[["all", "All shifts"], ["A", "Shift A"], ["B", "Shift B"], ["C", "Shift C"]]} />
          <Select label="Range" value={String(range)} onChange={(v) => set({ range: +v as 7 | 30 | 90 })} options={[["7", "7 days"], ["30", "30 days"], ["90", "90 days"]]} />
        </div>
      </div>

      {demo && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="glass flex items-center gap-3 rounded-lg px-4 py-3 text-sm">
          <Sparkles className="size-4 shrink-0 text-primary" />
          <span>You&apos;re viewing a sample plant. Record your first inspection and this dashboard comes alive with your data — in real time.</span>
        </motion.div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map(({ label, icon: Icon, good, ...c }, i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 20, rotateX: -12 }} animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ delay: i * 0.07, duration: 0.6, ease: [0.22, 1, 0.36, 1] }} whileHover={{ y: -4, rotateX: 4, rotateY: -4 }}
            style={{ transformPerspective: 800 }} className={i === 4 ? "col-span-2 lg:col-span-1" : ""}>
            <Card className="group relative h-full overflow-hidden">
              <div className="absolute -right-8 -top-8 size-24 rounded-full bg-primary/10 blur-2xl transition group-hover:bg-primary/25" />
              <div className="flex items-center justify-between">
                <CardTitle>{label}</CardTitle>
                <Icon className={`size-4 ${good ? "text-accent" : "text-destructive"}`} />
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl"><Counter {...c} /></p>
              <p className={`mt-1 text-xs ${good ? "text-accent" : "text-destructive"}`}>{good ? "On target" : "Needs attention"}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle>First Pass Yield trend</CardTitle>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <AreaChart data={t}>
                <defs><linearGradient id="fpy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--primary)" stopOpacity={0.4} /><stop offset="1" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" {...axis} />
                <YAxis domain={["dataMin - 5", 100]} {...axis} width={32} />
                <Tooltip {...tip} />
                <Area type="monotone" dataKey="fpy" stroke="var(--primary)" strokeWidth={2.5} fill="url(#fpy)" animationDuration={1400} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardTitle>Defect Pareto</CardTitle>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <ComposedChart data={p}>
                <XAxis dataKey="name" {...axis} interval={0} angle={-30} textAnchor="end" height={60} />
                <YAxis yAxisId="l" {...axis} width={28} />
                <YAxis yAxisId="r" orientation="right" domain={[0, 100]} {...axis} width={32} unit="%" />
                <Tooltip {...tip} />
                <Bar yAxisId="l" dataKey="count" fill="var(--primary)" radius={[6, 6, 0, 0]} fillOpacity={0.85} />
                <Line yAxisId="r" dataKey="cum" stroke="var(--accent)" strokeWidth={2} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {([["xbar", "X̄ chart", s.x], ["r", "R chart", s.r]] as const).map(([key, title, lim]) => (
          <Card key={key}>
            <div className="flex items-center justify-between">
              <CardTitle>{title} · {src.measurements[0]?.characteristic ?? "No characteristic yet"}</CardTitle>
              <span className="text-xs tabular-nums text-muted-foreground">UCL {lim.ucl.toFixed(3)} · LCL {lim.lcl.toFixed(3)}</span>
            </div>
            <div className="mt-4 h-56">
              <ResponsiveContainer>
                <LineChart data={s.points}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="i" {...axis} />
                  <YAxis domain={["auto", "auto"]} {...axis} width={52} tickFormatter={(v: number) => v.toFixed(3)} />
                  <Tooltip {...tip} />
                  <ReferenceLine y={lim.ucl} stroke="var(--destructive)" strokeDasharray="4 4" />
                  <ReferenceLine y={lim.cl} stroke="var(--muted-foreground)" strokeDasharray="2 6" />
                  <ReferenceLine y={lim.lcl} stroke="var(--destructive)" strokeDasharray="4 4" />
                  <Line dataKey={key} stroke="var(--primary)" strokeWidth={2} animationDuration={1400}
                    dot={(d: { cx?: number; cy?: number; value?: number; index?: number }) => {
                      const out = d.value! > lim.ucl || d.value! < lim.lcl;
                      return <circle key={d.index} cx={d.cx} cy={d.cy} r={out ? 4.5 : 2.5} fill={out ? "var(--destructive)" : "var(--primary)"} />;
                    }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
