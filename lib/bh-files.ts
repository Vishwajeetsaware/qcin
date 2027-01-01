// Server-only: builds the paid Business Helper files on demand (original QCIN templates, generated with xlsx-js-style for colours).
import * as XLSX from "xlsx-js-style";
import { PLAN, PROPOSAL } from "@/lib/starter-templates";

type Cell = string | number | { f: string };
type Look = { title?: number[]; head?: number[]; total?: number[]; labels?: boolean };
const NAVY = "0F203F", TEAL = "0D9488", TINT = "F0F9F8", LINE = "E2E8F0", GOLD = "C9A227";
const thin = { style: "thin", color: { rgb: LINE } };
const box = { top: thin, bottom: thin, left: thin, right: thin };
const sheet = (rows: Cell[][], widths: number[], look: Look = {}) => {
  const ws = XLSX.utils.aoa_to_sheet(rows.map((r) => r.map((c) => (typeof c === "object" ? null : c))));
  rows.forEach((r, y) => r.forEach((c, x) => { if (typeof c === "object") ws[XLSX.utils.encode_cell({ r: y, c: x })] = { t: "n", f: c.f }; }));
  ws["!cols"] = widths.map((wch) => ({ wch }));
  // Navy + teal styling: title band, navy header rows, tinted totals, bordered body
  rows.forEach((r, y) => widths.forEach((_, x) => {
    const ref = XLSX.utils.encode_cell({ r: y, c: x });
    const cell = (ws[ref] ??= { t: "s", v: "" });
    const font = { name: "Calibri", sz: 10, color: { rgb: "1E293B" } };
    if (look.title?.includes(y)) cell.s = { font: { ...font, sz: 18, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: NAVY } }, alignment: { vertical: "center" } };
    else if (look.head?.includes(y)) cell.s = { font: { ...font, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: NAVY } }, border: box, alignment: { horizontal: x ? "center" : "left", vertical: "center", wrapText: true } };
    else if (look.total?.includes(y)) cell.s = { font: { ...font, bold: true, color: { rgb: NAVY } }, fill: { fgColor: { rgb: TINT } }, border: { ...box, top: { style: "medium", color: { rgb: TEAL } } }, numFmt: "#,##0.00" };
    else if (r.length > 1 || cell.v !== "") cell.s = { font: look.labels && x === 0 && typeof r[0] === "string" ? { ...font, bold: true, color: { rgb: NAVY } } : font, border: r.length > 1 ? box : undefined, numFmt: typeof r[x] === "object" ? "#,##0.00" : undefined, alignment: { wrapText: x > 0 } };
  }));
  ws["!rows"] = rows.map((_, y) => (look.title?.includes(y) ? { hpt: 32 } : look.head?.includes(y) ? { hpt: 22 } : { hpt: 18 }));
  ws["!merges"] = (look.title ?? []).map((y) => ({ s: { r: y, c: 0 }, e: { r: y, c: widths.length - 1 } }));
  return ws;
};
const book = (sheets: [string, XLSX.WorkSheet][]) => {
  const wb = XLSX.utils.book_new();
  sheets.forEach(([n, s]) => XLSX.utils.book_append_sheet(wb, s, n));
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
};

// Branded cover (first sheet / top of text files). Higher-priced items get a higher edition and richer cover.
type Edition = "Essential" | "Professional" | "Premium";
const RULE = "━".repeat(48);
const coverLines = (title: string, edition: Edition, contents: string[]) => [
  "QCIN  ·  BUSINESS HELPER", RULE, title.toUpperCase(), `${edition} Edition${edition === "Premium" ? "  ★★★" : edition === "Professional" ? "  ★★" : "  ★"}`, "",
  "◉ QCIN VERIFIED TEMPLATE", "",
  "CONTENTS", ...contents.map((c, i) => `  ${String(i + 1).padStart(2, "0")}   ${c}`), "",
  ...(edition === "Essential" ? [] : ["HOW TO USE", "  Replace the placeholders with your details (spreadsheet totals update automatically).", "  Keep a blank copy and save a separate copy for each client or period.", ""]),
  ...(edition === "Premium" ? ["WHAT MAKES THIS PREMIUM", "  Complete set: documents, tracking and planning in one consistent format.", "  Ready to send to clients, banks and partners.", ""] : []),
  RULE, `© ${new Date().getFullYear()} QCIN  ·  Licensed for use in your own business  ·  Generated with QCIN Business Helper`,
];
const coverSheet = (title: string, edition: Edition, contents: string[]) => {
  const lines = coverLines(title, edition, contents);
  const ws = sheet(lines.map((l) => ["", l, ""]), [4, 92, 4]);
  // Higher editions get a richer cover: Essential = teal accents, Professional = navy band, Premium = navy + gold
  const accent = edition === "Premium" ? GOLD : TEAL;
  const bg = edition === "Essential" ? "FFFFFF" : NAVY, fg = edition === "Essential" ? NAVY : "FFFFFF";
  lines.forEach((l, y) => [0, 1, 2].forEach((x) => {
    const c = ws[XLSX.utils.encode_cell({ r: y, c: x })];
    const big = y === 0 ? 20 : y === 2 ? 16 : y === 3 ? 12 : 10;
    const strong = y <= 3 || l.startsWith("◉") || /^[A-Z ]+$/.test(l.trim()) && l.trim().length > 3;
    c.s = {
      fill: { fgColor: { rgb: y === 0 || y === lines.length - 1 ? NAVY : l.startsWith("◉") ? accent : bg } },
      font: { name: "Calibri", sz: big, bold: strong, italic: y === lines.length - 1, color: { rgb: y === 0 || y === lines.length - 1 || l.startsWith("◉") ? "FFFFFF" : l === lines[1] || y === 3 || /^[A-Z ]+$/.test(l.trim()) && y > 3 ? accent : fg } },
      alignment: { vertical: "center" },
      border: x === 0 ? { left: { style: "thick", color: { rgb: accent } } } : x === 2 ? { right: { style: "thick", color: { rgb: accent } } } : undefined,
    };
  }));
  ws["!rows"] = lines.map((_, y) => ({ hpt: y === 0 ? 40 : y === 2 ? 30 : y === lines.length - 1 ? 24 : 18 }));
  ws["!merges"] = [];
  return ws;
};
const textCover = (title: string, edition: Edition, contents: string[]) => coverLines(title, edition, contents).join("\n") + "\n\n\n";

function invoiceBook(premium = false) {
  const doc = (title: string, extra: Cell[][]) => {
    const items: Cell[][] = Array.from({ length: 10 }, (_, i) => [i + 1, "", 0, 0, { f: `C${i + 13}*D${i + 13}` }]);
    return sheet([
      [title], ["Your business name", ""], ["Address", ""], ["Phone / email", ""], ["GSTIN (if registered)", ""], [],
      ["Bill to", ""], ["Address", ""], [`${title} no.`, ""], ["Date", ""], ...extra.slice(0, 1),
      ["#", "Description", "Qty", "Rate (₹)", "Amount (₹)"],
      ...items,
      ["", "", "", "Total (₹)", { f: "SUM(E13:E22)" }], [], ...extra.slice(1),
      ["Note: this is a general template. A GST tax invoice must show the details required under GST rules (HSN/SAC, tax rates and amounts, place of supply, etc.)."],
    ], [6, 40, 8, 12, 14], { title: [0], head: [11], total: [22], labels: true });
  };
  return book([
    ["Cover", coverSheet("Invoice & quotation templates", premium ? "Premium" : "Essential", ["Invoice", "Quotation"])],
    ["Invoice", doc("INVOICE", [["Due date", ""], ["Payment details", "UPI / bank transfer"]])],
    ["Quotation", doc("QUOTATION", [["Valid until", ""], ["Terms", "Prices valid for 15 days. Delivery after confirmation."]])],
  ]);
}

function trackerBook(premium = false) {
  const months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
  const col = (i: number) => XLSX.utils.encode_col(i + 1);
  const cats = ["Raw material / stock", "Rent", "Salaries & wages", "Electricity & utilities", "Transport", "Marketing", "Software & phone", "Other"];
  const expenses: Cell[][] = [["Category", ...months, "Year total"], ...cats.map((c, r) => [c, ...months.map(() => 0), { f: `SUM(B${r + 2}:M${r + 2})` }] as Cell[]),
    ["Total expenses", ...months.map((_, i) => ({ f: `SUM(${col(i)}2:${col(i)}${cats.length + 1})` })), { f: `SUM(B${cats.length + 2}:M${cats.length + 2})` }]];
  const profit: Cell[][] = [["", ...months, "Year"],
    ["Revenue (₹)", ...months.map(() => 0), { f: "SUM(B2:M2)" }],
    ["Expenses (₹)", ...months.map((_, i) => ({ f: `Expenses!${col(i)}${cats.length + 2}` })), { f: "SUM(B3:M3)" }],
    ["Profit (₹)", ...months.map((_, i) => ({ f: `${col(i)}2-${col(i)}3` })), { f: "N2-N3" }],
    ["Margin %", ...months.map((_, i) => ({ f: `IF(${col(i)}2=0,0,${col(i)}4/${col(i)}2*100)` })), { f: "IF(N2=0,0,N4/N2*100)" }]];
  const pricing: Cell[][] = [["Product / service", "Cost per unit (₹)", "Overhead per unit (₹)", "Target margin %", "Selling price (₹)", "Profit per unit (₹)"],
    ...Array.from({ length: 10 }, (_, i) => ["", 0, 0, 30, { f: `ROUND((B${i + 2}+C${i + 2})/(1-D${i + 2}/100),2)` }, { f: `E${i + 2}-B${i + 2}-C${i + 2}` }] as Cell[])];
  return book([["Cover", coverSheet("Expense & profit tracker", premium ? "Premium" : "Professional", ["Expenses — 12-month tracker", "Profit — monthly profit & margin", "Pricing — cost to selling price"])], ["Expenses", sheet(expenses, [24, ...months.map(() => 9), 12], { head: [0], total: [cats.length + 1], labels: true })], ["Profit", sheet(profit, [14, ...months.map(() => 9), 12], { head: [0], total: [3], labels: true })], ["Pricing", sheet(pricing, [28, 16, 18, 14, 16, 16], { head: [0], labels: true })]]);
}

const TYPES: Record<string, string> = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", txt: "text/plain; charset=utf-8" };

// premium: bought as part of the starter bundle → gold Premium Edition covers
export function buildFile(name: string, premium = false): { body: Buffer; type: string } | null {
  const body = name === "invoice-quotation-templates.xlsx" ? invoiceBook(premium)
    : name === "expense-profit-tracker.xlsx" ? trackerBook(premium)
    : name === "business-plan-outline.txt" ? Buffer.from(textCover("Business plan outline", "Premium", ["Business plan outline"]) + PLAN)
    : name === "client-proposal-template.txt" ? Buffer.from(textCover("Client proposal template", "Premium", ["Client proposal template"]) + PROPOSAL) : null;
  return body && { body, type: TYPES[name.split(".").pop()!] };
}
