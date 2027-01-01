// Business Helper catalogue — the ONE place to change products, services and prices (INR).
// The server always re-reads prices from here; amounts sent by the browser are never trusted.

export type Product = { id: string; name: string; price: number; summary: string; includes: string[]; files: string[] };
export type Service = { id: string; name: string; price: number; summary: string; deliverables: string[]; delivery: string; limits: string[] };

export const PRODUCTS: Product[] = [
  { id: "invoice-templates", name: "Invoice & quotation templates", price: 49,
    summary: "Editable Excel templates for invoices and quotations with automatic line totals.",
    includes: ["Invoice sheet with automatic amounts and total", "Quotation sheet with validity and terms", "Works in Excel, Google Sheets and LibreOffice"],
    files: ["invoice-quotation-templates.xlsx"] },
  { id: "expense-profit-sheet", name: "Business expense & profit spreadsheet", price: 99,
    summary: "Track monthly revenue and expenses by category and see profit and margin automatically.",
    includes: ["12-month expense tracker with category totals", "Monthly profit and margin with formulas", "Product pricing sheet (cost → selling price)"],
    files: ["expense-profit-tracker.xlsx"] },
  { id: "starter-bundle", name: "Business starter bundle", price: 199,
    summary: "Everything above plus an editable business-plan outline and client proposal template.",
    includes: ["Invoice & quotation templates", "Expense & profit spreadsheet", "Business-plan outline (editable)", "Client proposal template (editable)"],
    files: ["invoice-quotation-templates.xlsx", "expense-profit-tracker.xlsx", "business-plan-outline.txt", "client-proposal-template.txt"] },
];

export const SERVICES: Service[] = [
  { id: "digital-setup", name: "Digital setup assistance", price: 299,
    summary: "Help setting up your Google Business Profile, WhatsApp Business and a professional email signature.",
    deliverables: ["Google Business Profile set up or cleaned up", "WhatsApp Business profile with catalogue basics", "One 30-minute online session"],
    delivery: "Within 3 working days of payment verification", limits: ["You must have access to your own accounts; we never ask for passwords", "Google verification steps are controlled by Google"] },
  { id: "landing-page", name: "Basic landing page", price: 999,
    summary: "A single-page mobile-friendly website with your services, photos and contact buttons.",
    deliverables: ["One responsive page (up to 5 sections)", "Call and WhatsApp buttons, enquiry link", "One round of revisions"],
    delivery: "5–7 working days after we receive your content", limits: ["Domain name and hosting are charged separately at actual cost (or free hosting where suitable)", "Content and photos are supplied by you", "No online store or payment integration"] },
  { id: "business-website", name: "Professional small-business website", price: 2499,
    summary: "A multi-page website for a small business or professional practice.",
    deliverables: ["Up to 5 pages (Home, About, Services, Gallery, Contact)", "Basic on-page SEO set-up (titles, descriptions, sitemap)", "Two rounds of revisions"],
    delivery: "10–14 working days after we receive your content", limits: ["Domain and hosting charged separately", "Price is a starting price; extra pages or features are quoted before work starts", "No ranking guarantees"] },
];

export const findItem = (id: string) =>
  (PRODUCTS.find((p) => p.id === id) && { kind: "product" as const, item: PRODUCTS.find((p) => p.id === id)! }) ||
  (SERVICES.find((s) => s.id === id) && { kind: "service" as const, item: SERVICES.find((s) => s.id === id)! }) || null;

export const ORDER_STATUS: Record<string, string> = {
  pending_payment: "Awaiting payment", pending_verification: "Payment submitted — being verified", paid: "Paid & verified", rejected: "Payment not verified",
};
