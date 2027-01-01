// Server-only alert channels used by /api/jobs. Every sender returns null on success or an error string (stored for retries).

const post = async (url: string, body: unknown, headers: Record<string, string> = {}) => {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) });
    return r.ok ? null : `${r.status} ${(await r.text().catch(() => "")).slice(0, 200)}`;
  } catch (e) {
    return (e as Error).name;
  }
};

/**
 * WhatsApp via the official Meta WhatsApp Business Cloud API.
 * Business-initiated messages must use an approved template; create one named WHATSAPP_TEMPLATE (default "qcin_alert")
 * in WhatsApp Manager with a single body variable, e.g. "QCIN alert: {{1}}".
 */
export const whatsappConfigured = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

export function sendWhatsApp(to: string, text: string) {
  const { WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE, WHATSAPP_TEMPLATE_LANG } = process.env;
  return post(`https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    messaging_product: "whatsapp", to: to.replace(/\D/g, ""), type: "template",
    template: {
      name: WHATSAPP_TEMPLATE || "qcin_alert", language: { code: WHATSAPP_TEMPLATE_LANG || "en" },
      // template variables can't contain newlines / long runs of spaces
      components: [{ type: "body", parameters: [{ type: "text", text: text.replace(/\s+/g, " ").slice(0, 1000) }] }],
    },
  }, { Authorization: `Bearer ${WHATSAPP_TOKEN}` });
}

// Free fallback when the Cloud API isn't configured (per-recipient CallMeBot key)
export async function sendCallMeBot(phone: string, apikey: string, text: string) {
  try {
    const r = await fetch(`https://api.callmebot.com/whatsapp.php?${new URLSearchParams({ phone, apikey, text })}`, { signal: AbortSignal.timeout(10_000) });
    return r.ok ? null : `callmebot ${r.status}`;
  } catch (e) {
    return (e as Error).name;
  }
}

export function sendTelegram(chatId: string, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return Promise.resolve("TELEGRAM_BOT_TOKEN not set");
  return post(`https://api.telegram.org/bot${token}/sendMessage`, { chat_id: chatId, text, disable_web_page_preview: true });
}

export const postWebhook = (url: string, body: unknown) => post(url, body);
