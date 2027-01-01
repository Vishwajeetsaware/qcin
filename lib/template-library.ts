import type { Step } from "@/lib/inspection";

// Public, one-click inspection templates grouped into industry packs.
// Used by /templates (public library), the Launchpad "install industry pack" step and the template builder presets.
type S = Omit<Step, "id" | "required"> & { required?: boolean };
export type LibraryTemplate = { slug: string; industry: string; name: string; description: string; steps: S[] };

const m = (title: string, unit: string, lsl: number, target: number, usl: number): S => ({ title, type: "measure", characteristic: title, unit, lsl, target, usl });
const c = (title: string, instruction?: string): S => ({ title, type: "check", instruction });
const photo = (title: string): S => ({ title, type: "photo" });
const scan = (title: string): S => ({ title, type: "scan" });
const note = (title: string): S => ({ title, type: "text", required: false });

export const INDUSTRY_PACKS = [
  { id: "machining", name: "Machining & fabrication" },
  { id: "automotive", name: "Automotive components" },
  { id: "electronics", name: "Electronics assembly" },
  { id: "plastics", name: "Plastics & moulding" },
  { id: "food", name: "Food & packaging" },
  { id: "pharma", name: "Pharma & chemicals" },
] as const;

export const TEMPLATE_LIBRARY: LibraryTemplate[] = [
  { slug: "first-article-machined-part", industry: "machining", name: "First article inspection – machined part", description: "FAI at job start: critical dimensions, surface finish and visual checks before the batch runs.",
    steps: [scan("Scan job card / part number"), m("Outer diameter", "mm", 49.95, 50, 50.05), m("Bore diameter", "mm", 24.98, 25, 25.02), m("Overall length", "mm", 119.9, 120, 120.1), m("Surface roughness Ra", "µm", 0, 0.8, 1.6), c("No burrs, sharp edges or tool marks"), photo("Photo of part on fixture"), note("Remarks")] },
  { slug: "weld-visual-inspection", industry: "machining", name: "Weld visual inspection", description: "Visual weld check for fabrication shops based on common acceptance criteria.",
    steps: [scan("Scan assembly ID"), c("No cracks or porosity"), c("No undercut beyond limit"), c("Full fusion, no lack of penetration"), m("Fillet leg size", "mm", 5.5, 6, 7), c("Spatter removed"), photo("Photo of weld")] },
  { slug: "automotive-final-inspection", industry: "automotive", name: "Final inspection – automotive component", description: "End-of-line check with traceability label, critical characteristics and packaging.",
    steps: [scan("Scan part serial / traceability label"), c("Correct part number & revision on label"), m("Critical dimension (CC)", "mm", 9.95, 10, 10.05), c("No visual defects (dents, rust, scratches)", "Check under 1000 lux against boundary sample."), c("Poka-yoke verified at shift start"), c("Packed per packaging standard, correct quantity"), photo("Photo of packed box with label")] },
  { slug: "ppap-dock-audit", industry: "automotive", name: "Dock audit before dispatch", description: "Pre-dispatch audit to stop wrong part, wrong quantity and wrong label escapes.",
    steps: [scan("Scan dispatch label"), c("Part number matches customer schedule"), c("Quantity matches invoice"), c("Labels legible and correctly placed"), c("Packaging clean and undamaged"), photo("Photo of loaded pallet")] },
  { slug: "pcb-assembly-inspection", industry: "electronics", name: "PCB assembly visual inspection", description: "Post-reflow visual inspection for solder joints, polarity and component placement.",
    steps: [scan("Scan board serial"), c("No solder bridges or shorts"), c("Correct component polarity (diodes, ICs, electrolytics)"), c("No missing or tombstoned components"), c("No flux residue / contamination"), photo("Photo of board under magnifier")] },
  { slug: "injection-moulding-inprocess", industry: "plastics", name: "Injection moulding in-process check", description: "Hourly check for short shots, flash, weight and critical dimensions.",
    steps: [scan("Scan mould / cavity ID"), c("No short shot"), c("No flash or sink marks"), m("Part weight", "g", 24.5, 25, 25.5), m("Wall thickness", "mm", 1.9, 2, 2.1), c("Colour matches master sample"), photo("Photo of shot")] },
  { slug: "food-packaging-line-check", industry: "food", name: "Packaging line check", description: "Line clearance, seal integrity, date coding and weight checks for food packaging.",
    steps: [c("Line clearance done, no previous-batch material"), scan("Scan batch code"), c("Date / batch code printed correctly"), c("Seal integrity OK (no leaks)"), m("Net weight", "g", 495, 500, 510), c("Metal detector test passed (Fe, Non-Fe, SS)"), photo("Photo of coded pack")] },
  { slug: "incoming-raw-material", industry: "pharma", name: "Incoming raw material inspection", description: "Receipt check of supplier lot, CoA, labelling and container condition.",
    steps: [scan("Scan supplier lot label"), c("CoA received and matches specification"), c("Supplier is on approved vendor list"), c("Containers sealed, clean and undamaged"), c("Labels show name, lot, expiry"), photo("Photo of label & container"), note("Sampling remarks")] },
];

export const templatesFor = (industry: string) => TEMPLATE_LIBRARY.filter((t) => t.industry === industry);

/** Library template → editable checklist steps (fresh ids, required by default) */
export const toSteps = (t: LibraryTemplate): Step[] => t.steps.map((s) => ({ ...s, id: crypto.randomUUID(), required: s.required ?? true }));
