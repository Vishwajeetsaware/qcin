// Shared QCIN branding for Business Helper PDFs (client-side jsPDF): header, border, verified stamp, footer.
import type { jsPDF } from "jspdf";

export const NAVY: [number, number, number] = [15, 32, 63];
export const TEAL: [number, number, number] = [13, 148, 136];
export const MUTED: [number, number, number] = [100, 116, 139];
export const TINT: [number, number, number] = [240, 249, 248];

let logo: Promise<string | null> | undefined;
const loadLogo = () => (logo ??= fetch("/logo-64.png").then((r) => r.blob()).then((b) => new Promise<string>((ok) => {
  const f = new FileReader(); f.onload = () => ok(f.result as string); f.readAsDataURL(b);
})).catch(() => null));

// Navy header band with logo, brand and document title; returns the y where content can start
export async function brandHeader(doc: jsPDF, title: string, subtitle?: string) {
  const img = await loadLogo();
  doc.setFillColor(...NAVY).rect(6, 6, 198, 30, "F");
  doc.setFillColor(...TEAL).rect(6, 36, 198, 1.2, "F");
  if (img) doc.addImage(img, "PNG", 13, 12, 18, 18);
  doc.setTextColor(255).setFont("helvetica", "bold").setFontSize(16).text("QCIN", img ? 35 : 13, 21);
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(153, 246, 228).text("BUSINESS HELPER", img ? 35 : 13, 27);
  doc.setTextColor(255).setFont("helvetica", "bold").setFontSize(20).text(title.toUpperCase(), 196, 21, { align: "right" });
  if (subtitle) doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(203, 213, 225).text(subtitle, 196, 28, { align: "right" });
  doc.setTextColor(30).setFont("helvetica", "normal");
  return 48;
}

// Small uppercase teal label used above blocks of text
export const label = (doc: jsPDF, text: string, x: number, y: number) =>
  doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(...TEAL).text(text.toUpperCase(), x, y, { charSpace: 0.4 });

// Round "QCIN VERIFIED" stamp
export function stamp(doc: jsPDF, cx: number, cy: number) {
  doc.setDrawColor(...TEAL).setLineWidth(0.8).circle(cx, cy, 12, "S");
  doc.setLineWidth(0.3).circle(cx, cy, 10, "S");
  doc.setTextColor(...TEAL).setFont("helvetica", "bold").setFontSize(9).text("QCIN", cx, cy - 0.5, { align: "center" });
  doc.setFontSize(5.5).text("VERIFIED", cx, cy + 3.5, { align: "center", charSpace: 0.3 });
  doc.setFontSize(4.5).text("*  *  *", cx, cy - 5, { align: "center" });
}

// Thin border + footer on every page (call once, just before save)
export function finish(doc: jsPDF) {
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p);
    doc.setDrawColor(...NAVY).setLineWidth(0.4).rect(6, 6, 198, 285, "S");
    doc.setDrawColor(...TEAL).setLineWidth(0.15).rect(7.5, 7.5, 195, 282, "S");
    doc.setDrawColor(226, 232, 240).setLineWidth(0.2).line(14, 280, 196, 280);
    doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...MUTED);
    doc.text("Generated with QCIN Business Helper", 14, 285);
    doc.text(`Page ${p} of ${n}`, 196, 285, { align: "right" });
  }
}

// Shared jspdf-autotable styling
export const tableStyle = {
  theme: "plain" as const,
  margin: { left: 14, right: 14, top: 18, bottom: 22 },
  styles: { font: "helvetica", fontSize: 9.5, cellPadding: 3, textColor: 30, lineColor: [226, 232, 240] as [number, number, number], lineWidth: { bottom: 0.2 } },
  headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold" as const, fontSize: 9 },
  alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
  footStyles: { fillColor: TINT, textColor: NAVY, fontStyle: "bold" as const, fontSize: 10.5 },
};
