"use client";
import { motion } from "framer-motion";
import { AlertTriangle, ClipboardCheck, Headset, PauseCircle, ShieldAlert, Truck } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { KIND, type Trace } from "@/lib/trace";
import { cn } from "@/lib/utils";

type Path = { d: string; key: string; qty: number | null; x: number; y: number };

export function Genealogy({ trace, rootId }: { trace: Trace; rootId: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const [paths, setPaths] = useState<Path[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const depths = [...new Set(trace.nodes.map((n) => n.depth))].sort((a, b) => a - b);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const draw = () => {
      const base = el.getBoundingClientRect();
      setSize({ w: el.scrollWidth, h: el.scrollHeight });
      setPaths(trace.edges.flatMap((e) => {
        const a = cards.current.get(e.from)?.getBoundingClientRect();
        const b = cards.current.get(e.to)?.getBoundingClientRect();
        if (!a || !b) return [];
        const x1 = a.right - base.left, y1 = a.top + a.height / 2 - base.top, x2 = b.left - base.left, y2 = b.top + b.height / 2 - base.top;
        const mx = (x1 + x2) / 2;
        return [{ key: `${e.from}-${e.to}`, qty: e.qty, x: mx, y: (y1 + y2) / 2, d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}` }];
      }));
    };
    draw();
    const t = setTimeout(draw, 700);
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => (clearTimeout(t), ro.disconnect());
  }, [trace]);

  if (trace.nodes.length <= 1)
    return (
      <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
        No genealogy yet. Link the materials consumed and the lots produced below — the tree draws itself.
      </div>
    );

  return (
    <div className="overflow-x-auto pb-2">
      <div ref={wrap} className="relative flex min-w-max gap-16 p-2">
        <svg className="pointer-events-none absolute inset-0" width={size.w} height={size.h} aria-hidden>
          <defs>
            <linearGradient id="edge" x1="0" x2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="var(--primary)" /></linearGradient>
          </defs>
          {paths.map((p, i) => (
            <g key={p.key}>
              <motion.path d={p.d} fill="none" stroke="url(#edge)" strokeWidth={1.8} strokeOpacity={0.75} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, delay: i * 0.04 }} />
              {p.qty != null && <text x={p.x} y={p.y - 6} textAnchor="middle" className="fill-muted-foreground text-[10px]">{p.qty}</text>}
            </g>
          ))}
        </svg>
        {depths.map((d) => (
          <div key={d} className="relative flex w-60 flex-col justify-center gap-4">
            <p className="text-center text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
              {d === 0 ? "This lot" : d < 0 ? `Input · level ${-d}` : `Output · level ${d}`}
            </p>
            {trace.nodes.filter((n) => n.depth === d).map((n, i) => {
              const root = n.id === rootId;
              const shipped = n.shipments.length;
              return (
                <motion.div key={n.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.abs(d) * 0.08 + i * 0.03 }}
                  ref={(el) => void (el ? cards.current.set(n.id, el) : cards.current.delete(n.id))}>
                  <Link href={`/traceability/${n.id}`}
                    className={cn("glass block rounded-lg p-3 transition hover:-translate-y-0.5",
                      root && "ring-2 ring-primary shadow-[0_0_40px_-10px_var(--primary)]", n.hold && "border-amber-500/60")}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-sm font-semibold">{n.code}</span>
                      <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium", KIND[n.kind].tone)}>{KIND[n.kind].label}</span>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {[n.product, n.supplier, n.supplier_lot && `SL ${n.supplier_lot}`, n.qty != null && `${n.qty} pcs`].filter(Boolean).join(" · ") || "—"}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                      {n.hold && <span className="flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-500"><PauseCircle className="size-3" />Hold</span>}
                      {n.inspections > 0 && <span className={cn("flex items-center gap-0.5 rounded px-1.5 py-0.5", n.failed ? "bg-destructive/15 text-destructive" : "bg-accent/15 text-accent")}>
                        {n.failed ? <AlertTriangle className="size-3" /> : <ClipboardCheck className="size-3" />}{n.inspections - n.failed}/{n.inspections}</span>}
                      {n.ncrs > 0 && <span className="flex items-center gap-0.5 rounded bg-orange-500/15 px-1.5 py-0.5 text-orange-500"><ShieldAlert className="size-3" />{n.ncrs}</span>}
                      {n.complaints > 0 && <span className="flex items-center gap-0.5 rounded bg-destructive/15 px-1.5 py-0.5 text-destructive"><Headset className="size-3" />{n.complaints}</span>}
                      {shipped > 0 && <span className="flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5"><Truck className="size-3" />{shipped}</span>}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
