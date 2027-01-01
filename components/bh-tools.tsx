"use client";

import { Download, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { brandHeader, finish, label, MUTED, NAVY, stamp, tableStyle, TEAL, TINT } from "@/lib/bh-pdf";

const rs = (n: number) => `₹${(Math.round(n * 100) / 100).toLocaleString("en-IN")}`;
const num = (v: string) => Math.max(0, Number(v) || 0);
const pdfRs = (n: number) => `Rs. ${(Math.round(n * 100) / 100).toLocaleString("en-IN")}`; // jsPDF base fonts lack the ₹ glyph

// ---------- A. Profit & selling-price calculator ----------
export function ProfitCalculator() {
  const [v, setV] = useState({ cost: "400", expenses: "100", price: "650" });
  const cost = num(v.cost), exp = num(v.expenses), price = num(v.price), total = cost + exp, profit = price - total;
  const margin = price ? (profit / price) * 100 : 0, markup = total ? (profit / total) * 100 : 0;
  const f = (k: keyof typeof v, l: string) => <div className="space-y-1.5"><Label htmlFor={`p-${k}`}>{l}</Label><Input id={`p-${k}`} type="number" min={0} step="any" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>;
  return (
    <Card id="profit" className="scroll-mt-28 p-6">
      <h2 className="font-sans text-xl font-semibold">Profit & selling-price calculator</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">{f("cost", "Cost price per unit (₹)")}{f("expenses", "Other expenses per unit (₹)")}{f("price", "Selling price per unit (₹)")}</div>
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-live="polite">
        {[["Total cost", rs(total)], ["Profit / unit", rs(profit)], ["Profit margin", `${margin.toFixed(1)}%`], ["Markup", `${markup.toFixed(1)}%`]].map(([k, x]) => (
          <div key={k} className="rounded-xl border p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className={`text-xl font-semibold ${k === "Profit / unit" && profit < 0 ? "text-destructive" : ""}`}>{x}</dd></div>
        ))}
      </dl>
      <p className="mt-4 font-mono text-xs text-muted-foreground">
        Total cost = {rs(cost)} + {rs(exp)} = {rs(total)} · Profit = {rs(price)} − {rs(total)} = {rs(profit)}<br />
        Margin = profit ÷ selling price × 100 = {margin.toFixed(1)}% · Markup = profit ÷ total cost × 100 = {markup.toFixed(1)}%<br />
        Price for a 30% margin = total cost ÷ (1 − 0.30) = {rs(total / 0.7)}
      </p>
    </Card>
  );
}

// ---------- B. Invoice & quotation generator ----------
type Item = { d: string; q: string; r: string };
export function InvoiceGenerator() {
  const [kind, setKind] = useState<"Invoice" | "Quotation">("Invoice");
  const [h, setH] = useState({ seller: "", sellerInfo: "", buyer: "", buyerInfo: "", no: "INV-001", date: new Date().toISOString().slice(0, 10), notes: "" });
  const [items, setItems] = useState<Item[]>([{ d: "", q: "1", r: "0" }]);
  const total = items.reduce((a, i) => a + num(i.q) * num(i.r), 0);
  const set = (k: keyof typeof h) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setH({ ...h, [k]: e.target.value });

  async function pdf() {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const doc = new jsPDF();
    const date = new Date(h.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    let y = await brandHeader(doc, kind, `${kind} no. ${h.no}`);
    label(doc, "From", 14, y);
    doc.setFont("helvetica", "bold").setFontSize(12).setTextColor(...NAVY).text(h.seller || "Your business", 14, y + 6);
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...MUTED).text(h.sellerInfo.split("\n"), 14, y + 11.5);
    doc.setFillColor(...TINT).roundedRect(128, y - 4, 68, 24, 2, 2, "F");
    label(doc, `${kind} no.`, 133, y + 2); label(doc, "Date", 133, y + 12);
    doc.setFont("helvetica", "bold").setFontSize(10).setTextColor(...NAVY).text(h.no, 191, y + 2, { align: "right" }).text(date, 191, y + 12, { align: "right" });
    y += 14 + Math.max(2, h.sellerInfo.split("\n").length) * 4.5;
    label(doc, kind === "Invoice" ? "Bill to" : "Quotation for", 14, y);
    doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(30).text(h.buyer || "—", 14, y + 6);
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...MUTED).text(h.buyerInfo.split("\n").filter(Boolean), 14, y + 11.5);
    autoTable(doc, {
      ...tableStyle, startY: y + 16 + h.buyerInfo.split("\n").filter(Boolean).length * 4.5,
      head: [["#", "Description", "Qty", "Rate", "Amount"]],
      columnStyles: { 0: { cellWidth: 10 }, 2: { halign: "right", cellWidth: 16 }, 3: { halign: "right", cellWidth: 32 }, 4: { halign: "right", cellWidth: 34 } },
      body: items.map((i, n) => [n + 1, i.d, i.q, pdfRs(num(i.r)), pdfRs(num(i.q) * num(i.r))]),
      foot: [[{ content: "Total", colSpan: 4, styles: { halign: "right" } }, { content: pdfRs(total), styles: { halign: "right", fillColor: TEAL, textColor: 255 } }]],
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
    if (h.notes) {
      label(doc, kind === "Invoice" ? "Notes & payment terms" : "Notes & terms", 14, y);
      doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(60).text(doc.splitTextToSize(h.notes, 140), 14, y + 6);
    }
    stamp(doc, 182, Math.min(Math.max(y + 8, 230), 258));
    doc.setFontSize(7.5).setTextColor(...MUTED).text("This document is not a GST tax invoice unless it includes all details required under GST rules.", 14, 275);
    finish(doc);
    doc.save(`${kind.toLowerCase()}-${h.no || "document"}.pdf`);
  }

  return (
    <Card id="invoice" className="scroll-mt-28 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-sans text-xl font-semibold">Invoice & quotation generator</h2>
        <div className="flex gap-1" role="radiogroup" aria-label="Document type">
          {(["Invoice", "Quotation"] as const).map((k) => <Button key={k} size="sm" variant={kind === k ? "default" : "outline"} role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>{k}</Button>)}
        </div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="i-s">Your business name</Label><Input id="i-s" value={h.seller} onChange={set("seller")} /></div>
        <div className="space-y-1.5"><Label htmlFor="i-b">Customer name</Label><Input id="i-b" value={h.buyer} onChange={set("buyer")} /></div>
        <div className="space-y-1.5"><Label htmlFor="i-si">Your address / phone / email</Label><textarea id="i-si" rows={2} value={h.sellerInfo} onChange={set("sellerInfo")} className="w-full rounded-md border bg-background/50 p-2 text-sm" /></div>
        <div className="space-y-1.5"><Label htmlFor="i-bi">Customer address</Label><textarea id="i-bi" rows={2} value={h.buyerInfo} onChange={set("buyerInfo")} className="w-full rounded-md border bg-background/50 p-2 text-sm" /></div>
        <div className="space-y-1.5"><Label htmlFor="i-n">{kind} number</Label><Input id="i-n" value={h.no} onChange={set("no")} /></div>
        <div className="space-y-1.5"><Label htmlFor="i-d">Date</Label><Input id="i-d" type="date" value={h.date} onChange={set("date")} /></div>
      </div>
      <div className="mt-5 space-y-2">
        {items.map((it, i) => (
          <div key={i} className="grid grid-cols-[1fr_4.5rem_6rem_2.5rem] gap-2">
            <Input aria-label={`Item ${i + 1} description`} placeholder="Item / service" value={it.d} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, d: e.target.value } : x)))} />
            <Input aria-label={`Item ${i + 1} quantity`} type="number" min={0} step="any" value={it.q} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
            <Input aria-label={`Item ${i + 1} rate in rupees`} type="number" min={0} step="any" value={it.r} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, r: e.target.value } : x)))} />
            <Button variant="ghost" size="icon" aria-label={`Remove item ${i + 1}`} disabled={items.length === 1} onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => setItems([...items, { d: "", q: "1", r: "0" }])}><Plus />Add item</Button>
      </div>
      <div className="mt-4 space-y-1.5"><Label htmlFor="i-notes">Notes / payment terms</Label><textarea id="i-notes" rows={2} value={h.notes} onChange={set("notes")} className="w-full rounded-md border bg-background/50 p-2 text-sm" /></div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg">Total: <strong>{rs(total)}</strong></p>
        <Button onClick={pdf}><Download />Download PDF</Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">This creates an ordinary invoice or quotation. It is <strong>not</strong> a GST-compliant tax invoice: GST-registered businesses must also show GSTIN, HSN/SAC codes, tax rates and amounts, and place of supply.</p>
    </Card>
  );
}

// ---------- C. Business expense calculator ----------
type Line = { n: string; a: string };
export function ExpenseCalculator() {
  const [rev, setRev] = useState<Line[]>([{ n: "Sales", a: "50000" }]);
  const [exp, setExp] = useState<Line[]>([{ n: "Rent", a: "8000" }, { n: "Salaries", a: "15000" }, { n: "Materials", a: "12000" }]);
  const sum = (l: Line[]) => l.reduce((s, x) => s + num(x.a), 0);
  const R = sum(rev), E = sum(exp), net = R - E;
  const list = (title: string, l: Line[], setL: (x: Line[]) => void) => (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      {l.map((x, i) => (
        <div key={i} className="grid grid-cols-[1fr_7rem_2.5rem] gap-2">
          <Input aria-label={`${title} ${i + 1} name`} value={x.n} onChange={(e) => setL(l.map((y, j) => (j === i ? { ...y, n: e.target.value } : y)))} />
          <Input aria-label={`${title} ${i + 1} amount in rupees`} type="number" min={0} step="any" value={x.a} onChange={(e) => setL(l.map((y, j) => (j === i ? { ...y, a: e.target.value } : y)))} />
          <Button variant="ghost" size="icon" aria-label={`Remove ${x.n || "line"}`} onClick={() => setL(l.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => setL([...l, { n: "", a: "0" }])}><Plus />Add line</Button>
    </div>
  );
  async function pdf() {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const doc = new jsPDF();
    const y0 = await brandHeader(doc, "Business summary", new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }));
    const right = { 1: { halign: "right" as const, cellWidth: 50 } };
    autoTable(doc, { ...tableStyle, startY: y0, columnStyles: right, head: [["Revenue", "Amount"]], body: rev.map((x) => [x.n, pdfRs(num(x.a))]), foot: [["Total revenue", { content: pdfRs(R), styles: { halign: "right" } }]] });
    autoTable(doc, { ...tableStyle, columnStyles: right, head: [["Expense", "Amount"]], body: exp.map((x) => [x.n, pdfRs(num(x.a))]), foot: [["Total expenses", { content: pdfRs(E), styles: { halign: "right" } }]] });
    const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
    doc.setFillColor(...(net >= 0 ? TEAL : ([185, 28, 28] as [number, number, number]))).roundedRect(14, y, 182, 18, 2, 2, "F");
    doc.setTextColor(255).setFont("helvetica", "bold").setFontSize(12).text(`Net ${net >= 0 ? "profit" : "loss"}: ${pdfRs(Math.abs(net))}`, 20, y + 11.5);
    doc.setFont("helvetica", "normal").setFontSize(10).text(`Margin ${R ? ((net / R) * 100).toFixed(1) : 0}%`, 190, y + 11.5, { align: "right" });
    stamp(doc, 182, Math.min(Math.max(y + 40, 230), 258));
    finish(doc);
    doc.save("business-summary.pdf");
  }
  return (
    <Card id="expenses" className="scroll-mt-28 p-6">
      <h2 className="font-sans text-xl font-semibold">Business expense calculator</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">{list("Revenue", rev, setRev)}{list("Expenses", exp, setExp)}</div>
      <div className="mt-5 grid grid-cols-3 gap-3" aria-live="polite">
        {[["Total revenue", rs(R)], ["Total expenses", rs(E)], [net >= 0 ? "Net profit" : "Net loss", rs(Math.abs(net))]].map(([k, x]) => <div key={k} className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">{k}</p><p className={`text-xl font-semibold ${net < 0 && k === "Net loss" ? "text-destructive" : ""}`}>{x}</p></div>)}
      </div>
      <p className="mt-3 font-mono text-xs text-muted-foreground">Net = {rs(R)} − {rs(E)} = {rs(net)} · Margin = net ÷ revenue × 100 = {R ? ((net / R) * 100).toFixed(1) : 0}%</p>
      <div className="mt-4 flex gap-2"><Button onClick={pdf}><Download />Download summary PDF</Button><Button variant="outline" onClick={() => window.print()}>Print</Button></div>
    </Card>
  );
}
