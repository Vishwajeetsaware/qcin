"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Guide } from "@/lib/guide-content";
import { cn } from "@/lib/utils";

// One curved segment per row (so nodes stay on the curve even when a row expands):
// enters at the top centre, bends to the node at (x, 50%), leaves at the bottom centre.
const segment = (x: number, first: boolean, last: boolean) =>
  `M ${first ? x : 50} 0 C ${first ? x : 50} 30, ${x} 20, ${x} 50 C ${x} 80, ${last ? x : 50} 70, ${last ? x : 50} 100`;

/** Lightweight animated timeline: scroll-linked path drawing, reveal on view, active milestone highlight. No animation library. */
export function GuideTimeline({ guide }: { guide: Guide }) {
  const box = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const n = guide.milestones.length;

  useEffect(() => {
    const el = box.current!;
    // Reduced motion: show everything immediately, no scroll-linked drawing
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setSeen(new Set(guide.milestones.map((_, i) => i))); setProgress(1); }
    const items = [...el.querySelectorAll<HTMLElement>("[data-i]")];
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setSeen((s) => new Set(s).add(Number((e.target as HTMLElement).dataset.i)))), { rootMargin: "0px 0px -15% 0px" });
    items.forEach((i) => io.observe(i));
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect(), mid = innerHeight * 0.6;
        setProgress(Math.min(1, Math.max(0, (mid - r.top) / r.height)));
        let a = 0;
        items.forEach((it, i) => { if (it.getBoundingClientRect().top < mid) a = i; });
        setActive(a);
      });
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, [guide]);

  // Each row draws its share of the overall scroll progress
  const path = (i: number, x: number) => {
    const f = Math.min(1, Math.max(0, progress * n - i)), d = segment(x, i === 0, i === n - 1);
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible" aria-hidden>
        <path d={d} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" className="text-border" />
        <path d={d} fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray="1"
          strokeDashoffset={1 - f} strokeLinecap="round" className="text-primary" />
      </svg>
    );
  };

  return (
    <>
      {/* Sticky progress indicator */}
      <div className="sticky top-20 z-20 mx-auto mb-8 max-w-3xl" role="progressbar" aria-label={guide.progress} aria-valuemin={0} aria-valuemax={n} aria-valuenow={active + 1}>
        <div className="flex items-center gap-3 rounded-full border bg-background/90 px-4 py-2 text-xs shadow-sm backdrop-blur">
          <span className="font-medium text-primary">{active + 1}/{n}</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all motion-reduce:transition-none" style={{ width: `${((active + 1) / n) * 100}%` }} /></div>
          <span className="hidden truncate text-muted-foreground sm:block">{guide.milestones[active].title}</span>
        </div>
      </div>

      <ol ref={box} className="relative mx-auto max-w-5xl">
        {guide.milestones.map((m, i) => {
          const right = i % 2 === 1, on = i === active, shown = seen.has(i);
          return (
            <li key={m.title} data-i={i} className={cn("relative flex min-h-[15rem] items-center py-6 pl-14 md:pl-0", right ? "md:justify-end" : "md:justify-start")}>
              <div className="pointer-events-none absolute inset-0 hidden md:block">{path(i, right ? 70 : 30)}</div>
              <div className="pointer-events-none absolute inset-y-0 left-0 w-10 md:hidden">{path(i, 50)}</div>
              {/* Node on the curve */}
              <span className={cn("absolute left-5 top-1/2 z-10 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 bg-background font-semibold transition-all duration-300 motion-reduce:transition-none",
                right ? "md:left-[70%]" : "md:left-[30%]", on ? "scale-110 border-primary text-primary shadow-[0_0_0_6px] shadow-primary/15" : i < active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")}>{i + 1}</span>
              <article className={cn("glass relative w-full rounded-2xl p-5 transition-all duration-500 motion-reduce:transition-none",
                right ? "md:mr-[34%] md:w-[60%]" : "md:ml-[34%] md:w-[60%]", shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0", on && "ring-2 ring-primary/40")}>
                <h2 className="font-sans text-lg font-semibold">{m.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{m.summary}</p>
                <details className="group mt-3">
                  <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-medium text-primary [&::-webkit-details-marker]:hidden">
                    {guide.more}<ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden />
                  </summary>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                </details>
                <div className="mt-3 flex flex-wrap gap-2">
                  {m.links.map(([l, h]) => <Link key={h} href={h} className="rounded-full border px-3 py-1 text-xs transition hover:border-primary hover:text-primary">{l}</Link>)}
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** Final checklist, persisted in localStorage per device */
export function GuideChecklist({ guide }: { guide: Guide }) {
  const [done, setDone] = useState<boolean[]>([]);
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem("qcin_guide_checklist") || "[]")); } catch {} }, []);
  const toggle = (i: number) => setDone((d) => { const x = [...d]; x[i] = !x[i]; localStorage.setItem("qcin_guide_checklist", JSON.stringify(x)); return x; });
  const count = guide.checklist.filter((_, i) => done[i]).length;
  return (
    <section aria-labelledby="checklist" className="glass mx-auto mt-16 max-w-3xl rounded-2xl p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="checklist" className="text-3xl">{guide.checklistTitle}</h2>
        <span className="text-sm text-muted-foreground" aria-live="polite">{count}/{guide.checklist.length}</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{guide.checklistHint}</p>
      <ul className="mt-4 space-y-2">
        {guide.checklist.map((c, i) => (
          <li key={c}>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-muted/60">
              <input type="checkbox" checked={!!done[i]} onChange={() => toggle(i)} className="mt-1 size-4 accent-[var(--color-primary)]" />
              <span className={cn("text-sm", done[i] && "text-muted-foreground line-through")}>{c}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
