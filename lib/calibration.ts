export type GaugeStatus = "in_service" | "quarantine" | "out_of_service" | "lost" | "retired";
export type Gauge = {
  id: string; company_id: string; code: string; name: string; type: string | null; serial: string | null; manufacturer: string | null;
  location: string | null; plant_id: string | null; owner_id: string | null; range: string | null; resolution: string | null; tolerance: number | null;
  external: boolean; status: GaugeStatus; interval_days: number; last_calibrated: string | null; next_due: string | null;
};
export type CalPoint = { nominal: string; as_found: string; as_left: string; tolerance: string };
export type CalRecord = {
  id: string; calibrated_at: string; performed_by: string | null; result: "pass" | "adjusted" | "fail"; points: CalPoint[];
  certificate_path: string | null; notes: string | null; next_due: string | null; created_at: string;
};
export type GaugeLite = Pick<Gauge, "id" | "code" | "name" | "status" | "next_due">;

export const G_STATUS: Record<GaugeStatus, { label: string; tone: string }> = {
  in_service: { label: "In service", tone: "bg-accent/15 text-accent" },
  quarantine: { label: "Quarantined", tone: "bg-destructive/15 text-destructive" },
  out_of_service: { label: "Out of service", tone: "bg-amber-500/15 text-amber-500" },
  lost: { label: "Lost", tone: "bg-muted text-muted-foreground" },
  retired: { label: "Retired", tone: "bg-muted text-muted-foreground" },
};
export const RESULT_TONE = { pass: "bg-accent/15 text-accent", adjusted: "bg-sky-500/15 text-sky-500", fail: "bg-destructive/15 text-destructive" } as const;

const today = () => new Date(new Date().toDateString()).getTime();
export const daysToDue = (g: Pick<Gauge, "next_due">) => (g.next_due ? Math.round((+new Date(g.next_due) - today()) / 864e5) : null);

export function dueState(g: Pick<Gauge, "next_due" | "status">) {
  if (g.status !== "in_service") return { key: "inactive", label: G_STATUS[g.status].label, tone: G_STATUS[g.status].tone };
  const d = daysToDue(g);
  if (d == null) return { key: "unknown", label: "Never calibrated", tone: "bg-amber-500/15 text-amber-500" };
  if (d < 0) return { key: "overdue", label: `Overdue ${-d}d`, tone: "bg-destructive/15 text-destructive" };
  if (d <= 30) return { key: "soon", label: `Due in ${d}d`, tone: "bg-amber-500/15 text-amber-500" };
  return { key: "ok", label: `Due ${new Date(g.next_due!).toLocaleDateString()}`, tone: "bg-accent/15 text-accent" };
}

// A gauge may only be used for inspection when in service and within calibration
export const usable = (g: Pick<Gauge, "next_due" | "status">) => g.status === "in_service" && (daysToDue(g) ?? -1) >= 0;

export const pointOk = (p: CalPoint, field: "as_found" | "as_left" = "as_found") => {
  const [n, v, t] = [parseFloat(p.nominal), parseFloat(p[field]), parseFloat(p.tolerance)];
  return [n, v, t].some(Number.isNaN) ? null : Math.abs(v - n) <= t;
};
