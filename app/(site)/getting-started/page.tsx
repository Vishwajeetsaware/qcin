import type { Metadata } from "next";
import { GuidePage, guideMetadata } from "@/components/guide-page";
import Link from "next/link";
import { ROLE_INFO } from "@/lib/settings";
import { roleLabel } from "@/lib/documents";

export const metadata: Metadata = guideMetadata("en");

const STEPS: [string, React.ReactNode][] = [
  ["Sign in", <>Go to <Link href="/login" className="text-primary hover:underline">Sign in</Link> and choose <b>Continue with Google</b>, your email and password, or <b>Email me a magic link</b> (a one-time sign-in link). New here? <Link href="/signup" className="text-primary hover:underline">Create an account</Link> — if you sign up with email you&apos;ll get a confirmation link first. Once signed in, your profile picture or initial appears at the top-right: click it to see your account details, workspace and role, open your preferences or this guide, or sign out.</>],
  ["Create your company workspace", <>If you signed up with a company name, your workspace is ready. If you signed in with Google, the dashboard asks for your company name — click <b>Create workspace</b>. Whoever creates the workspace becomes its <b>owner</b>, and QCIN sets up a first plant called “Main Plant”.</>],
  ["Invite your employees", <>As the owner, click the small floating button at the bottom-right of the dashboard and choose <b>Invite employees</b> (or go to Settings → Users &amp; roles). Enter their work email and pick a role. If they already have a verified QCIN account they&apos;re added straight away. Otherwise they get an invitation email and join automatically once they sign up with that email — or continue with Google using it — and verify it. Invitations expire after 14 days, and you can cancel a pending one at any time.</>],
  ["Manage members", <>In Settings → Users &amp; roles, admins can change roles or remove members. Only the owner can make someone a Company Admin, and nobody can remove the owner or change the owner&apos;s role. Invited members share the same dashboard and records, limited by their role. They don&apos;t see the owner&apos;s floating management button.</>],
  ["Set up your workspace", <>In Settings: name your company and turn on workflow rules (for example, automatically raise an NCR when an inspection fails, require containment and effectiveness checks, and how many days before overdue NCRs escalate). Add your plants and lines, and add custom fields to NCRs, complaints and lots. Each person can turn email notifications on or off under <b>My preferences</b>.</>],
];

const MODULES: [string, string[]][] = [
  ["Dashboard", ["Quality numbers for the last 90 days: First Pass Yield, scrap rate, defects per million (PPM), Cpk/Ppk and cost of poor quality.", "A First Pass Yield trend chart and a defect Pareto chart, with filters for plant, shift and date range."]],
  ["Inspections & checklists", ["Build checklists from scratch or from ready-made templates. Steps can be Pass/Fail, measurements with spec limits, notes, photo evidence or barcode scans.", "Run an inspection on a phone or tablet: out-of-spec measurements are flagged as you type, and you can add photos or video, scan lot codes and sign on screen.", "From a finished inspection, trace the lot or raise an NCR."]],
  ["NCR & CAPA", ["A step-by-step workflow: Containment → Root cause & CAPA → Effectiveness → Closed. Required steps can't be skipped.", "Root-cause tools: 5 Whys, a fishbone (Ishikawa) diagram and 8D fields.", "Containment, corrective and preventive actions, each with an owner and due date. Overdue items are flagged, and you can print or save as PDF."]],
  ["Customer quality (complaints & RMA)", ["Log a complaint with its channel, details, lot number and attachments. Track status, severity and response time against each customer's SLA.", "Talk it through in a conversation thread with internal notes, and raise a linked customer 8D/NCR.", "Issue RMAs (returns) with quantity and reason, plus optional warranty claims with their status and approved amount."]],
  ["Customer portal", ["Customers whose email is saved on their customer record sign in with a magic link.", "They can report issues, see and discuss their cases, see root cause, closure and return status, and view documents you've shared with them."]],
  ["Traceability", ["Register lots and search by lot, serial or supplier lot. Put a lot on hold with a reason, or release it.", "Link inputs to outputs (genealogy), see recall impact including which customers are exposed, and record shipments."]],
  ["Suppliers", ["An approved supplier list with contact details, ISO certificate expiry and approval status.", "Automatic A–D scorecards with a monthly trend chart. Upload Certificates of Analysis and accept or reject them."]],
  ["Documents", ["Controlled documents with file upload, revision history, a review interval, and the roles who must read each one.", "Admins and quality managers approve or reject. Readers confirm with “Read & understood”, and documents due for review are flagged."]],
  ["Calibration", ["A gauge register with calibration intervals and status. Record calibrations with as-found and as-left values and a certificate.", "Print a QR-code label for each gauge."]],
  ["Audits", ["Schedule internal, process, product, supplier, customer or certification audits with a checklist and lead auditor.", "Record results and findings, raise an NCR/CAPA from a finding, and print the report or save it as PDF."]],
  ["Training & competency", ["Define skills and the roles that need them, and assess people on a competency matrix with an expiry date. Only admins and quality managers can assess.", "Record training with attachments, and see each person's skills, acknowledged documents and required reading."]],
  ["Reports", ["Nine reports, including a KPI summary, inspection log, NCR & CAPA register, complaints & SLA, supplier scorecards, calibration status and audit programme. Download each as CSV, Excel or PDF."]],
  ["Notifications", ["The bell shows overdue NCRs and CAPA actions, SLA breaches, calibrations due, audit findings, expiring skills and documents due for review. These can also be emailed to you."]],
  ["Plan & billing", ["See your current plan, start on the Free / Solo plan, or pay for Starter or Professional by UPI or bank transfer. Each payment is verified manually before the plan is activated."]],
  ["Offline & mobile", ["Install QCIN on your phone (it's a web app you can install). Inspections finished offline are saved with their photos and signature, and sync automatically when you reconnect.", "The scanner reads barcodes and QR codes with your camera, or you can type the code in."]],
];

export default function GettingStarted() {
  return (
    <GuidePage lang="en">
      <h2 className="mt-20 text-3xl sm:text-4xl">First-day details</h2>
      <ol className="mt-6 max-w-3xl space-y-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="flex gap-4 rounded-2xl border p-5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>
            <div><h3 className="font-sans text-lg font-semibold">{t}</h3><p className="mt-1 text-muted-foreground">{d}</p></div>
          </li>
        ))}
      </ol>

      <h2 className="mt-16 text-3xl sm:text-4xl">Roles &amp; permissions</h2>
      <dl className="mt-6 max-w-3xl divide-y rounded-2xl border">
        {ROLE_INFO.map(([r, d]) => <div key={r} className="grid gap-1 p-4 sm:grid-cols-[11rem_1fr]"><dt className="font-medium">{roleLabel(r)}</dt><dd className="text-muted-foreground">{d}</dd></div>)}
      </dl>

      <h2 className="mt-16 text-3xl sm:text-4xl">What each module does</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {MODULES.map(([t, items]) => (
          <section key={t} className="rounded-2xl border p-5">
            <h3 className="font-sans font-semibold">{t}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{items.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        ))}
      </div>
    </GuidePage>
  );
}
