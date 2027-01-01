import { CONTACT_EMAIL, SITE_URL } from "@/lib/utils";

// Server-only Resend transport (HTTPS API, no SDK). The API key comes from env and is never logged or returned.
export type Mail = { to: string; subject: string; html: string; text: string; attachments?: { filename: string; content: string }[] }; // attachment content = base64
type Config = { apiKey: string; from: string; replyTo: string };

export function mailerConfig(): Config | null {
  const { RESEND_API_KEY, EMAIL_FROM, EMAIL_REPLY_TO } = process.env;
  if (!RESEND_API_KEY) return null;
  // onboarding@resend.dev only delivers to the Resend account's own address; set EMAIL_FROM to a verified domain for real use
  return { apiKey: RESEND_API_KEY, from: EMAIL_FROM || "QCIN <onboarding@resend.dev>", replyTo: EMAIL_REPLY_TO || CONTACT_EMAIL };
}

export function createMailer(cfg: Config) {
  return {
    // true only when Resend accepted the message
    async send(mail: Mail): Promise<boolean> {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: cfg.from, reply_to: cfg.replyTo, ...mail }),
          signal: AbortSignal.timeout(15_000),
        });
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { name?: string };
          console.error(`Resend send failed: ${res.status} ${err.name ?? ""}`);
        }
        return res.ok;
      } catch (e) {
        console.error(`Resend send failed: ${(e as Error).name}`);
        return false;
      }
    },
    close: () => {},
  };
}

/** Sends one email if Resend is configured. Returns "sent" | "failed" | "disabled". */
export async function sendMail(mail: Mail) {
  const cfg = mailerConfig();
  if (!cfg) return "disabled" as const;
  return (await createMailer(cfg).send(mail)) ? ("sent" as const) : ("failed" as const);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function layout(to: string, subject: string, title: string, paras: string[], cta: [string, string], footer: string): Mail {
  return {
    to,
    subject,
    text: `${title}\n\n${paras.join("\n\n")}\n\n${cta[0]}: ${cta[1]}\n\n${footer}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;padding:24px;color:#0b1530">
      <p style="font-size:12px;color:#0d9488;letter-spacing:.1em;text-transform:uppercase;margin:0">QCIN</p>
      <h2 style="margin:8px 0 12px">${esc(title)}</h2>${paras.map((p) => `<p style="color:#5b6b86">${esc(p)}</p>`).join("")}
      <a href="${esc(cta[1])}" style="display:inline-block;margin-top:16px;background:#0d9488;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">${esc(cta[0])}</a>
      <p style="font-size:11px;color:#8a9bb8;margin-top:24px">${esc(footer)}</p></div>`,
  };
}

export function notificationMail(to: string, title: string, body: string | null, url: string): Mail {
  return layout(to, title, title, body ? [body] : [], ["Open in QCIN", url], "Manage email notifications in Settings → My preferences.");
}

export function inviteMail(to: string, company: string, inviter: string, role: string, existing: boolean, code?: string): Mail {
  const url = existing ? `${SITE_URL}/login?next=/dashboard` : `${SITE_URL}/signup?email=${encodeURIComponent(to)}`;
  return layout(to, `${inviter} invited you to ${company} on QCIN`, `Join ${company} on QCIN`,
    [
      `${inviter} has invited you to the ${company} quality workspace as ${role}.`,
      existing
        ? "You already have a QCIN account, so you have been added. Sign in to open the shared dashboard."
        : `Create your account with this email address (${to}) — or continue with Google using the same address — and you will join automatically once your email is verified. The invitation expires in 14 days.`,
      ...(code && !existing ? [`Or sign in with any account and enter this invite code on the "Create workspace" screen: ${code}`] : []),
    ],
    [existing ? "Open QCIN" : "Accept invitation", url],
    `If you weren't expecting this, you can ignore this email. Questions: ${CONTACT_EMAIL}`);
}

export function welcomeMail(to: string, name: string): Mail {
  return layout(to, "Welcome to QCIN", `Welcome to QCIN, ${name}`,
    ["Your account is ready. The Getting Started guide walks you through creating a company workspace, inviting your team and using each module."],
    ["Open the Getting Started guide", `${SITE_URL}/getting-started`],
    `Need help? Email ${CONTACT_EMAIL} or SMS 9016670755 (SMS only, no calls).`);
}

// Free-form message from the owner console (plain text body, split into paragraphs)
export function ownerMail(to: string, subject: string, body: string): Mail {
  return layout(to, subject, subject, body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
    ["Open QCIN", `${SITE_URL}/dashboard`], `Questions? Reply to this email or write to ${CONTACT_EMAIL}.`);
}

// ---- Customer-facing (sent on behalf of the manufacturer; replies go to EMAIL_REPLY_TO) ----
export function eightDMail(to: string, company: string, ncr: string, complaint: string, pdf: string): Mail {
  return { ...layout(to, `${company}: 8D report for your case ${complaint}`, `Your case ${complaint} is resolved`,
    [`${company} has completed the investigation of your complaint ${complaint} (internal reference ${ncr}).`,
     "The attached 8D report describes the containment, confirmed root cause, corrective and preventive actions, and how their effectiveness was verified.",
     "You can also view the case and the full conversation in the customer portal."],
    ["Open customer portal", `${SITE_URL}/portal`], "This is an automated message from the QCIN quality platform."),
    attachments: [{ filename: `${ncr}-8D.pdf`, content: pdf }] };
}

export function escalationMail(to: string, company: string, complaint: string, subject: string): Mail {
  return layout(to, `${company}: your case ${complaint} has been escalated`, `We're escalating your case ${complaint}`,
    [`We have not yet responded to your case “${subject}” within the agreed response time. We apologise.`,
     `Your case has been escalated to ${company}'s management, who will contact you as a priority.`],
    ["Track your case", `${SITE_URL}/portal`], "This is an automated message from the QCIN quality platform.");
}

export type DigestStats = { company: string; period: string; inspections: number; failed: number; ncrOpen: number; ncrOverdue: number; ncrNew: number; complaintsOpen: number; slaBreached: number; gaugesDue: number };
export function digestMail(to: string, s: DigestStats): Mail {
  const fpy = s.inspections ? `${Math.round(((s.inspections - s.failed) / s.inspections) * 100)}%` : "—";
  return layout(to, `${s.company} quality ${s.period} digest — FPY ${fpy}, ${s.ncrOpen} open NCRs`, `Your ${s.period} quality digest`,
    [`${s.company}`,
     `Inspections: ${s.inspections} (${s.failed} failed, first-pass yield ${fpy})`,
     `NCRs: ${s.ncrNew} new · ${s.ncrOpen} open · ${s.ncrOverdue} overdue`,
     `Customer complaints: ${s.complaintsOpen} open · ${s.slaBreached} past SLA`,
     `Gauges due for calibration within 7 days: ${s.gaugesDue}`],
    ["Open dashboard", `${SITE_URL}/dashboard`], "Change digest frequency in Settings → My preferences.");
}

// Business Helper (orders / enquiries) — same layout, custom call-to-action
export function bhMail(to: string, subject: string, paras: string[], cta: [string, string]): Mail {
  return layout(to, subject, subject, paras, cta, `QCIN Business Helper · Questions? ${CONTACT_EMAIL}`);
}
