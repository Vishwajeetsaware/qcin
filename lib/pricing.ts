// Single source of truth for plans (pricing page, JSON-LD, billing page). Online payment is not live yet.
export type PlanId = "free" | "trial" | "starter" | "professional" | "enterprise";
export type PaidPlanId = "starter" | "professional";
export type Cycle = "monthly" | "annual";

export const TRIAL_DAYS = 14;
export const ANNUAL_MONTHS_CHARGED = 10; // annual = 10 × monthly, i.e. 2 months free
// Website launch offer: companies registering before this instant get Starter free for 2 months.
// Keep in sync with launch_offer_active() in supabase/012_billing.sql.
export const LAUNCH_OFFER_ENDS = new Date("2026-11-10T00:00:00+05:30");
export const LAUNCH_OFFER_LAST_DAY = "9 November 2026";
export const launchOfferActive = () => Date.now() < LAUNCH_OFFER_ENDS.getTime();
export const UPGRADE_LOCK_DAYS = 14;
// Optional charity shown when someone picks Starter (set both to enable the QR code)
export const CHARITY = { name: process.env.NEXT_PUBLIC_CHARITY_NAME || "", url: process.env.NEXT_PUBLIC_CHARITY_URL || "" };

export type Plan = {
  id: PlanId; name: string; tagline: string; monthly: number | null;
  plants: string; users: string; support: string; highlight?: boolean;
};

// Free / Solo tier limits (keep in sync with free_limits() in supabase/015_startup.sql)
export const FREE_LIMITS = { users: 2, plants: 1, inspectionsPerMonth: 100 };

export const PLANS: Plan[] = [
  { id: "free", name: "Free / Solo", tagline: "For a solo quality engineer or a tiny shop: digital inspections and NCRs, free forever.", monthly: 0, plants: "1 plant", users: `Up to ${FREE_LIMITS.users} users · ${FREE_LIMITS.inspectionsPerMonth} inspections/month`, support: "Email support" },
  { id: "trial", name: "Free trial", tagline: `Every new company starts here: ${TRIAL_DAYS} days of Starter features to evaluate QCIN with your own parts and processes.`, monthly: 0, plants: "1 plant", users: "Up to 5 users", support: "Email support" },
  { id: "starter", name: "Starter", tagline: "Core digital quality control for a single plant and a small quality team.", monthly: 2499, plants: "1 plant", users: "Up to 10 users", support: "Email support" },
  { id: "professional", name: "Professional", tagline: "Connected quality across suppliers, production and customers for growing plants.", monthly: 6999, plants: "Up to 3 plants", users: "Up to 30 users", support: "Priority email support", highlight: true },
  { id: "enterprise", name: "Enterprise", tagline: "Multi-plant groups that need custom limits, guided onboarding and contract billing.", monthly: null, plants: "Custom", users: "Custom", support: "Named contact, onboarding by agreement" },
];

// Features that exist in the product today, and the plans that include them (trial = Starter features).
export const FEATURES: { name: string; plans: PlanId[] }[] = [
  { name: "Digital inspections — mobile, offline, photos, barcode/QR, e-signature", plans: ["free", "trial", "starter", "professional", "enterprise"] },
  { name: "Inspection checklist templates", plans: ["trial", "starter", "professional", "enterprise"] },
  { name: "Real-time quality dashboard, SPC (X-bar/R, Cpk/Ppk) and Pareto", plans: ["trial", "starter", "professional", "enterprise"] },
  { name: "NCR & CAPA with 5-Why, fishbone and 8D report", plans: ["free", "trial", "starter", "professional", "enterprise"] },
  { name: "Document control, calibration, internal audits and training matrix", plans: ["trial", "starter", "professional", "enterprise"] },
  { name: "Excel / PDF / CSV exports and reports", plans: ["trial", "starter", "professional", "enterprise"] },
  { name: "Lot traceability, genealogy and recall impact", plans: ["professional", "enterprise"] },
  { name: "Supplier quality — CoAs, supplier NCRs and scorecards", plans: ["professional", "enterprise"] },
  { name: "Customer complaints, RMA and secure customer portal", plans: ["professional", "enterprise"] },
  { name: "Custom fields, workflow rules and email escalations", plans: ["professional", "enterprise"] },
  { name: "Annual contract and invoice billing", plans: ["enterprise"] },
];

export const isPaidPlan = (p: string): p is PaidPlanId => p === "starter" || p === "professional";
export const isCycle = (c: string): c is Cycle => c === "monthly" || c === "annual";

export function priceFor(plan: PaidPlanId, cycle: Cycle) {
  const monthly = PLANS.find((p) => p.id === plan)!.monthly!;
  return cycle === "monthly" ? monthly : monthly * ANNUAL_MONTHS_CHARGED;
}
// Exact saving versus paying monthly for 12 months
export const annualSaving = (plan: PaidPlanId) => priceFor(plan, "monthly") * 12 - priceFor(plan, "annual");
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
