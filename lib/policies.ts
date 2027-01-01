import { BUSINESS as B } from "@/lib/business";
import { LAUNCH_OFFER_LAST_DAY, TRIAL_DAYS, UPGRADE_LOCK_DAYS } from "@/lib/pricing";

export type Policy = { slug: string; title: string; description: string; intro: string; sections: { h: string; p?: string[]; list?: string[] }[] };

const contactLine = `${B.legalName}, ${B.address}. Email: ${B.email}. SMS: ${B.phone} (${B.phoneNote}).`;

export const POLICIES: Policy[] = [
  {
    slug: "privacy", title: "Privacy Policy",
    description: "How QCIN collects, uses, stores and protects personal data, the service providers involved, and how to exercise your rights.",
    intro: `This policy explains how ${B.brand} ("we", "us") handles personal data when you visit our website or use the QCIN application. It is written with the Digital Personal Data Protection Act, 2023 (India) in mind.`,
    sections: [
      { h: "Data we collect", list: [
        "Account data: name, work email address, company name and password (passwords are stored hashed by our authentication provider).",
        "Workspace data: quality records you or your colleagues enter — inspections, measurements, photos, NCRs, CAPAs, documents, supplier and customer records.",
        "Customer-portal data: contact details and messages submitted by your customers through the portal.",
        "Technical data: IP address, browser and device type, and server logs needed to operate and secure the service.",
        "Cookies and local storage: required for sign-in sessions, theme preference, offline inspections and the install-app prompt. Analytics cookies are used only if analytics is enabled, as described below.",
      ] },
      { h: "How we use data", list: [
        "To provide, secure and support the QCIN service and your workspace.",
        "To send service emails such as notifications, escalations and account messages.",
        "To understand aggregate website usage and improve the product (only if analytics is enabled).",
        "To meet legal obligations and resolve disputes.",
      ], p: ["We do not sell personal data and we do not use workspace data for advertising."] },
      { h: "Service providers", p: ["We use the following processors to run QCIN. They process data on our instructions:"], list: [
        "Supabase — database, authentication and file storage.",
        "Vercel — website and application hosting.",
        "Google — email delivery for notifications (Gmail SMTP) and, if enabled, Google Analytics for website usage statistics.",
        "Instamojo — payment processing, once online payments are enabled. We never receive or store full card details.",
      ] },
      { h: "Data ownership and retention", p: [
        "Your company owns the workspace data it enters. We keep it while your account is active. After an account is closed we delete or anonymise workspace data within 90 days unless a longer period is required by law; you can request an export before closure.",
      ] },
      { h: "Security", p: ["Data is encrypted in transit (HTTPS). Access is role-based and company data is isolated using database row-level security. No system is perfectly secure; we will notify affected users and authorities of a personal data breach as required by law."] },
      { h: "Your rights", p: [`You may request access to, correction of, or erasure of your personal data, withdraw consent where processing is based on consent, and nominate another person to exercise your rights. Write to ${B.email}. You may also contact our Grievance Officer (see the Grievance Redressal page) and, if unresolved, approach the Data Protection Board of India.`] },
      { h: "Children", p: ["QCIN is a business service and is not intended for anyone under 18."] },
      { h: "Changes and contact", p: ["We will post changes on this page and update the date below; material changes will be notified by email or in the app.", contactLine] },
    ],
  },
  {
    slug: "terms", title: "Terms of Service",
    description: "The terms that govern use of the QCIN website and quality management software, including accounts, plans, acceptable use and liability.",
    intro: `These terms form an agreement between ${B.legalName} ("${B.brand}", "we") and the organisation that creates a QCIN workspace ("Customer", "you"). By creating an account you confirm you are authorised to accept them on behalf of your organisation.`,
    sections: [
      { h: "The service", p: ["QCIN is cloud software for manufacturing quality management, provided over the internet as a subscription. Features available to you depend on your plan as described on the Pricing page."] },
      { h: "Accounts", list: [
        "You are responsible for the accuracy of account information and for all activity under your users' logins.",
        "Keep credentials confidential and tell us promptly about any unauthorised use.",
        "Company admins control who has access to the workspace and with which role.",
      ] },
      { h: "Plans, trial and launch offer", list: [
        `Every new company starts on the Starter plan with a ${TRIAL_DAYS}-day free trial. Upgrades to Professional or Enterprise are available after the first ${UPGRADE_LOCK_DAYS} days.`,
        `Website launch offer: companies that register on or before ${LAUNCH_OFFER_LAST_DAY} receive the Starter plan free of charge for their first 2 months. The offer applies once per company and has no cash value.`,
        "Paid plans are prepaid monthly or annually in Indian rupees at the prices shown on the Pricing page at the time of purchase. Applicable taxes are charged as required by law.",
        "Plans do not renew automatically. If a paid period ends without renewal, access may be limited to viewing and exporting data.",
      ] },
      { h: "Acceptable use", p: ["You must not:"], list: [
        "use QCIN for unlawful purposes or to store content you have no right to store;",
        "attempt to access other customers' data, probe or bypass security, or disrupt the service;",
        "resell or sublicense the service without our written agreement;",
        "reverse engineer the software except where the law allows.",
      ] },
      { h: "Your data", p: ["You retain all rights in data you enter. You grant us a limited licence to host and process it solely to provide the service, as described in our Privacy Policy. You are responsible for the lawfulness of data you upload, including personal data of your employees, suppliers and customers."] },
      { h: "Compliance responsibility", p: ["QCIN helps you run quality processes and keep records. Using QCIN does not by itself make you compliant with ISO 9001, IATF 16949, AS9100, ISO 13485, FDA regulations or any other standard; certification and compliance remain your responsibility."] },
      { h: "Availability and changes", p: ["We aim for high availability but do not guarantee uninterrupted service. We may perform maintenance and improve or change features; we will not materially reduce core functionality of a paid plan during a prepaid period."] },
      { h: "Liability", p: ["The service is provided \"as is\". To the extent permitted by law, we are not liable for indirect or consequential losses, and our total liability for any claim is limited to the fees you paid for the service in the 12 months before the claim."] },
      { h: "Termination", p: ["You may stop using QCIN at any time. We may suspend or terminate accounts that breach these terms, with notice where practicable. On termination you may request an export of your data within 30 days."] },
      { h: "Governing law", p: [`These terms are governed by the laws of India. Courts at ${B.jurisdiction} have exclusive jurisdiction.`] },
      { h: "Contact", p: [contactLine] },
    ],
  },
  {
    slug: "refund-policy", title: "Refund & Cancellation Policy",
    description: "QCIN refund and cancellation terms for the free trial, the launch offer, and monthly and annual subscription plans.",
    intro: "We want you to buy QCIN only after you are confident it fits. That is why every company gets a free trial before paying anything.",
    sections: [
      { h: "Free trial and launch offer", p: [`The ${TRIAL_DAYS}-day free trial and the launch-offer period are free. No payment details are required, so there is nothing to refund or cancel — simply stop using the service.`] },
      { h: "Cancelling a paid plan", list: [
        "Plans are prepaid and do not renew automatically, so no action is needed to avoid future charges.",
        `To cancel early, email ${B.email} from a company-admin account. Access continues until the end of the paid period.`,
      ] },
      { h: "Refunds", list: [
        "Monthly plans: fees for a month that has started are non-refundable.",
        "Annual plans: if you cancel within 14 days of payment, we refund the full amount. After 14 days, annual fees are non-refundable.",
        "Duplicate or erroneous charges are always refunded in full once verified.",
        "Approved refunds are issued to the original payment method within 7 business days of approval; the time for funds to appear depends on your bank or payment provider.",
      ] },
      { h: "How to request a refund", p: [`Email ${B.email} with your company name, payment reference and reason. We acknowledge requests within 2 business days.`] },
      { h: "Online payments", p: ["Online payment through Instamojo is being set up and is not yet active. Until then, paid plans are arranged directly with our team and invoiced; this policy applies to those payments as well."] },
    ],
  },
  {
    slug: "service-delivery", title: "Service Delivery Policy",
    description: "How QCIN, a cloud software service, is delivered: account access, plan activation timelines, support and no physical shipping.",
    intro: "QCIN is software delivered online. There are no physical goods and nothing is shipped.",
    sections: [
      { h: "Access", list: [
        "Your workspace is created as soon as you sign up and confirm your email address. You can use QCIN immediately in any modern browser.",
        "QCIN can also be installed to the home screen of Android and iOS devices or to a desktop as a web app (PWA). It is not distributed through app stores.",
      ] },
      { h: "Plan activation", list: [
        `Every new company starts on Starter with a ${TRIAL_DAYS}-day free trial (or 2 free months under the launch offer).`,
        "Paid plans and upgrades are activated within 1 business day of payment being confirmed.",
        "Enterprise onboarding timelines are agreed in writing.",
      ] },
      { h: "Support", p: [`Email support at ${B.email}, ${B.supportHours}. We aim to reply within 1 business day.`] },
      { h: "Service area", p: ["QCIN is available online to businesses. Billing is in Indian rupees."] },
    ],
  },
  {
    slug: "grievance-redressal", title: "Grievance Redressal",
    description: "How to raise a complaint or grievance about QCIN, including the Grievance Officer's contact details and response timelines.",
    intro: "If you have a complaint about our service, billing or the handling of your personal data, we want to resolve it quickly and fairly.",
    sections: [
      { h: "Step 1 — Support", p: [`Write to ${B.email} with your company name, a description of the issue and any reference numbers. Most issues are resolved at this stage.`] },
      { h: "Step 2 — Grievance Officer", p: [`If you are not satisfied, or your grievance concerns personal data, contact our Grievance Officer: ${B.grievanceOfficer}, ${B.grievanceEmail}, ${B.address}.`] },
      { h: "Timelines", list: [
        "Acknowledgement within 48 hours.",
        "Resolution, or a written explanation of the next steps, within 15 days of receipt.",
      ] },
      { h: "Escalation", p: ["If your grievance is still unresolved you may approach the appropriate authority, including the Data Protection Board of India for personal-data matters or the consumer forum where applicable."] },
    ],
  },
];
