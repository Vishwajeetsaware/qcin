import type { Metadata } from "next";
import { RoiCalculator } from "@/components/roi-calculator";
import { Breadcrumbs } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "COPQ & ROI Calculator for Manufacturing Quality",
  description: "Calculate your monthly cost of poor quality (scrap, rework, returns, inspection paperwork) and the ROI of digital quality management with QCIN.",
  alternates: { canonical: "/roi-calculator" },
};

export default function RoiPage() {
  return (
    <>
      <Breadcrumbs items={[["ROI calculator", "/roi-calculator"]]} />
      <section className="max-w-3xl py-14">
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">Cost of poor quality & ROI calculator</h1>
        <p className="mt-6 text-lg text-muted-foreground">Enter a few numbers from your plant to see what poor quality costs you each month — and what digital inspections and faster CAPA could save.</p>
      </section>
      <RoiCalculator />
    </>
  );
}
