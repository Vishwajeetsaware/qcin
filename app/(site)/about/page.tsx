import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, CtaBand } from "@/components/site-chrome";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = {
  title: "About Us",
  description: "QCIN (Quality Control Intelligence Network) builds connected quality management software for manufacturers. Learn what we build, why, and how to reach us.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <>
      <Breadcrumbs items={[["About Us", "/about"]]} />
      <section className="max-w-3xl space-y-6 py-14 text-lg text-muted-foreground">
        <h1 className="text-5xl leading-[1.05] text-foreground sm:text-6xl">About QCIN</h1>
        <p>QCIN — Quality Control Intelligence Network — is quality management software for manufacturers. It connects digital inspections, SPC, NCR and CAPA, lot traceability, supplier quality and customer quality so one shop-floor record can drive every downstream decision.</p>
        <p>We built QCIN because many plants still run quality on paper travellers, spreadsheets and email. The data exists, but it is scattered: an out-of-spec measurement rarely reaches the CAPA, the supplier score or the customer response it should influence.</p>
        <h2 className="pt-4 text-3xl text-foreground">What we publish</h2>
        <p>Our <Link href="/resources" className="text-primary hover:underline">guides and templates</Link> are written by the QCIN team for quality engineers and managers. They are free to read, share and link to. If you spot an error or want to suggest a topic, email us.</p>
        <h2 className="pt-4 text-3xl text-foreground">Contact</h2>
        <p>Product questions, demos, partnerships and press: <a href={`mailto:${BUSINESS.email}`} className="text-primary hover:underline">{BUSINESS.email}</a>. More options on our <Link href="/contact" className="text-primary hover:underline">contact page</Link>.</p>
        <p className="text-base">QCIN is operated by {BUSINESS.legalName}, {BUSINESS.address}.</p>
      </section>
      <CtaBand />
    </>
  );
}
