export type Measurement = { characteristic: string; value: number; lsl: number | null; usl: number | null; subgroup: number | null };
export type Inspection = { created_at: string; inspected_qty: number; defect_qty: number; passed: boolean | null; shift: string | null; plant_id: string | null; line_id: string | null };
export type Ncr = { defect_code: string | null; cost: number | null; status: string; created_at: string };

const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const stdev = (a: number[]) => Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / Math.max(a.length - 1, 1));

// Control chart constants for subgroup size n (A2, D3, D4, d2)
const K: Record<number, [number, number, number, number]> = {
  2: [1.88, 0, 3.267, 1.128], 3: [1.023, 0, 2.574, 1.693], 4: [0.729, 0, 2.282, 2.059], 5: [0.577, 0, 2.114, 2.326],
};

export function spc(all: Measurement[]) {
  const ms = all.filter((m) => m.characteristic === all[0]?.characteristic);
  const groups = Object.values(
    ms.reduce<Record<number, number[]>>((g, m, i) => ((g[m.subgroup ?? Math.floor(i / 5)] ??= []).push(m.value), g), {}),
  );
  const n = Math.min(Math.max(Math.round(mean(groups.map((g) => g.length))), 2), 5);
  const [A2, D3, D4, d2] = K[n];
  const points = groups.map((g, i) => ({ i: i + 1, xbar: +mean(g).toFixed(4), r: +(Math.max(...g) - Math.min(...g)).toFixed(4) }));
  const xbb = mean(points.map((p) => p.xbar));
  const rbar = mean(points.map((p) => p.r));
  const { lsl, usl } = ms[0] ?? { lsl: null, usl: null };
  const values = ms.map((m) => m.value);
  const cap = (s: number) => (lsl != null && usl != null && s > 0 ? Math.min(usl - xbb, xbb - lsl) / (3 * s) : 0);
  return {
    points,
    x: { cl: xbb, ucl: xbb + A2 * rbar, lcl: xbb - A2 * rbar },
    r: { cl: rbar, ucl: D4 * rbar, lcl: D3 * rbar },
    cpk: cap(rbar / d2),
    ppk: cap(stdev(values)),
  };
}

export function kpis(ins: Inspection[], ncrs: Ncr[]) {
  const inspected = ins.reduce((s, i) => s + i.inspected_qty, 0);
  const defects = ins.reduce((s, i) => s + i.defect_qty, 0);
  const judged = ins.filter((i) => i.passed != null);
  return {
    fpy: judged.length ? (judged.filter((i) => i.passed).length / judged.length) * 100 : 0,
    scrap: inspected ? (defects / inspected) * 100 : 0,
    ppm: inspected ? (defects / inspected) * 1e6 : 0,
    copq: ncrs.reduce((s, n) => s + (n.cost ?? 0), 0),
    openNcrs: ncrs.filter((n) => !["closed", "cancelled"].includes(n.status)).length,
  };
}

export function pareto(ncrs: Ncr[]) {
  const counts = ncrs.reduce<Record<string, number>>((c, n) => ((c[n.defect_code ?? "Other"] = (c[n.defect_code ?? "Other"] ?? 0) + 1), c), {});
  const total = ncrs.length || 1;
  let cum = 0;
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ((cum += count), { name, count, cum: +((cum / total) * 100).toFixed(1) }));
}

export function trend(ins: Inspection[]) {
  const days = ins.reduce<Record<string, { ok: number; total: number; d: number; q: number }>>((acc, i) => {
    const k = i.created_at.slice(0, 10);
    const a = (acc[k] ??= { ok: 0, total: 0, d: 0, q: 0 });
    a.total++; if (i.passed) a.ok++; a.d += i.defect_qty; a.q += i.inspected_qty;
    return acc;
  }, {});
  return Object.entries(days).sort().map(([day, a]) => ({
    day: day.slice(5), fpy: +((a.ok / a.total) * 100).toFixed(1), ppm: a.q ? Math.round((a.d / a.q) * 1e6) : 0,
  }));
}

// Deterministic demo dataset shown until a tenant records real data
export function demoData() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const now = Date.now();
  const inspections: Inspection[] = Array.from({ length: 240 }, (_, i) => {
    const q = 80 + Math.floor(rnd() * 60), d = rnd() < 0.82 ? 0 : 1 + Math.floor(rnd() * 3);
    return { created_at: new Date(now - (i % 30) * 864e5).toISOString(), inspected_qty: q, defect_qty: d, passed: d === 0,
      shift: ["A", "B", "C"][i % 3], plant_id: ["p1", "p2"][i % 2], line_id: `l${i % 4}` };
  });
  const codes = ["Dimensional", "Surface scratch", "Burr", "Porosity", "Mislabel", "Torque", "Contamination"];
  const ncrs: Ncr[] = Array.from({ length: 64 }, (_, i) => ({
    defect_code: codes[Math.min(Math.floor(rnd() ** 1.8 * codes.length), codes.length - 1)],
    cost: Math.round(200 + rnd() * 2400), status: i % 3 ? "closed" : "open", created_at: new Date(now - i * 864e5 / 2).toISOString(),
  }));
  const measurements: Measurement[] = Array.from({ length: 125 }, (_, i) => ({
    characteristic: "Bore Ø (mm)", value: +(25 + (rnd() + rnd() + rnd() - 1.5) * 0.012 + (i > 100 ? 0.006 : 0)).toFixed(4),
    lsl: 24.97, usl: 25.03, subgroup: Math.floor(i / 5),
  }));
  return { inspections, ncrs, measurements };
}
