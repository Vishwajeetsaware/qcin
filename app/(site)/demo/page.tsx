import type { Metadata } from "next";
import { DemoFlow } from "@/components/demo-flow";
import { Breadcrumbs } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Interactive Demo – Inspection, NCR, CAPA and KPIs",
  description: "Try QCIN in two minutes with fictional sample data: run an inspection, raise an NCR from a defect, complete corrective actions and see FPY and PPM update.",
  alternates: { canonical: "/demo" },
};

export default function DemoPage() {
  return (
    <>
      <Breadcrumbs items={[["Interactive demo", "/demo"]]} />
      <section className="max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Try QCIN in two minutes</h1>
        <p className="mt-6 text-lg text-muted-foreground">Follow one part from inspection to defect, corrective action and the KPI result — the core quality loop QCIN runs for your plant.</p>
      </section>
      <DemoFlow />
    </>
  );
}
