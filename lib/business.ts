import { CONTACT_EMAIL, CONTACT_LOCATION, CONTACT_SMS } from "@/lib/utils";

// Legal/contact details shown on policy pages. Nothing here is invented: unset values render as a visible
// placeholder so they are easy to spot before payment-provider review. Set them in Vercel → Environment Variables.
const v = (x: string | undefined, label: string) => x?.trim() || `[${label} — to be added]`;

export const BUSINESS = {
  brand: "QCIN",
  legalName: v(process.env.NEXT_PUBLIC_BUSINESS_LEGAL_NAME, "Registered business name"),
  address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS?.trim() || CONTACT_LOCATION,
  phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE?.trim() || CONTACT_SMS,
  phoneNote: "SMS only — no calls",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || CONTACT_EMAIL,
  grievanceOfficer: v(process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER, "Grievance Officer name"),
  grievanceEmail: process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL?.trim() || process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || CONTACT_EMAIL,
  jurisdiction: v(process.env.NEXT_PUBLIC_BUSINESS_JURISDICTION, "City, State for jurisdiction"),
  supportHours: process.env.NEXT_PUBLIC_SUPPORT_HOURS?.trim() || "Monday–Friday, 10:00–18:00 IST (excluding public holidays)",
  policiesUpdated: "9 October 2026",
};

export const LEGAL_LINKS: [string, string][] = [
  ["About Us", "/about"],
  ["Pricing & Plans", "/pricing"],
  ["Contact & Support", "/contact"],
  ["Privacy Policy", "/privacy"],
  ["Terms of Service", "/terms"],
  ["Refund & Cancellation", "/refund-policy"],
  ["Service Delivery Policy", "/service-delivery"],
  ["Grievance Redressal", "/grievance-redressal"],
];
