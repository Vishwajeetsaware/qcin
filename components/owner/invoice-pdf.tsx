"use client";

import { Download } from "lucide-react";

export type InvoiceData = { number: string; bill_to: string; description: string; amount: number; issued_at: string; customer_code?: string | null };

// Builds the invoice PDF in the browser (jsPDF is lazy-loaded, so it adds nothing to the page bundle)
export function InvoicePdfButton({ inv, seller }: { inv: InvoiceData; seller: { name: string; address: string; email: string } }) {
  async function download() {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const doc = new jsPDF();
    const rs = (n: number) => `Rs. ${n.toLocaleString("en-IN")}`;
    doc.setFontSize(20).text("INVOICE", 14, 20);
    doc.setFontSize(10).text([seller.name, seller.address, seller.email], 14, 30);
    doc.text([`Invoice no: ${inv.number}`, `Date: ${new Date(inv.issued_at).toLocaleDateString("en-IN")}`], 140, 30);
    doc.setFontSize(11).text("Bill to:", 14, 52);
    doc.setFontSize(10).text([inv.bill_to, inv.customer_code ?? ""].filter(Boolean), 14, 58);
    autoTable(doc, { startY: 72, head: [["Description", "Amount"]], body: [[inv.description, rs(inv.amount)]], foot: [["Total (INR)", rs(inv.amount)]], headStyles: { fillColor: [13, 148, 136] }, footStyles: { fillColor: [240, 240, 240], textColor: 20 } });
    doc.setFontSize(9).text("Paid via UPI / bank transfer. Thank you for your business.", 14, 285);
    doc.save(`${inv.number}.pdf`);
  }
  return (
    <button onClick={download} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
      <Download className="size-3.5" />PDF
    </button>
  );
}
