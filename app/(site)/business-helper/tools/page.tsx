import type { Metadata } from "next";
import Link from "next/link";
import { ExpenseCalculator, InvoiceGenerator, ProfitCalculator } from "@/components/bh-tools";
import { Breadcrumbs } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Free Invoice Generator, Business Profit Calculator & Expense Calculator",
  description: "Free online tools for small businesses in India: profit and selling-price calculator, invoice and quotation PDF generator, and business expense calculator. No sign-up.",
  alternates: { canonical: "/business-helper/tools" },
};

export default function Tools() {
  return (
    <>
      <Breadcrumbs items={[["Business Helper", "/business-helper"], ["Free tools", "/business-helper/tools"]]} />
      <section className="max-w-3xl py-12">
        <h1 className="text-5xl leading-[1.05]">Free business tools</h1>
        <p className="mt-4 text-lg text-muted-foreground">Everything runs in your browser — nothing you type is uploaded or stored. No sign-up needed.</p>
        <nav aria-label="Tools" className="mt-5 flex flex-wrap gap-2 text-sm">
          {[["Profit calculator", "profit"], ["Invoice & quotation", "invoice"], ["Expense calculator", "expenses"]].map(([l, id]) => <a key={id} href={`#${id}`} className="rounded-full border px-3 py-1 hover:border-primary hover:text-primary">{l}</a>)}
        </nav>
      </section>
      <div className="space-y-8">
        <ProfitCalculator />
        <InvoiceGenerator />
        <ExpenseCalculator />
      </div>
      <p className="mt-10 text-sm text-muted-foreground">Need editable Excel versions? See the <Link href="/business-helper#products" className="text-primary hover:underline">template products</Link>.</p>
    </>
  );
}
