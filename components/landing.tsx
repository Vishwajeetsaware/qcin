"use client";
import { motion, useScroll, useSpring } from "framer-motion";
import {
  Activity, BarChart3, BellRing, CheckCircle2, ClipboardCheck, FileCheck2, Gauge, GitBranch, Headset, ScanLine, ShieldCheck, Truck,
} from "lucide-react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

const JOURNEY = [
  { icon: ClipboardCheck, title: "Inspect", text: "Guided digital checklists on any device — offline, with photos, gauges and e-signatures." },
  { icon: Activity, title: "Monitor", text: "Live FPY, PPM, scrap, Cpk and cost of poor quality with SPC and Pareto charts." },
  { icon: ShieldCheck, title: "Fix", text: "NCR → containment → 5-Why & fishbone → CAPA → verified effectiveness → 8D." },
  { icon: GitBranch, title: "Trace", text: "Forward and backward genealogy from supplier material to the customer shipment." },
  { icon: Headset, title: "Delight customers", text: "Complaints with SLA timers, RMA & warranty, and a secure customer portal." },
  { icon: Truck, title: "Qualify suppliers", text: "Incoming inspection, CoA review and A–D scorecards that grade themselves." },
  { icon: FileCheck2, title: "Stay compliant", text: "Controlled SOPs, training matrix, calibration and audits — ISO 9001 ready." },
  { icon: BarChart3, title: "Report & escalate", text: "Excel/PDF reports, in-app and email alerts, automatic escalations." },
];

export function CurvedTimeline() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 80, damping: 25 });
  const H = 200;
  const d = JOURNEY.reduce((p, _, i) => {
    if (i === JOURNEY.length - 1) return p;
    const [y1, y2, bulge] = [i * H + H / 2, (i + 1) * H + H / 2, i % 2 ? 175 : 25];
    return `${p} C${bulge},${y1 + H * 0.35} ${bulge},${y2 - H * 0.35} 100,${y2}`;
  }, `M100,${H / 2}`);

  return (
    <div ref={ref} className="relative">
      <svg className="pointer-events-none absolute left-1/2 top-0 hidden h-full w-48 -translate-x-1/2 md:block" viewBox={`0 0 200 ${JOURNEY.length * H}`} preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="journey" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2dd4bf" /><stop offset="0.5" stopColor="#60a5fa" /><stop offset="1" stopColor="#34d399" /></linearGradient>
        </defs>
        <path d={d} fill="none" stroke="var(--border)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        <motion.path d={d} fill="none" stroke="url(#journey)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ pathLength: progress }} />
      </svg>
      <span className="absolute bottom-6 left-6 top-6 w-0.5 rounded-full bg-gradient-to-b from-teal-400 via-blue-400 to-emerald-400 opacity-60 md:hidden" aria-hidden />
      <ol>
        {JOURNEY.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="relative grid items-center py-3 pl-14 md:h-[200px] md:grid-cols-[1fr_12rem_1fr] md:py-0 md:pl-0">
            <motion.span initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.5, ease }}
              className="absolute left-6 top-1/2 grid size-4 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-background ring-4 ring-primary/30 md:left-1/2">
              <span className="size-2 rounded-full bg-primary shadow-[0_0_14px_var(--primary)]" />
            </motion.span>
            <motion.article initial={{ opacity: 0, x: i % 2 ? 40 : -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.6, ease }}
              className={cn("glass group flex gap-4 rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_var(--primary)]", i % 2 ? "md:col-start-3" : "md:col-start-1 md:row-start-1 md:flex-row-reverse md:text-right")}>
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/25 to-blue-500/20 text-primary shadow-inner transition group-hover:scale-110 group-hover:rotate-6">
                <Icon className="size-6" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Step {i + 1}</p>
                <h3 className="font-sans text-lg font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </div>
            </motion.article>
          </li>
        ))}
      </ol>
    </div>
  );
}

type Variant = "dashboard" | "inspection" | "capa" | "trace" | "customer" | "supplier";
const BLOCKS: { variant: Variant; icon: typeof Activity; eyebrow: string; title: string; text: string; benefits: string[] }[] = [
  { variant: "dashboard", icon: Gauge, eyebrow: "Real-time dashboard & SPC", title: "See quality the moment it happens", text: "Every inspection updates your KPIs instantly — by plant, shift and date range — with control charts that flag drift before it becomes scrap.", benefits: ["FPY, PPM, scrap, Cpk/Ppk and COPQ live", "X̄/R control charts with automatic limits", "Pareto of the defects that cost the most"] },
  { variant: "inspection", icon: ScanLine, eyebrow: "Digital inspection app", title: "Paperless inspections your team actually enjoys", text: "Step-by-step checklists on phones and tablets, with barcode scanning, photo evidence, calibrated-gauge control and e-signatures.", benefits: ["Works offline and syncs automatically", "Scan lots, serials and gauge labels", "Only calibrated gauges can be used"] },
  { variant: "capa", icon: ShieldCheck, eyebrow: "NCR, CAPA & 8D", title: "From defect to verified fix — no loose ends", text: "Guided containment, root-cause analysis and corrective actions with effectiveness checks auditors love.", benefits: ["5-Why and fishbone built in", "Auto-generated, printable 8D report", "Overdue actions escalate automatically"] },
  { variant: "trace", icon: GitBranch, eyebrow: "Lot traceability", title: "Answer “where did it go?” in seconds", text: "A visual genealogy from supplier material to customer shipment, with one-click holds for everything downstream.", benefits: ["Forward & backward trace, 15 levels deep", "Recall impact: lots and customers exposed", "Supplier lot and CoA linkage"] },
  { variant: "customer", icon: Headset, eyebrow: "Customer quality & portal", title: "Every complaint answered on time", text: "SLA timers, automatic lot linking, RMA and warranty — plus a secure portal where customers follow their 8D live.", benefits: ["Live SLA countdowns and breach alerts", "RMA, disposition and warranty claims", "Customer scorecards graded A–D"] },
  { variant: "supplier", icon: Truck, eyebrow: "Supplier quality & compliance", title: "Trust your supply chain with data", text: "Incoming inspection, CoA control, supplier audits and scorecards — alongside document control, training and calibration.", benefits: ["Automatic A–D supplier grades", "Controlled SOPs with read-and-understood", "Calibration due dates and audit findings"] },
];

function Illustration({ variant, icon: Icon }: { variant: Variant; icon: typeof Activity }) {
  const body: Record<Variant, React.ReactNode> = {
    dashboard: (
      <>
        <div className="grid grid-cols-3 gap-2">{[["FPY", "98.7%"], ["PPM", "412"], ["Cpk", "1.67"]].map(([l, v]) => <div key={l} className="rounded-lg bg-muted/70 p-2"><p className="text-[10px] text-muted-foreground">{l}</p><p className="text-sm font-semibold">{v}</p></div>)}</div>
        <svg viewBox="0 0 200 70" className="mt-3 h-24 w-full" aria-hidden>
          <line x1="0" x2="200" y1="15" y2="15" stroke="#fb7185" strokeDasharray="4 4" opacity=".6" /><line x1="0" x2="200" y1="55" y2="55" stroke="#fb7185" strokeDasharray="4 4" opacity=".6" />
          <polyline points="0,38 20,30 40,42 60,33 80,36 100,28 120,40 140,31 160,37 180,26 200,34" fill="none" stroke="var(--primary)" strokeWidth="2.5" />
        </svg>
      </>
    ),
    inspection: (
      <ul className="space-y-2">{["Scan part serial", "Visual: no burrs", "Bore Ø 25.012 mm", "Photo evidence"].map((t, i) => (
        <li key={t} className="flex items-center gap-2 rounded-lg bg-muted/70 px-3 py-2 text-xs"><CheckCircle2 className={cn("size-4", i < 3 ? "text-accent" : "text-muted-foreground")} />{t}</li>
      ))}</ul>
    ),
    capa: (
      <div className="space-y-3">{["Containment", "Root cause", "Corrective action", "Effectiveness"].map((t, i) => (
        <div key={t} className="flex items-center gap-3 text-xs"><span className={cn("grid size-6 place-items-center rounded-full text-[10px] font-bold", i < 3 ? "bg-primary text-primary-foreground" : "border")}>{i + 1}</span>{t}<span className="ml-auto h-1.5 w-16 overflow-hidden rounded-full bg-muted"><span className="block h-full bg-primary" style={{ width: `${[100, 100, 70, 20][i]}%` }} /></span></div>
      ))}</div>
    ),
    trace: (
      <svg viewBox="0 0 220 120" className="h-36 w-full" aria-hidden>
        {[[30, 25, 110, 60], [30, 95, 110, 60], [110, 60, 190, 30], [110, 60, 190, 90]].map(([a, b, c, e], i) => <path key={i} d={`M${a},${b} C${(a + c) / 2},${b} ${(a + c) / 2},${e} ${c},${e}`} fill="none" stroke="var(--primary)" strokeWidth="2" opacity=".7" />)}
        {[[30, 25, "RM-01"], [30, 95, "RM-02"], [110, 60, "LOT-412"], [190, 30, "SN-01"], [190, 90, "SN-02"]].map(([x, y, t]) => (
          <g key={t as string}><rect x={(x as number) - 26} y={(y as number) - 11} width="52" height="22" rx="6" fill="var(--card)" stroke="var(--border)" /><text x={x as number} y={(y as number) + 4} textAnchor="middle" fontSize="9" fill="currentColor" fontFamily="monospace">{t}</text></g>
        ))}
      </svg>
    ),
    customer: (
      <div className="space-y-2 text-xs">
        <p className="w-4/5 rounded-2xl rounded-bl-sm bg-muted/80 px-3 py-2">Cracked housings found at receiving — lot LOT-412.</p>
        <p className="ml-auto w-4/5 rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-primary-foreground">Contained. 8D started — you can follow it live in your portal.</p>
        <p className="w-fit rounded-full bg-accent/15 px-2.5 py-1 font-medium text-accent">Responded in 42m · SLA met</p>
      </div>
    ),
    supplier: (
      <div className="grid grid-cols-3 gap-2">{[["A", "from-emerald-400 to-teal-500", "Alu Cast"], ["B", "from-teal-400 to-sky-500", "PolyMold"], ["C", "from-amber-400 to-orange-500", "FastBolt"]].map(([g, c, n]) => (
        <div key={g} className="rounded-xl bg-muted/70 p-3 text-center"><span className={cn("mx-auto grid size-10 place-items-center rounded-lg bg-gradient-to-br text-lg font-bold text-white shadow-lg", c)}>{g}</span><p className="mt-2 text-[10px] text-muted-foreground">{n}</p></div>
      ))}</div>
    ),
  };
  return (
    <div className="relative mx-auto w-full max-w-md [perspective:1200px]">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-primary/25 via-blue-500/10 to-transparent blur-2xl" aria-hidden />
      <div className="glass relative rounded-3xl p-5 shadow-2xl transition-transform duration-700 [transform:rotateY(-10deg)_rotateX(6deg)] group-hover:[transform:rotateY(0)_rotateX(0)]">
        <div className="mb-4 flex items-center gap-2"><span className="size-2.5 rounded-full bg-rose-400" /><span className="size-2.5 rounded-full bg-amber-400" /><span className="size-2.5 rounded-full bg-emerald-400" /><span className="ml-auto text-[10px] text-muted-foreground">QCIN</span></div>
        {body[variant]}
      </div>
      <span className="glass absolute -right-3 -top-4 grid size-14 animate-float place-items-center rounded-2xl text-primary shadow-xl"><Icon className="size-6" /></span>
      <span className="glass absolute -bottom-4 -left-3 flex animate-float items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium shadow-xl [animation-delay:-3s]"><BellRing className="size-3.5 text-primary" />Live</span>
    </div>
  );
}

export function FeatureBlocks() {
  return (
    <div className="space-y-10">
      {BLOCKS.map((b, i) => (
        <motion.article key={b.title} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.7, ease }}
          className="glass group grid items-center gap-10 overflow-hidden rounded-[2rem] p-6 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-14">
          <div className={cn("py-4", i % 2 && "lg:order-2")}><Illustration variant={b.variant} icon={b.icon} /></div>
          <div className={cn(i % 2 && "lg:order-1")}>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{b.eyebrow}</p>
            <h3 className="mt-3 text-3xl leading-tight sm:text-4xl">{b.title}</h3>
            <p className="mt-4 text-muted-foreground">{b.text}</p>
            <ul className="mt-6 space-y-2.5">
              {b.benefits.map((x) => <li key={x} className="flex items-start gap-2.5 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" />{x}</li>)}
            </ul>
          </div>
        </motion.article>
      ))}
    </div>
  );
}
