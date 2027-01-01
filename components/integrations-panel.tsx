"use client";

import { Loader2, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

export type Integrations = {
  telegram_chat_id: string | null; whatsapp_phone: string | null; whatsapp_apikey: string | null;
  zapier_url: string | null; sheets_url: string | null; webhook_url: string | null; alert_events: string[];
};
const EMPTY: Integrations = { telegram_chat_id: null, whatsapp_phone: null, whatsapp_apikey: null, zapier_url: null, sheets_url: null, webhook_url: null, alert_events: ["ncr.created", "inspection.failed", "complaint.created"] };
const EVENTS = [["ncr.created", "New NCR"], ["inspection.failed", "Failed inspection"], ["inspection.passed", "Passed inspection"], ["complaint.created", "New customer complaint"], ["complaint.sla_breached", "Complaint past SLA (escalated)"]] as const;

// Google Apps Script the customer pastes into their sheet (Extensions → Apps Script → Deploy → Web app, access: Anyone)
const SHEETS_SCRIPT = `function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  var name = d.event.split('.')[0];            // ncr / inspection / complaint / test
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  var row = Object.assign({ event: d.event, title: d.title, link: d.link, sent_at: d.sent_at }, d.data);
  var keys = Object.keys(row);
  if (sh.getLastRow() === 0) sh.appendRow(keys);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  keys.forEach(function (k) { if (head.indexOf(k) < 0) { head.push(k); sh.getRange(1, head.length).setValue(k); } });
  sh.appendRow(head.map(function (k) { return row[k] === undefined ? '' : row[k]; }));
  return ContentService.createTextOutput('ok');
}`;

export function IntegrationsPanel({ companyId, initial, canEdit }: { companyId: string; initial: Integrations | null; canEdit: boolean }) {
  const [v, setV] = useState<Integrations>(initial ?? EMPTY);
  const [busy, setBusy] = useState<"" | "save" | "test">("");
  const [msg, setMsg] = useState("");
  const set = (k: keyof Integrations, val: string) => setV({ ...v, [k]: val.trim() || null });
  const field = (k: keyof Integrations, label: string, placeholder: string, hint?: React.ReactNode) => (
    <div className="space-y-1.5">
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} value={(v[k] as string | null) ?? ""} onChange={(e) => set(k, e.target.value)} placeholder={placeholder} disabled={!canEdit} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  async function save() {
    setBusy("save"); setMsg("");
    const { error } = await createClient().from("integrations").upsert({ company_id: companyId, ...v, updated_at: new Date().toISOString() });
    setBusy(""); setMsg(error ? (error.message.includes("integrations_https") ? "URLs must start with https://" : error.message) : "Saved.");
  }
  async function test() {
    setBusy("test"); setMsg("");
    const { error } = await createClient().rpc("test_integrations", { cid: companyId });
    setBusy(""); setMsg(error ? error.message : "Test sent to every configured channel — check Telegram / WhatsApp / your sheet.");
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-4 p-6">
        <h2 className="font-sans text-lg font-semibold">Instant alerts</h2>
        {field("telegram_chat_id", "Telegram chat ID", "e.g. 123456789 or -100123… for a group",
          <>Message <strong>@{process.env.NEXT_PUBLIC_TELEGRAM_BOT || "our QCIN bot"}</strong> (or add it to your group), then get the chat ID from <a className="text-primary hover:underline" href="https://t.me/userinfobot" target="_blank" rel="noreferrer">@userinfobot</a>.</>)}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("whatsapp_phone", "WhatsApp number (with country code)", "919876543210")}
          {field("whatsapp_apikey", "CallMeBot key (optional fallback)", "leave blank normally")}
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">Alerts are sent from QCIN&apos;s verified WhatsApp Business number. Failed deliveries are retried automatically for about an hour.</p>
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-muted-foreground">Alert me about</legend>
          <div className="flex flex-wrap gap-4">
            {EVENTS.map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" disabled={!canEdit} checked={v.alert_events.includes(k)}
                  onChange={(e) => setV({ ...v, alert_events: e.target.checked ? [...v.alert_events, k] : v.alert_events.filter((x) => x !== k) })} />{l}
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="font-sans text-lg font-semibold">Data sync</h2>
        <p className="text-sm text-muted-foreground">Every NCR, complaint and completed inspection is sent as JSON to these URLs the moment it is saved.</p>
        {field("zapier_url", "Zapier — Catch Hook URL", "https://hooks.zapier.com/hooks/catch/…", "In Zapier: Create Zap → Trigger “Webhooks by Zapier” → Catch Hook → paste the URL here, then Send test.")}
        {field("sheets_url", "Google Sheets — Apps Script web app URL", "https://script.google.com/macros/s/…/exec")}
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer text-primary">How to connect Google Sheets (2 minutes)</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Open a Google Sheet → Extensions → Apps Script, delete the sample code and paste the script below.</li>
            <li>Deploy → New deployment → Web app → Execute as <em>Me</em>, Who has access <em>Anyone</em> → Deploy, and copy the URL.</li>
            <li>Paste the URL above, Save, then Send test. One tab per record type is created automatically.</li>
          </ol>
          <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-muted p-3 font-mono text-[11px] select-all">{SHEETS_SCRIPT}</pre>
        </details>
        {field("webhook_url", "Other webhook (Make, n8n, Pabbly…)", "https://…")}
      </Card>

      {canEdit ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={save} disabled={!!busy}>{busy === "save" && <Loader2 className="animate-spin" />}Save</Button>
          <Button variant="outline" onClick={test} disabled={!!busy}>{busy === "test" ? <Loader2 className="animate-spin" /> : <Send />}Send test</Button>
          {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
        </div>
      ) : <p className="text-sm text-muted-foreground">Only the Founder / company admin can change integrations.</p>}
    </div>
  );
}
