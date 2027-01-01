"use client";
import { FileDown, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Report } from "@/lib/reports";

const file = (r: Report, ext: string) => `${r.title.replace(/\W+/g, "-").toLowerCase()}-${new Date().toISOString().slice(0, 10)}.${ext}`;

export function ReportView({ report, company, period }: { report: Report; company: string; period: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const matrix = () => report.rows.map((r) => report.columns.map((c) => r[c.key] ?? ""));

  const excel = async () => {
    setBusy("xlsx");
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.aoa_to_sheet([report.columns.map((c) => c.label), ...matrix()]);
    ws["!cols"] = report.columns.map((c) => ({ wch: Math.min(40, Math.max(c.label.length, ...report.rows.map((r) => String(r[c.key] ?? "").length)) + 2) }));
    const info = XLSX.utils.aoa_to_sheet([[report.title], [company], [period], [], ...report.summary]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    XLSX.utils.book_append_sheet(wb, info, "Summary");
    XLSX.writeFile(wb, file(report, "xlsx"));
    setBusy(null);
  };

  const pdf = async () => {
    setBusy("pdf");
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const doc = new jsPDF({ orientation: report.columns.length > 7 ? "landscape" : "portrait", unit: "pt" });
    doc.setFontSize(18).setTextColor(11, 21, 48).text(report.title, 40, 48);
    doc.setFontSize(10).setTextColor(91, 107, 134).text(`${company} · ${period} · generated ${new Date().toLocaleString()}`, 40, 66);
    doc.text(report.summary.map(([l, v]) => `${l}: ${v}`).join("    "), 40, 84);
    autoTable(doc, {
      startY: 100, head: [report.columns.map((c) => c.label)], body: matrix().map((r) => r.map(String)),
      styles: { fontSize: 8, cellPadding: 4 }, headStyles: { fillColor: [13, 148, 136] }, alternateRowStyles: { fillColor: [246, 248, 251] },
      didDrawPage: () => void doc.setFontSize(8).text(`QCIN · ${report.title} · page ${doc.getNumberOfPages()}`, 40, doc.internal.pageSize.getHeight() - 20),
    });
    doc.save(file(report, "pdf"));
    setBusy(null);
  };

  const csv = () => {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const text = [report.columns.map((c) => esc(c.label)).join(","), ...matrix().map((r) => r.map(esc).join(","))].join("\n");
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" })), download: file(report, "csv") });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <dl className="mr-auto flex flex-wrap gap-6">
          {report.summary.map(([l, v]) => <div key={l}><dt className="text-xs text-muted-foreground">{l}</dt><dd className="text-xl font-semibold tabular-nums">{v}</dd></div>)}
        </dl>
        <Button variant="outline" disabled={!report.rows.length || !!busy} onClick={excel}>{busy === "xlsx" ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />}Excel</Button>
        <Button variant="outline" disabled={!report.rows.length || !!busy} onClick={pdf}>{busy === "pdf" ? <Loader2 className="animate-spin" /> : <FileText />}PDF</Button>
        <Button variant="ghost" disabled={!report.rows.length} onClick={csv}><FileDown />CSV</Button>
      </div>
      <Card className="overflow-x-auto p-0">
        {report.rows.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">No data in this period. Try a wider date range.</p> : (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background/90 text-left text-xs text-muted-foreground backdrop-blur">
              <tr>{report.columns.map((c) => <th key={c.key} className="whitespace-nowrap border-b px-3 py-2.5 font-medium">{c.label}</th>)}</tr>
            </thead>
            <tbody className="divide-y">
              {report.rows.slice(0, 500).map((r, i) => (
                <tr key={i} className="transition hover:bg-muted/40">
                  {report.columns.map((c) => <td key={c.key} className="max-w-72 truncate whitespace-nowrap px-3 py-2 tabular-nums">{r[c.key] ?? "—"}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {report.rows.length > 500 && <p className="border-t px-3 py-2 text-xs text-muted-foreground">Showing 500 of {report.rows.length.toLocaleString()} rows — exports include everything.</p>}
      </Card>
    </div>
  );
}
