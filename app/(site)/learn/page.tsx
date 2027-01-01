import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, CtaBand } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Quality Learning Centre – Inspections, CAPA, 8D, SPC, FPY, PPM, Cpk",
  description: "Short, practical explanations of inspection, CAPA, 8D problem solving, SPC, FPY, PPM, Cpk, traceability and audit preparation — with formulas and where to do it in QCIN.",
  alternates: { canonical: "/learn" },
};

// Practical one-screen primers. Long-form reading lives in /resources; each topic links to the guide and the QCIN feature.
const TOPICS: { id: string; title: string; what: string; formula?: string; tips: string[]; guide?: string; feature: [string, string] }[] = [
  { id: "inspections", title: "Inspections", what: "Checking parts against the drawing or specification at receiving, in process and before dispatch.",
    tips: ["Inspect the characteristics that matter most (critical and safety) every time; sample the rest.", "Record actual values, not just OK/NOT OK — trends need numbers.", "Photo evidence and a signature make results defensible in audits."],
    guide: "/resources/digital-quality-inspection", feature: ["Run a digital inspection", "/inspections/new"] },
  { id: "capa", title: "CAPA", what: "Corrective and Preventive Action: removing the cause of a problem so it does not recur, and applying the lesson elsewhere.",
    tips: ["Containment protects the customer today; corrective action protects tomorrow.", "Every action needs an owner and a due date.", "Close only after checking effectiveness with data."],
    guide: "/resources/capa-vs-ncr", feature: ["Open NCR & CAPA", "/ncr"] },
  { id: "8d", title: "8D problem solving", what: "An eight-discipline method (D1 team → D8 closure) used widely in automotive and with demanding customers.",
    tips: ["D3 containment within 24 hours is usually expected by customers.", "Use 5 Whys and a fishbone for D4 root cause — confirm it with data.", "D6 needs evidence that the fix works, not just that it was done."],
    guide: "/resources/8d-problem-solving", feature: ["Download an 8D PDF from any NCR", "/ncr"] },
  { id: "spc", title: "SPC (Statistical Process Control)", what: "Using control charts to separate normal process variation from special causes that need action.",
    formula: "X̄ chart limits = X̄̄ ± A₂·R̄   ·   R chart: UCL = D₄·R̄, LCL = D₃·R̄",
    tips: ["Control limits come from the process; spec limits come from the customer — never mix them.", "React to patterns (e.g. 7 points on one side of the centre line), not only points outside limits."],
    guide: "/resources/spc-in-manufacturing", feature: ["See X-bar/R charts on the dashboard", "/dashboard"] },
  { id: "fpy", title: "FPY (First Pass Yield)", what: "The share of units that pass inspection the first time, without rework or scrap.",
    formula: "FPY = (units passed first time ÷ units inspected) × 100%",
    tips: ["Rolled throughput yield = FPY₁ × FPY₂ × … across process steps.", "Track FPY by line and shift to find where losses start."], feature: ["FPY trend on the dashboard", "/dashboard"] },
  { id: "ppm", title: "PPM (parts per million)", what: "Defect rate expressed per million parts — common in customer and supplier agreements.",
    formula: "PPM = (defective units ÷ total units) × 1,000,000",
    tips: ["Agree with the customer whether PPM counts rejected parts or defects.", "Separate internal PPM from customer (external) PPM."], feature: ["Supplier scorecards", "/suppliers"] },
  { id: "cpk", title: "Cpk and Ppk", what: "Capability indices: how well a process fits inside its specification limits.",
    formula: "Cpk = min(USL − μ, μ − LSL) ÷ 3σ   (σ within subgroups; Ppk uses overall σ)",
    tips: ["Cpk ≥ 1.33 is a common minimum; 1.67 for critical characteristics.", "Only meaningful when the process is stable (in statistical control)."], feature: ["Cpk/Ppk on the dashboard", "/dashboard"] },
  { id: "traceability", title: "Traceability", what: "Knowing which material lots went into which products and which customers received them.",
    tips: ["Label every lot at receiving and keep the link at each process step.", "Practise a mock recall: how long does it take to list affected customers?"],
    guide: "/resources/lot-traceability-guide", feature: ["Trace a lot", "/traceability"] },
  { id: "audits", title: "Audit preparation (ISO 9001)", what: "Showing objective evidence that your quality system is defined, followed and improving.",
    tips: ["Keep controlled documents current and acknowledged by the people who use them.", "Calibration certificates and training records are the most requested evidence.", "Run internal audits and close findings through CAPA before the certification audit."],
    guide: "/resources/iso-9001-digital-qms", feature: ["Plan an internal audit", "/audits"] },
];

export default function Learn() {
  return (
    <>
      <Breadcrumbs items={[["Learning Centre", "/learn"]]} />
      <section className="max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Quality Learning Centre</h1>
        <p className="mt-6 text-lg text-muted-foreground">Practical primers on the methods and metrics quality teams use every day — with the formula, field tips and where to do it in QCIN.</p>
        <nav aria-label="Topics" className="mt-6 flex flex-wrap gap-2">
          {TOPICS.map((x) => <a key={x.id} href={`#${x.id}`} className="rounded-full border px-3 py-1 text-sm transition hover:border-primary hover:text-primary">{x.title.split(" (")[0]}</a>)}
        </nav>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {TOPICS.map((x) => (
          <section key={x.id} id={x.id} className="glass scroll-mt-28 rounded-2xl p-6">
            <h2 className="font-sans text-xl font-semibold">{x.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{x.what}</p>
            {x.formula && <p className="mt-3 rounded-md bg-muted px-3 py-2 font-mono text-xs">{x.formula}</p>}
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{x.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
            <div className="mt-4 flex flex-wrap gap-4 text-sm">
              {x.guide && <Link href={x.guide} className="text-primary hover:underline">Read the full guide →</Link>}
              <Link href={x.feature[1]} className="text-primary hover:underline">{x.feature[0]} →</Link>
            </div>
          </section>
        ))}
      </div>
      <p className="mt-10 text-sm text-muted-foreground">New to QCIN? Follow the <Link href="/getting-started" className="text-primary hover:underline">Guidelines</Link>, try the <Link href="/demo" className="text-primary hover:underline">interactive demo</Link> or estimate your <Link href="/roi-calculator" className="text-primary hover:underline">cost of poor quality</Link>.</p>
      <CtaBand />
    </>
  );
}
