export type ArticleSection = { h: string; p?: string[]; list?: string[]; table?: { head: string[]; rows: string[][] } };
export type Article = { slug: string; title: string; description: string; keyword: string; published: string; readMinutes: number; summary: string; sections: ArticleSection[]; related: string[] };

const RAW: Omit<Article, "readMinutes">[] = [
  {
    slug: "manufacturing-quality-control-software-guide",
    keyword: "manufacturing quality control software",
    title: "Manufacturing Quality Control Software: Buyer's Guide",
    description: "What manufacturing quality control software should do, which modules matter first, how to evaluate vendors and how to roll it out without disrupting production.",
    published: "2026-10-08",
    summary: "Quality control software is only worth buying if it captures data at the point of inspection and connects that data to nonconformance, corrective action and traceability. Start with the module that removes your biggest manual bottleneck, then connect outward.",
    related: ["manufacturing-quality-control-software", "quality-management-system-manufacturing", "real-time-quality-dashboard-manufacturing"],
    sections: [
      {
        h: "What the software actually needs to do",
        p: [
          "Manufacturing quality control software replaces the paper travellers, clipboards and spreadsheets used to record inspections, control nonconforming product and prove that corrective actions worked. The value does not come from storing records digitally; it comes from connecting them. A failed measurement should be able to become a nonconformance report, that report should identify the affected lot, and the lot should point to the supplier material and the customers who received it.",
          "When those links exist, questions that normally take a quality engineer a day of digging through folders can be answered in minutes: which shipments contain parts from the suspect batch, how many times has this defect happened in the last quarter, and did the last corrective action actually reduce it.",
        ],
      },
      {
        h: "Core modules and what to look for",
        table: {
          head: ["Module", "Must have", "Red flag"],
          rows: [
            ["Inspection", "Configurable checklists, measurement limits, photos, works on tablets and with poor Wi-Fi", "Inspectors still fill paper and someone types it in later"],
            ["SPC", "Control charts and Cpk/Ppk calculated from the same inspection data", "Separate SPC tool that needs exports and re-imports"],
            ["NCR / CAPA", "Containment, disposition, root cause, action owners, effectiveness check", "CAPA can be closed without evidence"],
            ["Traceability", "Forward and backward lot genealogy, supplier lot linkage", "Lot numbers stored as free text with no relationships"],
            ["Supplier quality", "Incoming inspection, certificates, supplier NCRs, scorecards", "Supplier ratings entered by opinion rather than data"],
            ["Reporting", "Live KPIs filtered by plant, line, shift; export to Excel/PDF", "KPIs rebuilt manually every month"],
          ],
        },
      },
      {
        h: "How to evaluate vendors",
        list: [
          "Run a real inspection from your shop floor during the demo, not a scripted one. Bring a drawing with tolerances.",
          "Ask how a failed inspection becomes an NCR and how many clicks it takes.",
          "Ask to see a backward and forward trace for a lot with at least two levels of genealogy.",
          "Check how user roles work: an operator, an inspector and a quality manager should see different things.",
          "Confirm data export. You should be able to leave with your data in a standard format.",
          "Ask what happens when the network drops mid-inspection.",
          "Check pricing per user versus per plant and what happens when you add a second site.",
        ],
      },
      {
        h: "A rollout sequence that works",
        p: [
          "Trying to switch on every module at once is the most common reason quality software projects stall. A staged rollout keeps production running and builds trust with the people entering data.",
        ],
        list: [
          "Week 1: digitise the two or three highest-volume inspection checklists exactly as they exist on paper. Resist redesigning them yet.",
          "Week 2: route failed inspections into NCRs and agree who dispositions them and how fast.",
          "Weeks 3 to 4: add lots and link inspections to them, so every record has traceability context.",
          "Month 2: switch on SPC for the characteristics that matter to customers, and start CAPA for repeat defects.",
          "Month 3: bring in suppliers, documents, calibration and audits once the daily loop is stable.",
        ],
      },
      {
        h: "Calculating the business case honestly",
        p: [
          "Avoid vendor ROI calculators. Build your own from three numbers you can measure today: hours per week spent compiling quality data, cost of poor quality (scrap, rework, returns and concessions), and time to complete a traceability exercise. Illustrative example: if two engineers each spend 6 hours a week building reports and the loaded labour cost is 800 per hour in your currency, that is 9,600 per week of effort that live dashboards can largely remove. Any reduction in scrap is additional upside, but do not count it until you have measured it.",
        ],
      },
      {
        h: "Common mistakes",
        list: [
          "Buying a document system and expecting it to control product quality.",
          "Letting the software become a second place to record data while paper continues in parallel.",
          "Configuring hundreds of custom fields before anyone has used the basic workflow.",
          "Not involving inspectors and operators in checklist design.",
        ],
      },
      {
        h: "Where QCIN fits",
        p: [
          "QCIN was built around this connected loop: offline-capable digital inspections feed SPC charts, failed results open NCRs, CAPA includes 5-Why, fishbone and 8D reporting, and lot genealogy links supplier material to customer shipments. You can start with a free workspace and add modules as your rollout progresses.",
        ],
      },
    ],
  },
  {
    slug: "spc-in-manufacturing",
    keyword: "SPC in manufacturing",
    title: "SPC in Manufacturing: Control Charts and Cpk Explained",
    description: "A practical guide to statistical process control in manufacturing: X-bar and R charts, control limits vs specification limits, Cp, Cpk and a worked example.",
    published: "2026-10-08",
    summary: "SPC separates normal process variation from signals that need action. Use X-bar and R charts to monitor stability, and only calculate Cpk once the process is stable.",
    related: ["spc-software", "real-time-quality-dashboard-manufacturing", "digital-quality-inspection-app"],
    sections: [
      {
        h: "What SPC is for",
        p: [
          "Statistical process control is a way of listening to a process. Every process varies; SPC tells you whether today's variation is the normal background noise of the process (common cause) or a signal that something has changed (special cause), such as a worn tool, a new material lot or a different operator setup. Reacting to noise wastes time and often makes things worse. Ignoring signals produces scrap.",
        ],
      },
      {
        h: "Control limits are not specification limits",
        p: [
          "Specification limits come from the customer or the drawing: what the part must be. Control limits come from the process: what it is actually doing. A process can be in control and still produce out-of-specification parts if it is centred wrongly or too variable. It can also be out of control while every part is within specification, which is an early warning worth acting on.",
        ],
      },
      {
        h: "Building an X-bar and R chart",
        list: [
          "Choose a characteristic that matters to fit, function or the customer.",
          "Decide a rational subgroup: usually 3 to 5 consecutive parts taken together, so that variation within the subgroup is short-term only.",
          "Collect at least 20 to 25 subgroups before calculating limits.",
          "Calculate the average of each subgroup (X-bar) and its range (R).",
          "Calculate the grand average (X-double-bar) and the average range (R-bar).",
          "Control limits for X-bar: X-double-bar ± A2 × R-bar. Control limits for R: D3 × R-bar and D4 × R-bar. For subgroups of 5, A2 = 0.577, D3 = 0 and D4 = 2.114.",
        ],
      },
      {
        h: "Worked example (illustrative numbers)",
        p: [
          "A shaft diameter has a specification of 20.00 ± 0.10 mm, so LSL = 19.90 and USL = 20.10. After 25 subgroups of 5 parts, the grand average is 20.02 mm and the average range is 0.058 mm.",
          "X-bar control limits: 20.02 ± 0.577 × 0.058 = 20.02 ± 0.033, giving UCL 20.053 and LCL 19.987. The R chart upper limit is 2.114 × 0.058 = 0.123.",
          "Estimated short-term standard deviation: sigma = R-bar / d2, where d2 = 2.326 for subgroups of 5. So sigma = 0.058 / 2.326 = 0.0249 mm.",
          "Cp = (USL − LSL) / 6 sigma = 0.20 / 0.150 = 1.34. Cpk = min(USL − mean, mean − LSL) / 3 sigma = min(0.08, 0.12) / 0.0748 = 1.07.",
          "Interpretation: the process spread is capable (Cp 1.34) but it is running off-centre towards the upper limit, which pulls Cpk down to 1.07. Re-centring the process to 20.00 would bring Cpk up to about 1.34 without reducing variation at all. That is usually a cheaper fix than a new machine.",
        ],
      },
      {
        h: "Cpk versus Ppk",
        p: [
          "Cpk uses short-term variation estimated from within subgroups. Ppk uses the overall standard deviation of all individual readings, which includes shift-to-shift and lot-to-lot drift. If Ppk is much lower than Cpk, the process is capable in the short term but drifts over time; look at setups, material lots and tool changes. Many customers ask for Cpk or Ppk of at least 1.33 on key characteristics, but always check the specific requirement in your customer's quality manual.",
        ],
      },
      {
        h: "Rules that signal a special cause",
        list: [
          "One point outside the control limits.",
          "Seven or more consecutive points on the same side of the centre line.",
          "Six or more consecutive points steadily increasing or decreasing.",
          "Two out of three consecutive points beyond two sigma on the same side.",
        ],
      },
      {
        h: "Common mistakes",
        list: [
          "Calculating Cpk on an unstable process. Capability numbers only mean something when the chart is in control.",
          "Recalculating control limits every week, which hides gradual drift.",
          "Using specification limits as control limits on the chart.",
          "Measuring with an uncalibrated or inadequate gauge. Check gauge resolution and measurement system variation first.",
          "Charting everything. Focus on a small number of critical characteristics.",
        ],
      },
      {
        h: "Choosing what to chart",
        p: [
          "Start with characteristics flagged as critical or significant on the drawing or control plan, then add any characteristic that has caused customer complaints or internal scrap in the past year. For each one, confirm that the measurement system can resolve the tolerance: as a rule of thumb, the gauge should discriminate to at least one tenth of the tolerance band. Review the list quarterly and stop charting characteristics that have been stable and highly capable for a long time; replace them with verification checks so effort goes where risk is.",
        ],
      },
      {
        h: "Doing SPC without the spreadsheet",
        p: [
          "In QCIN, measurements captured during digital inspections feed X-bar and R charts automatically, with Cpk, Ppk and Pareto analysis on the live dashboard, so the chart is current while the shift is still running.",
        ],
      },
    ],
  },
  {
    slug: "capa-vs-ncr",
    keyword: "CAPA vs NCR",
    title: "CAPA vs NCR: What's the Difference and When to Use Each",
    description: "NCR and CAPA are often confused. Learn how a nonconformance report differs from corrective and preventive action, how they connect and when to escalate.",
    published: "2026-10-08",
    summary: "An NCR deals with the bad product in front of you; a CAPA deals with why it happened and stops it happening again. Not every NCR needs a CAPA, but every CAPA should be traceable to evidence.",
    related: ["capa-software", "non-conformance-management", "iso-9001-quality-software"],
    sections: [
      {
        h: "The short answer",
        p: [
          "A nonconformance report (NCR) records that something did not meet requirements and controls what happens to it. A corrective and preventive action (CAPA) investigates the cause and changes the process so the problem does not recur. The NCR is about the product; the CAPA is about the system.",
        ],
      },
      {
        h: "Side-by-side comparison",
        table: {
          head: ["", "NCR", "CAPA"],
          rows: [
            ["Purpose", "Identify and control nonconforming product or material", "Eliminate the root cause of a problem"],
            ["Trigger", "Failed inspection, customer return, supplier defect, audit observation", "Repeat or significant NCRs, complaints, audit findings, trend signals"],
            ["Key decisions", "Containment and disposition: use as is, rework, repair, scrap, return to supplier", "Root cause, actions, owners, due dates, effectiveness criteria"],
            ["Typical duration", "Hours to days", "Weeks to months"],
            ["Closure evidence", "Disposition completed and recorded", "Data showing the problem has not recurred"],
            ["ISO 9001 reference", "Clause 8.7 Control of nonconforming outputs", "Clause 10.2 Nonconformity and corrective action"],
          ],
        },
      },
      {
        h: "When an NCR should become a CAPA",
        p: [
          "Raising a full CAPA for every scratch overwhelms the team and makes CAPA a paperwork exercise. Raising one for nothing means problems repeat. A simple, written escalation rule removes the guesswork. A typical rule set looks like this:",
        ],
        list: [
          "Any defect that reached a customer.",
          "Any safety, regulatory or critical characteristic failure.",
          "The same defect on the same part appearing a set number of times within a period, for example three times in 30 days.",
          "A cost of poor quality above a threshold you define.",
          "Any major audit finding.",
        ],
      },
      {
        h: "How they connect in practice (illustrative example)",
        p: [
          "An inspector finds burrs on a machined bracket. An NCR is raised, 40 parts are quarantined and the material review board decides to rework them by deburring. That closes the NCR. The next week the same burr appears again on a different lot. The escalation rule triggers a CAPA. The team uses a 5-Why analysis and finds that the deburring tool change interval was based on time rather than part count, and production volume had doubled. The corrective action changes the interval to a part count and adds a check to the setup sheet. Effectiveness is verified by monitoring the next 10 lots for zero burr NCRs.",
          "Both records exist, they link to each other, and an auditor can follow the story from the first defect to the verified fix.",
        ],
      },
      {
        h: "Correction, corrective action and preventive action",
        list: [
          "Correction: fixing the immediate problem, such as reworking the 40 brackets.",
          "Corrective action: removing the cause of a problem that has happened, such as changing the tool change interval.",
          "Preventive action: removing the cause of a potential problem before it happens, such as applying the same rule to similar machines. ISO 9001:2015 handles this mainly through risk-based thinking rather than a separate procedure.",
        ],
      },
      {
        h: "Common mistakes",
        list: [
          "Writing 'operator error' or 'retrain operator' as the root cause. Ask why the process allowed the error.",
          "Closing a CAPA as soon as actions are done, before checking effectiveness.",
          "Keeping NCRs and CAPAs in separate spreadsheets with no link between them.",
          "No owner or due date on actions.",
        ],
      },
      {
        h: "Defining effectiveness before you act",
        p: [
          "The weakest part of most CAPA systems is verification. Teams complete the actions, tick the box and close the record, then the same defect returns six months later. The fix is to write the effectiveness criterion when the CAPA is opened, before anyone has a stake in a particular answer. A good criterion names the measure, the threshold and the observation window, for example: zero NCRs for burrs on part family B across the next 10 production lots, or first pass yield on line 2 at or above its previous 12-week average for 8 consecutive weeks.",
          "Choose a window long enough to include the conditions under which the problem originally occurred, such as a full tool life, a different material lot or a night shift. If the criterion is not met, reopen the investigation rather than adding more actions to the same unproven root cause.",
        ],
      },
      {
        h: "Managing both in one place",
        p: [
          "QCIN links NCRs and CAPA in a single workflow: NCRs carry containment, disposition and lot holds, and can escalate to CAPA with 5-Why, fishbone and an effectiveness check that must be completed before closure.",
        ],
      },
    ],
  },
  {
    slug: "8d-problem-solving",
    keyword: "8D problem solving",
    title: "8D Problem Solving: Step-by-Step Guide With Example",
    description: "Learn the 8 disciplines (D0 to D8) of 8D problem solving with practical guidance for each step, a worked example, common mistakes and a free 8D report template.",
    published: "2026-10-08",
    summary: "8D is a team-based method for solving recurring or customer-visible problems. Its strength is discipline: contain first, prove the root cause with data, and verify the fix before closing.",
    related: ["capa-software", "manufacturing-customer-complaint-software", "non-conformance-management"],
    sections: [
      {
        h: "When to use 8D",
        p: [
          "8D (eight disciplines) is suited to problems that are significant, recurring or visible to a customer, and where the cause is not obvious. Many automotive and industrial customers require an 8D report in response to a complaint. For a simple, well-understood defect a shorter corrective action is usually enough.",
        ],
      },
      {
        h: "The disciplines",
        table: {
          head: ["Step", "Goal", "Output"],
          rows: [
            ["D0 Prepare", "Decide whether 8D is warranted and take emergency action if needed", "Go/no-go decision, emergency response"],
            ["D1 Team", "Form a small cross-functional team with the right knowledge", "Team list with a leader and champion"],
            ["D2 Describe", "Define the problem precisely using facts", "Is / is-not description, data, photos"],
            ["D3 Contain", "Protect the customer while you investigate", "Interim containment actions and their verification"],
            ["D4 Root cause", "Find and verify the root cause and the escape point", "Verified occurrence cause and detection (escape) cause"],
            ["D5 Choose actions", "Select permanent corrective actions and prove they work", "Chosen actions with verification evidence"],
            ["D6 Implement", "Implement actions and remove containment", "Implementation record and validation data"],
            ["D7 Prevent", "Update systems so it cannot recur here or elsewhere", "Updated FMEA, control plans, procedures, similar products"],
            ["D8 Recognise", "Close the 8D and recognise the team", "Closure sign-off and lessons learned"],
          ],
        },
      },
      {
        h: "Worked example (illustrative)",
        p: [
          "D2: A customer reports that 12 out of a delivery of 2,000 plastic housings have a cracked clip. Is: cracked clip on cavity 3 parts, lot 2405-B, found at customer assembly. Is not: other cavities, earlier lots, other part numbers.",
          "D3: Stop shipment of remaining stock from lot 2405-B, 100 percent inspect all cavity 3 parts in the warehouse and at the customer, ship only inspected parts with an identification mark.",
          "D4: Fishbone and 5-Why point to a cooling channel partially blocked on cavity 3, giving a shorter effective cooling time and higher residual stress. The cause is verified by measuring mould temperature on cavity 3 and reproducing the crack. The escape point: the final inspection checked appearance but not clip flex, so cracks that opened later were not detected.",
          "D5 and D6: Clean the cooling channel and add a flow check to preventive maintenance. Add a clip flex test to the inspection plan. Validate by producing three lots with zero cracks under the flex test.",
          "D7: Add the cooling flow check to every multi-cavity mould's maintenance schedule and update the process FMEA. D8: Close with the customer, share the report and record the lesson.",
        ],
      },
      {
        h: "Tips for each step",
        list: [
          "Keep the team small, typically four to six people who actually know the process.",
          "Write the D2 description so that someone who was not there could recognise the problem.",
          "Containment must be verified. Record how many parts were checked and what was found.",
          "Always find two root causes in D4: why it happened and why it was not detected.",
          "Prove the root cause by turning the problem on and off, or with data, not by consensus.",
          "In D7 look sideways: similar products, machines and plants.",
        ],
      },
      {
        h: "Common mistakes",
        list: [
          "Jumping to D5 actions before the root cause is proven.",
          "Treating D3 containment as the fix.",
          "Root causes such as 'human error' or 'lack of attention'.",
          "Closing the 8D before enough production has run to verify effectiveness.",
        ],
      },
      {
        h: "Timing and communication with the customer",
        p: [
          "Customers usually expect three things quickly: confirmation that the complaint was received, containment in place to protect them (D3), and then a root cause and permanent action plan. Exact deadlines vary by customer, so check their supplier quality manual and agree dates explicitly rather than assuming. Send an interim report at each stage rather than waiting for a complete 8D; an honest D3 with a credible plan for D4 builds more confidence than a polished report that arrives late.",
          "Keep the report factual. Include the data you used, photos of the defect and of the fix, and the verification results. Avoid promising zero defects; promise the specific controls you have added and show how you will know they are working.",
        ],
      },
      {
        h: "Template and tooling",
        p: [
          "Download the free 8D report template from our resources section to structure your next investigation. If you manage NCRs in QCIN, the 8D report is compiled from the NCR record, root cause analysis and actions, and can be shared with the customer.",
        ],
      },
    ],
  },
  {
    slug: "digital-quality-inspection",
    keyword: "digital quality inspection",
    title: "Digital Quality Inspection: Moving Off Paper Checklists",
    description: "How to move quality inspections from paper to tablets: designing digital checklists, capturing measurements and photos, working offline and measuring success.",
    published: "2026-10-08",
    summary: "Digital inspection is less about the device and more about checklist design. Capture data in a structured way at the point of inspection so it can drive NCRs, SPC and traceability automatically.",
    related: ["digital-quality-inspection-app", "spc-software", "manufacturing-quality-control-software"],
    sections: [
      {
        h: "Why paper inspection breaks down",
        p: [
          "Paper checklists are easy to start and hard to use as data. Readings are transcribed later, handwriting is misread, sheets are lost and nobody sees a trend until the end of the month. A failed check depends on the inspector remembering to tell someone. Digital inspection fixes this by capturing structured data once, at the source, with the context needed to act on it.",
        ],
      },
      {
        h: "Designing a good digital checklist",
        list: [
          "Start from the control plan or inspection plan, not from the old form layout.",
          "Use the right field type: pass/fail for attributes, numeric with lower and upper limits for measurements, photo for visual evidence, scan for lot or serial numbers.",
          "Put limits on numeric fields so a reading outside tolerance is flagged immediately.",
          "Order steps in the sequence the inspector physically works, to avoid walking back and forth.",
          "Keep notes optional but available on every step.",
          "Require a signature at the end so responsibility is clear.",
          "Version the template. When a drawing changes, the checklist should change with it.",
        ],
      },
      {
        h: "Types of inspection to digitise first",
        table: {
          head: ["Inspection", "Why it is a good first candidate"],
          rows: [
            ["First article / setup approval", "Low volume, high consequence, and the data is reused for SPC"],
            ["In-process patrol checks", "Frequent and repetitive, where paper transcription costs the most time"],
            ["Final inspection", "Last chance before the customer and the record you need for traceability"],
            ["Incoming / receiving inspection", "Links supplier lots to your own lots and feeds supplier scorecards"],
          ],
        },
      },
      {
        h: "Offline and shop floor realities",
        p: [
          "Wi-Fi coverage in plants is often poor near machines, in cold stores and in metal buildings. An inspection app must save results on the device and sync later, otherwise inspectors will go back to paper the first time a submission fails. Use rugged cases, test glove-friendly screen sizes and make barcode scanning use the device camera so no extra hardware is required.",
        ],
      },
      {
        h: "What happens after the inspection",
        p: [
          "The payoff comes from what the system does with the result. A failed check should raise or prompt an NCR immediately. Measurements should flow straight to control charts. The inspection should be linked to a lot so it appears in the traceability record. Supervisors should see first pass yield by line and shift without anyone building a report.",
        ],
      },
      {
        h: "Measuring success (illustrative targets)",
        list: [
          "Transcription time removed: hours per week previously spent typing paper results.",
          "Time from failed inspection to NCR: should fall from hours or days to minutes.",
          "Data completeness: percentage of inspections with all required fields and signature.",
          "Adoption: share of planned inspections completed digitally rather than on paper.",
        ],
      },
      {
        h: "Common mistakes",
        list: [
          "Copying a paper form field for field, including boxes nobody uses.",
          "Free text fields for things that should be numeric.",
          "No plan for connectivity loss.",
          "Running paper and digital in parallel for months.",
        ],
      },
      {
        h: "Go-live checklist",
        list: [
          "Every checklist has an owner who approves changes and a revision number.",
          "Numeric limits match the current drawing revision.",
          "Inspectors have tried the checklist on the actual device, at the actual station, wearing their normal gloves.",
          "Barcode or QR labels are readable by the device camera under shop floor lighting.",
          "There is a clear rule for what happens on a failed result: who is notified and who dispositions it.",
          "Devices have a charging point and a defined place to live between inspections.",
          "Supervisors know where to see results, so feedback starts on day one.",
          "The paper form is withdrawn from the station on the cut-over date.",
        ],
        p: [
          "Plan a short review after the first two weeks. Inspectors will find steps that are in the wrong order, limits that are confusing and photos that nobody looks at. Fixing these quickly is the best signal that the new system is there to help them.",
        ],
      },
      {
        h: "How QCIN handles inspections",
        p: [
          "QCIN's inspection app runs in the browser on phones, tablets and desktops, stores inspections on the device when offline and syncs them later, supports barcode and QR scanning, photos and e-signatures, and sends measurements directly into SPC charts.",
        ],
      },
    ],
  },
  {
    slug: "lot-traceability-guide",
    keyword: "lot traceability",
    title: "Lot Traceability in Manufacturing: A Practical Guide",
    description: "How lot traceability works in manufacturing: forward and backward tracing, genealogy design, mock recalls and the data you need to answer a recall fast.",
    published: "2026-10-08",
    summary: "Traceability is a data model: every lot needs a parent-child link to the material it consumed and the shipments it went into. Test it with a timed mock recall before a real one tests you.",
    related: ["lot-traceability-software", "supplier-quality-management-software", "manufacturing-customer-complaint-software"],
    sections: [
      {
        h: "Forward and backward traceability",
        p: [
          "Backward traceability answers: what went into this product? Starting from a finished lot or serial number, you trace back to the components, raw material lots and suppliers. Forward traceability answers: where did this go? Starting from a suspect material lot, you trace forward through every lot that consumed it, to the shipments and customers that received it. A recall needs both, usually in that order: identify the cause backward, then find exposure forward.",
        ],
      },
      {
        h: "The data model behind traceability",
        list: [
          "Lot: a quantity of material or product made or received under the same conditions, with a unique identifier.",
          "Lot link (genealogy): a record saying lot B consumed lot A, ideally with quantity.",
          "Supplier lot: the supplier's own lot number recorded at receiving, plus the certificate of analysis or conformity.",
          "Shipment: which lots went to which customer and when.",
          "Quality records: inspections, NCRs and holds attached to the lot.",
        ],
      },
      {
        h: "Choosing lot size",
        p: [
          "Lot size is a trade-off. A smaller lot means a smaller recall scope but more records. A practical rule is to break a lot whenever something that could affect quality changes: a new raw material lot, a shift change, a tool change or a machine restart after maintenance. If you cannot break the lot, record the change as an event on the lot so it is still visible in an investigation.",
        ],
      },
      {
        h: "Worked example (illustrative)",
        p: [
          "A supplier tells you that resin lot R-118 may contain contamination. Backward check: R-118 was received on two dates and consumed in moulding lots M-501 and M-502. Forward trace: M-501 was assembled into finished lots F-77 and F-78; M-502 went into F-79. F-77 and F-78 are shipped to two customers; F-79 is still in the warehouse.",
          "Immediate actions: place R-118, M-501, M-502 and F-79 on hold, notify the two customers with the exact quantities and dates, and inspect retained samples. With a connected genealogy this takes minutes. With spreadsheets and paper travellers it can take days, while suspect stock keeps moving.",
        ],
      },
      {
        h: "Running a mock recall",
        list: [
          "Pick a raw material lot at random, without warning the team.",
          "Start a timer and trace forward to every finished lot and customer shipment.",
          "Reconcile quantities: received, consumed, scrapped, in stock and shipped should balance.",
          "Record the time taken and any gaps, such as missing links or unrecorded rework.",
          "Repeat backward from a finished lot.",
          "Set a target time and repeat the exercise regularly. Many customers and food safety schemes expect this as a periodic test.",
        ],
      },
      {
        h: "Common traceability gaps",
        list: [
          "Rework and regrind that re-enter production without a lot link.",
          "Partial lots split across work orders.",
          "Supplier lot numbers not captured at receiving.",
          "Lot numbers typed by hand with inconsistent formats. Barcode scanning solves most of this.",
        ],
      },
      {
        h: "Lot numbering and labelling",
        p: [
          "A good lot number is unique, machine-readable and meaningless enough that nobody is tempted to reuse it. Encoding the date or line into the number is fine for human convenience, but the system should never depend on parsing it. Print lot numbers as a barcode or QR code on travellers, containers and finished-goods labels so they are scanned rather than typed.",
          "Record the link between lots at the moment of consumption, not at the end of the shift. If an operator loads a new coil, bag or reel, scanning its label at the machine is the most reliable way to create the genealogy link. When material is split, merged or reworked, create a new lot with links to every parent so the chain stays intact.",
        ],
        list: [
          "One lot number format across all plants and systems.",
          "Scan at receiving, at each consumption point and at shipping.",
          "Never relabel a lot without recording the old and new identifiers.",
          "Keep retained samples for critical lots where the product allows it.",
        ],
      },
      {
        h: "Traceability in QCIN",
        p: [
          "QCIN stores lots, lot links, supplier lots with certificates of analysis and shipments, and shows a visual forward and backward genealogy with recall impact. A suspect lot and everything made from it can be put on hold in one action.",
        ],
      },
    ],
  },
  {
    slug: "iso-9001-digital-qms",
    keyword: "ISO 9001 digital QMS",
    title: "ISO 9001 Digital QMS: Mapping Clauses to Workflows",
    description: "How to run an ISO 9001:2015 quality management system digitally: which clauses map to which workflows, what auditors expect and how to migrate from paper.",
    published: "2026-10-08",
    summary: "A digital QMS makes ISO 9001 records a by-product of daily work instead of a pre-audit scramble. Map each clause to a living workflow with an owner and a record.",
    related: ["iso-9001-quality-software", "quality-management-system-manufacturing", "capa-software"],
    sections: [
      {
        h: "Software is not certified, your system is",
        p: [
          "No software makes you ISO 9001 certified. Certification bodies assess your organisation's quality management system. What a digital QMS does is make the required processes easier to follow and the evidence easier to produce. The standard also requires the system to be effective, which is far easier to show with live data than with binders.",
        ],
      },
      {
        h: "Clause-to-workflow map",
        table: {
          head: ["ISO 9001:2015 clause", "Requirement in brief", "Digital workflow and record"],
          rows: [
            ["7.1.5", "Monitoring and measuring resources", "Gauge register, calibration due dates, certificates, out-of-tolerance impact review"],
            ["7.2", "Competence", "Skill matrix, training records, requalification dates"],
            ["7.5", "Documented information", "Versioned documents with approval and read acknowledgement"],
            ["8.4", "Externally provided processes and products", "Supplier approval, incoming inspection, certificates, supplier scorecards"],
            ["8.5.2", "Identification and traceability", "Lots, genealogy, shipments"],
            ["8.6", "Release of products", "Final inspection records with signature"],
            ["8.7", "Control of nonconforming outputs", "NCR with containment and disposition"],
            ["9.1", "Monitoring, measurement, analysis", "KPI dashboards, SPC, customer complaint metrics"],
            ["9.2", "Internal audit", "Audit programme, checklists, findings"],
            ["10.2", "Nonconformity and corrective action", "CAPA with root cause and effectiveness verification"],
          ],
        },
      },
      {
        h: "Migrating from paper in five steps",
        list: [
          "Inventory your current procedures, forms and registers. Many organisations find duplicates and obsolete forms at this stage.",
          "Move controlled documents first, with their current revision and approver, so there is one source of truth.",
          "Migrate registers that have due dates: calibration, training requalification and audit schedule. These benefit most from automatic reminders.",
          "Switch operational records (inspections, NCRs, CAPA) to digital from a cut-off date. Do not back-enter years of history; keep the old records archived and referenced.",
          "Update your procedures to describe the new workflow, and train people on it. An auditor will check that what you do matches what you wrote.",
        ],
      },
      {
        h: "What auditors typically ask for",
        list: [
          "Show me the current revision of this procedure and who approved it.",
          "Show me the calibration status of the gauge used on this inspection.",
          "Show me the training record of the person who signed this inspection.",
          "Pick an NCR from three months ago and show me the corrective action and how you verified it worked.",
          "Show me the results of your last internal audit and the status of findings.",
        ],
        p: [
          "In a connected system each of these is a click away, and the links between records (inspection to gauge to calibration, NCR to CAPA) are what make the answers convincing.",
        ],
      },
      {
        h: "Common mistakes",
        list: [
          "Scanning paper forms into a shared drive and calling it a digital QMS.",
          "Over-customising workflows so they no longer match the documented procedure.",
          "Forgetting to define record retention periods.",
          "Treating internal audit as a yearly event instead of a programme spread through the year.",
        ],
      },
      {
        h: "Planning a risk-based internal audit programme",
        p: [
          "Clause 9.2 asks for an audit programme that takes into account the importance of the processes, changes affecting the organisation and the results of previous audits. In practice this means not every process needs the same attention. Score each process on a few simple factors, such as customer impact, recent nonconformities, complaints and the amount of change in the last year, and audit high-scoring processes more often.",
          "Spread audits across the year rather than compressing them into the weeks before the certification visit. Assign auditors who do not audit their own work, record their competence in the training matrix, and make sure every finding either leads to a corrective action or is consciously accepted with a reason. A digital programme makes overdue audits and open findings visible to management, which is exactly the evidence clause 9.3 management review needs.",
        ],
        list: [
          "Every process in scope audited at least once per certification cycle.",
          "Higher-risk processes audited more frequently.",
          "Auditor independence and competence recorded.",
          "Findings tracked to closure with corrective action where required.",
          "Audit results summarised as an input to management review.",
        ],
      },
      {
        h: "How QCIN supports ISO 9001",
        p: [
          "QCIN includes document control with versions and acknowledgements, a training and competency matrix, a calibration register, internal audits with a ready-made ISO 9001:2015 checklist, and NCR/CAPA with effectiveness checks. Records export to Excel, PDF or CSV for auditors.",
        ],
      },
    ],
  },
  {
    slug: "supplier-quality-management-guide",
    keyword: "supplier quality management",
    title: "Supplier Quality Management: Scorecards and Controls",
    description: "A practical guide to supplier quality management: approval, incoming inspection, certificates, supplier NCRs, scorecards and improving weak suppliers.",
    published: "2026-10-08",
    summary: "Manage suppliers with data, not impressions. Combine incoming inspection results, NCRs and certificate performance into a simple weighted scorecard and act on the trend.",
    related: ["supplier-quality-management-software", "lot-traceability-software", "non-conformance-management"],
    sections: [
      {
        h: "The supplier quality lifecycle",
        list: [
          "Selection and approval: assess capability through questionnaires, certificates and, for critical suppliers, an on-site audit.",
          "Requirements: make specifications, drawings, packaging and certificate requirements explicit in the purchase order or quality agreement.",
          "Incoming control: inspect or verify certificates based on risk and history.",
          "Monitoring: track acceptance, nonconformances and responsiveness over time.",
          "Development: work with weak suppliers on corrective actions, or replace them.",
        ],
      },
      {
        h: "Risk-based incoming inspection",
        p: [
          "Inspecting everything is expensive and inspecting nothing is risky. Base the level of incoming inspection on the criticality of the part and the supplier's track record. A new supplier or a critical characteristic justifies full or tightened inspection. A supplier with a long run of accepted lots can move to reduced sampling or certificate verification only, with periodic audit checks. Write the switching rules down so the decision is consistent.",
        ],
      },
      {
        h: "Building a supplier scorecard (illustrative weighting)",
        p: [
          "A scorecard is only useful if the inputs are objective and the calculation is transparent. A simple, defensible approach combines three measures over a rolling 12 months:",
        ],
        table: {
          head: ["Measure", "Calculation", "Example weight"],
          rows: [
            ["Lot acceptance rate", "Accepted lots ÷ received lots", "50%"],
            ["Nonconformances", "Supplier NCRs raised, converted to a score that falls as NCRs rise", "30%"],
            ["Certificate performance", "Certificates accepted ÷ certificates submitted", "20%"],
          ],
        },
      },
      {
        h: "Worked example (illustrative)",
        p: [
          "Supplier A delivered 40 lots and 38 were accepted: 95 percent acceptance. They had 2 NCRs, which on a scale where 0 NCRs scores 100 and each NCR deducts 10 points gives 80. They submitted 40 certificates and 36 were accepted: 90 percent. Weighted score: 0.5 × 95 + 0.3 × 80 + 0.2 × 90 = 47.5 + 24 + 18 = 89.5. Map scores to grades your team agrees on, for example A for 90 and above, B for 80 to 89, and so on. Supplier A is a B, close to an A, and the certificate issue is the easiest lever.",
        ],
      },
      {
        h: "Handling supplier nonconformances",
        list: [
          "Raise a supplier NCR with the supplier lot number, quantity affected and evidence such as photos and measurements.",
          "Quarantine the lot and check whether other lots from the same supplier are in stock or already consumed.",
          "Request containment and a root cause analysis from the supplier, often in 8D format, with a response deadline.",
          "Record the cost of poor quality and recover it where your agreement allows.",
          "Verify the supplier's corrective action on the next deliveries before relaxing inspection.",
        ],
      },
      {
        h: "Common mistakes",
        list: [
          "Scorecards based on buyer opinion rather than inspection data.",
          "Not capturing supplier lot numbers, which breaks traceability.",
          "Ignoring certificate expiry, such as a lapsed ISO 9001 certificate.",
          "Sharing scores once a year instead of monthly, when trends can still be fixed.",
        ],
      },
      {
        h: "What to put in a supplier quality agreement",
        p: [
          "Many supplier problems are really requirement problems: the supplier did not know what was expected. A short supplier quality agreement, signed by both sides, removes ambiguity and gives you something concrete to refer to when things go wrong. Keep it practical and specific to the parts supplied.",
        ],
        list: [
          "Which specifications, drawings and revisions apply, and how changes are communicated.",
          "Certificate requirements: which tests, which format, and whether they travel with each lot.",
          "Lot identification and labelling, including the supplier lot number on every container.",
          "Notification rules: the supplier must inform you before changing material, process, sub-supplier or site.",
          "Response times for containment and root cause analysis after a nonconformance.",
          "How costs of poor quality caused by the supplier are handled.",
          "Record retention periods and your right to audit.",
        ],
      },
      {
        h: "Supplier quality in QCIN",
        p: [
          "QCIN supports incoming inspection linked to supplier lots, certificate of analysis review, supplier NCRs and an automatic A to D supplier scorecard based on acceptance rate, NCR count and certificate acceptance, with certificate expiry warnings.",
        ],
      },
    ],
  },
  {
    slug: "replace-paper-excel-quality-processes",
    keyword: "replace paper and Excel quality processes",
    title: "How to Replace Paper and Excel Quality Processes",
    description: "A practical plan to move manufacturing quality processes off paper and spreadsheets: what to migrate first, avoiding parallel systems and keeping teams engaged.",
    published: "2026-10-08",
    summary: "Spreadsheets fail quality teams through version conflicts, manual transcription and missing links between records. Migrate one high-volume workflow at a time, set a hard cut-over date and retire the old file.",
    related: ["manufacturing-quality-control-software", "digital-quality-inspection-app", "real-time-quality-dashboard-manufacturing"],
    sections: [
      {
        h: "Why Excel stops working",
        p: [
          "Excel is a superb analysis tool and a poor system of record. The typical quality team ends up with an NCR log, a CAPA tracker, a calibration register, a training matrix and dozens of inspection sheets, each maintained by a different person. Problems appear gradually: two people edit different copies, formulas are overwritten, nobody gets reminded when a gauge is due, and linking a complaint to the lot and to the CAPA means opening four files. None of this is anyone's fault; it is what happens when a calculation tool is used as a database.",
        ],
      },
      {
        h: "Signs it is time to move",
        list: [
          "Monthly KPI reports take more than a day to compile.",
          "You have had an overdue calibration or training requalification found in an audit.",
          "A traceability question takes hours and several people.",
          "There are multiple versions of the same tracker in email attachments.",
          "Inspection results are typed in from paper after the shift.",
        ],
      },
      {
        h: "A practical migration plan",
        list: [
          "Map what exists: list every quality form and spreadsheet, who owns it, how often it is used and what decision it supports.",
          "Rank by pain: frequency of use multiplied by the effort and risk of the manual process. High-volume inspections and the NCR log usually come first.",
          "Clean master data: products, part numbers, customers, suppliers, gauges and users. Inconsistent names in spreadsheets are the biggest source of migration effort.",
          "Configure the first workflow and pilot it on one line or one shift for one to two weeks.",
          "Set a cut-over date after which the old sheet is read-only. Parallel running beyond a short pilot doubles the work and nobody trusts either source.",
          "Import only open records, such as open NCRs, current gauges and current training, and archive closed history as read-only files.",
          "Repeat for the next workflow, reusing the clean master data.",
        ],
      },
      {
        h: "Keeping people on board",
        p: [
          "Resistance usually comes from people who built the spreadsheets and from operators worried about being watched. Involve the spreadsheet owners in configuring the new workflow; they understand the edge cases. Show operators that digital inspection removes double entry rather than adding it. Publish a simple before-and-after: what is no longer needed, such as end-of-shift transcription or chasing signatures.",
        ],
      },
      {
        h: "Illustrative effort comparison",
        table: {
          head: ["Task", "Spreadsheet process", "Connected system"],
          rows: [
            ["Record an inspection", "Paper sheet, then typed later", "Entered once on a tablet"],
            ["Raise an NCR from a failure", "Inspector tells supervisor, who adds a row", "Raised from the failed result"],
            ["Monthly first pass yield", "Copy, paste and pivot from several files", "Live dashboard filter"],
            ["Calibration reminder", "Someone checks the register", "Automatic due-date alert"],
            ["Answer which customers got lot X", "Search shipping records by hand", "Forward trace on the lot"],
          ],
        },
      },
      {
        h: "Master data clean-up checklist",
        list: [
          "Part numbers: one format, current revision recorded, obsolete parts marked inactive.",
          "Customers and suppliers: remove duplicates created by different spellings.",
          "Defect codes: merge near-duplicates into a short, agreed list so Pareto analysis is meaningful.",
          "Gauges: unique ID on every instrument, matching the physical label, with current calibration status.",
          "People: users, roles and plants agreed before invitations go out.",
          "Plants and lines: consistent names used in every report.",
        ],
        p: [
          "This work is unglamorous but it decides whether the new system's reports will be trusted. A defect Pareto split across ten spellings of the same defect is no better than the spreadsheet it replaced.",
        ],
      },
      {
        h: "Keep Excel for what it is good at",
        p: [
          "Moving off spreadsheets does not mean banning them. Exporting data to Excel for one-off analysis is perfectly sensible. The goal is that the system of record, where data is entered, approved and linked, is not a spreadsheet.",
        ],
      },
      {
        h: "Starting with QCIN",
        p: [
          "QCIN covers the usual spreadsheet set: inspections, NCR and CAPA, calibration, training, documents, audits, suppliers, complaints and traceability, with exports to Excel, PDF and CSV. A free workspace lets you pilot one workflow before committing.",
        ],
      },
    ],
  },
];

const words = (a: Omit<Article, "readMinutes">) =>
  [a.title, a.summary, ...a.sections.flatMap((s) => [s.h, ...(s.p ?? []), ...(s.list ?? []), ...(s.table ? [...s.table.head, ...s.table.rows.flat()] : [])])]
    .join(" ").split(/\s+/).filter(Boolean).length;

export const ARTICLES: Article[] = RAW.map((a) => ({ ...a, readMinutes: Math.max(1, Math.round(words(a) / 220)) }));

export type Template = { file: string; title: string; description: string; format: string };

const CSV = "CSV (Excel / Google Sheets)";
export const TEMPLATES: Template[] = [
  { file: "/resources/8d-report-template.csv", title: "8D report template", description: "D0 to D8 structure with prompts for team, problem description, containment, root cause, actions, verification and closure.", format: CSV },
  { file: "/resources/ncr-form-template.csv", title: "Nonconformance report (NCR) form", description: "Fields for identification, description, containment, disposition, cost of poor quality and CAPA escalation.", format: CSV },
  { file: "/resources/incoming-inspection-checklist.csv", title: "Incoming inspection checklist", description: "Receiving checks for documentation, certificates, packaging, identification, visual and dimensional inspection.", format: CSV },
  { file: "/resources/capa-effectiveness-checklist.csv", title: "CAPA effectiveness checklist", description: "Questions to confirm a corrective action addressed the verified root cause and prevented recurrence before closure.", format: CSV },
  { file: "/resources/iso-9001-internal-audit-checklist.csv", title: "ISO 9001 internal audit checklist", description: "Audit questions for ISO 9001:2015 clauses 4 to 10 with columns for evidence, finding type and notes.", format: CSV },
];
