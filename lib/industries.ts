export type Industry = {
  slug: string; name: string; keyword: string; keywords: string[]; title: string; description: string; h1: string; intro: string;
  challenges: [string, string][]; fit: [string, string][]; limits: string[]; solutions: string[]; faq: [string, string][];
};

export const INDUSTRIES: Industry[] = [
  {
    slug: "automotive", name: "Automotive", keyword: "automotive quality management software",
    keywords: ["IATF 16949 software", "automotive supplier quality software", "automotive QMS", "layered process audit software"],
    title: "Automotive Quality Management Software | IATF 16949", h1: "Quality management software for automotive suppliers",
    description: "Automotive quality management software for IATF 16949 environments: SPC, layered process audits, 8D, lot traceability, gauge control and customer complaints.",
    intro: "Tier suppliers live with tight PPM targets, customer 8D requests and frequent audits. QCIN brings the shop-floor data and corrective action records those demands depend on into one place.",
    challenges: [
      ["PPM targets and customer scorecards", "OEM customers measure every delivery, so drifting processes quickly become escalations."],
      ["8D on a deadline", "Customer complaints require containment within hours and a documented 8D within days."],
      ["Layered process audits", "LPAs must be performed frequently across shifts and their findings followed up."],
    ],
    fit: [
      ["SPC & capability", "X-bar/R charts and Cpk/Ppk from inspection measurements on critical characteristics."],
      ["8D & CAPA", "5-Why, fishbone, effectiveness checks and a printable 8D report per NCR."],
      ["Layered process audits", "A ready-made LPA checklist covering work instructions, first-piece, gauges and control-plan checks."],
      ["Gauge control", "Only in-calibration gauges can be selected or scanned during measurement steps."],
      ["Lot traceability & containment", "Hold a suspect lot and all downstream lots, and see which customers received them."],
      ["Customer complaints & portal", "SLA tracking, RMAs, warranty claims and 8D progress visible to the customer."],
    ],
    limits: [
      "PPAP, APQP, PFMEA and control plan documents are not built-in modules; they can be stored and version-controlled in Document Control.",
      "MSA / gauge R&R studies are not calculated in QCIN.",
      "QCIN is not certified or endorsed by IATF; using it does not by itself make you IATF 16949 compliant.",
    ],
    solutions: ["spc-software", "capa-software", "lot-traceability-software", "manufacturing-customer-complaint-software", "supplier-quality-management-software"],
    faq: [
      ["Is QCIN IATF 16949 software?", "QCIN supports many processes IATF 16949 expects — SPC, layered process audits, 8D/CAPA, calibration, traceability and supplier management — but it is not certified by IATF and does not include PPAP or APQP modules."],
      ["Can I send 8D reports to my OEM customer?", "Yes. Each NCR produces a printable 8D report, and complaint-linked 8Ds can be followed by the customer in the QCIN portal."],
      ["Does QCIN support layered process audits?", "Yes, there is a ready-made LPA checklist you can edit, schedule and record findings against."],
      ["Can QCIN help with containment for a customer escape?", "Yes. You can place a lot and every downstream lot on hold in one action and see which customers received affected product."],
    ],
  },
  {
    slug: "aerospace", name: "Aerospace", keyword: "aerospace quality management software",
    keywords: ["AS9100 quality software", "aerospace QMS software", "aerospace traceability software", "aerospace nonconformance software"],
    title: "Aerospace Quality Management Software | AS9100", h1: "Quality management software for aerospace manufacturers",
    description: "Aerospace quality management software for AS9100 environments: serial and lot traceability, nonconformance control, calibration, audits and competency records.",
    intro: "Aerospace work demands traceability of every part and material, rigorous nonconformance control and proof that people and gauges were qualified. QCIN keeps those records connected.",
    challenges: [
      ["Full traceability", "Every serialised part must be traceable to its material lots, inspections and deliveries."],
      ["Nonconforming product control", "Suspect material must be identified, segregated and dispositioned with a record."],
      ["Qualified people and equipment", "Auditors check that inspectors were trained and gauges calibrated on the day of work."],
    ],
    fit: [
      ["Serial & lot genealogy", "Forward and backward trace up to 15 levels, including supplier lots and shipments."],
      ["NCR & disposition", "Use-as-is, rework, repair, scrap and return-to-supplier decisions with cost and evidence."],
      ["Calibration", "Gauge register with due dates and certificates; out-of-calibration gauges are blocked from use."],
      ["Training & competency", "Skill matrix with training records and certificate expiry."],
      ["Document control", "Versioned procedures and work instructions with approval and acknowledgment."],
      ["Supplier quality", "CoA review, incoming inspection and supplier scorecards."],
    ],
    limits: [
      "AS9102 first article inspection (FAI) forms are not built-in.",
      "Configuration management, ITAR/export-control features and customer-specific source inspection workflows are not included.",
      "QCIN is not certified by any aerospace standards body; AS9100 certification depends on your organisation's QMS.",
    ],
    solutions: ["lot-traceability-software", "non-conformance-management", "iso-9001-quality-software", "supplier-quality-management-software"],
    faq: [
      ["Is QCIN AS9100 software?", "QCIN supports processes AS9100 builds on — traceability, nonconformance control, calibration, competence, document control and audits — but it is not AS9100 certified and has no built-in AS9102 FAI forms."],
      ["Can QCIN trace serial numbers?", "Yes, lots, batches, serials and materials are supported, and the genealogy shows which inspections, NCRs and complaints relate to each."],
      ["Can QCIN prevent use of uncalibrated equipment?", "During inspections, measurement steps only accept gauges that are in calibration."],
      ["Where do we keep first article inspection records?", "FAI forms are not a QCIN module; completed FAI reports can be stored and version-controlled in Document Control."],
    ],
  },
  {
    slug: "medical-devices", name: "Medical devices", keyword: "medical device QMS software",
    keywords: ["medical device quality management software", "ISO 13485 quality software", "medical device CAPA software", "device complaint handling software"],
    title: "Medical Device QMS Software for Manufacturers", h1: "Quality management software for medical device manufacturers",
    description: "Medical device QMS software: CAPA, complaint handling, lot traceability, document control, training and calibration — with clear limits on validation.",
    intro: "Medical device manufacturers need disciplined CAPA, complaint handling and traceability. QCIN connects these processes, while being transparent about what a regulated QMS still needs beyond it.",
    challenges: [
      ["CAPA under scrutiny", "Regulators and notified bodies examine whether CAPAs address root causes and are verified effective."],
      ["Complaint handling", "Every complaint must be recorded, investigated and linked to affected product."],
      ["Lot-level traceability", "Manufacturers must quickly identify every lot built from a suspect component."],
    ],
    fit: [
      ["CAPA with effectiveness checks", "Root cause tools and an optional gate requiring effectiveness verification before closure."],
      ["Complaint handling", "Complaints linked to lots and serials, with RMAs, attachments and customer communication."],
      ["Lot traceability", "Backward and forward genealogy with downstream hold for containment."],
      ["Document control", "Approval workflow, version history and per-revision acknowledgment by staff."],
      ["Training records", "Competency matrix with training records and expiry tracking."],
      ["Calibration", "Gauge register with due dates, certificates and blocked use when overdue."],
    ],
    limits: [
      "QCIN is not validated for FDA 21 CFR Part 11; its on-screen signatures are not Part 11-compliant electronic signatures.",
      "UDI management, design controls / design history files and regulatory adverse-event reporting are not included.",
      "QCIN is not certified to ISO 13485; computer software validation for your intended use remains your responsibility.",
    ],
    solutions: ["capa-software", "manufacturing-customer-complaint-software", "lot-traceability-software", "quality-management-system-manufacturing"],
    faq: [
      ["Is QCIN validated for FDA 21 CFR Part 11?", "No. QCIN is not Part 11 validated. If your processes require Part 11-compliant electronic records and signatures, QCIN should not be your system of record for them."],
      ["Can QCIN support an ISO 13485 QMS?", "QCIN covers processes such as CAPA, complaint handling, document control, training, calibration and traceability, but it is not ISO 13485 certified and you must validate it for your intended use."],
      ["Does QCIN manage UDI?", "No, UDI assignment and database submission are not part of QCIN."],
      ["Can complaints trigger CAPA?", "Yes. A complaint can raise a linked NCR/CAPA so the investigation keeps the lot and customer context."],
    ],
  },
  {
    slug: "electronics", name: "Electronics", keyword: "electronics quality management software",
    keywords: ["electronics manufacturing quality software", "PCB assembly quality software", "EMS quality management", "electronics traceability software"],
    title: "Electronics Quality Management Software", h1: "Quality management software for electronics manufacturers",
    description: "Electronics quality management software for EMS and OEMs: serial traceability, incoming inspection, defect Pareto, NCR/CAPA, RMAs and supplier scorecards.",
    intro: "Electronics manufacturers juggle thousands of components, short product lifecycles and serial-level returns. QCIN links incoming inspection, defects, returns and suppliers in one record.",
    challenges: [
      ["Component supplier quality", "Defective or non-conforming components must be caught at receiving and traced to supplier lots."],
      ["Defect concentration", "Teams need to know which defects drive the most rework across boards and lines."],
      ["Serial-level returns", "Field returns must be tied back to the exact build lot and its inspection history."],
    ],
    fit: [
      ["Incoming inspection", "Receiving inspections linked to supplier lots, plus CoA review."],
      ["Defect Pareto", "Pareto charts rank defect codes so rework effort is focused."],
      ["Serial traceability", "Serials and lots linked to materials, inspections and shipments."],
      ["RMA & warranty", "Returns with disposition and warranty claim values linked to complaints."],
      ["Supplier scorecards", "A–D grades from acceptance rate, NCRs and CoA performance."],
      ["Barcode scanning", "Scan lot, serial and gauge labels with the device camera."],
    ],
    limits: [
      "QCIN does not connect directly to AOI, ICT or SMT machines; results are captured through inspections.",
      "IPC-A-610 workmanship criteria are not built in — you define your own checklists and defect codes.",
      "QCIN is not a component-obsolescence or compliance-declaration (RoHS/REACH) management tool.",
    ],
    solutions: ["supplier-quality-management-software", "lot-traceability-software", "digital-quality-inspection-app", "manufacturing-customer-complaint-software"],
    faq: [
      ["Can QCIN import results from AOI or test equipment?", "Not directly. QCIN captures results through its inspection checklists; machine integrations are not currently available."],
      ["Does QCIN support serial-number traceability for boards?", "Yes. Serials and lots can be linked to their material lots, inspections, NCRs, complaints and shipments."],
      ["Can we inspect incoming components in QCIN?", "Yes, with receiving inspection checklists linked to supplier lots, plus CoA upload and review."],
      ["Does QCIN include IPC-A-610 checklists?", "No. You can build your own workmanship checklists and defect codes in the template builder."],
    ],
  },
];
