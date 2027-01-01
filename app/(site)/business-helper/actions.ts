"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { findItem, SERVICES } from "@/lib/business-helper";
import { bhMail, sendMail } from "@/lib/mailer";
import { ownerDb } from "@/lib/owner";
import { PAYMENT, paymentReference } from "@/lib/payment";
import { createClient } from "@/lib/supabase/server";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/utils";

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const back = (path: string, error: string) => redirect(`${path}?error=${encodeURIComponent(error)}`);

/** Creates an order. Price comes ONLY from the server-side catalogue; the item id is validated. */
export async function createOrder(form: FormData) {
  const itemId = str(form, "item"), name = str(form, "name", 100), email = str(form, "email", 120).toLowerCase(), phone = str(form, "phone", 20);
  const from = `/business-helper/checkout/${encodeURIComponent(itemId)}`;
  if (str(form, "website")) redirect("/business-helper"); // honeypot: bots fill hidden fields
  const found = findItem(itemId);
  if (!found) redirect("/business-helper");
  if (!PAYMENT.upiId) back(from, "Online ordering opens soon — payment details are being set up. Please use the enquiry form.");
  if (name.length < 2 || !EMAIL.test(email)) back(from, "Please enter your name and a valid email address.");
  if (phone && !/^[0-9+\s-]{7,20}$/.test(phone)) back(from, "Please enter a valid phone number or leave it empty.");

  const token = randomBytes(32).toString("hex");
  const { data: { user } } = await (await createClient()).auth.getUser(); // link to the account when signed in
  const db = ownerDb();
  for (let tries = 0; tries < 3; tries++) {
    const { error } = await db.from("bh_orders").insert({
      reference: paymentReference(), access_token: token, item_id: found!.item.id, item_kind: found!.kind, amount: found!.item.price,
      name, email, phone: phone || null, notes: str(form, "notes", 1000) || null, user_id: user?.id ?? null,
    });
    if (!error) {
      await sendMail(bhMail(email, `Your QCIN order — ${found!.item.name}`,
        [`Thank you, ${name}. Your order for ${found!.item.name} (₹${found!.item.price}) has been created.`, "Pay by UPI using the QR on your order page, then submit the transaction reference. Payments are verified manually."],
        ["Open my order", `${SITE_URL}/business-helper/order/${token}`]));
      redirect(`/business-helper/order/${token}`);
    }
    if (error.code !== "23505") back(from, "Could not create the order. Please try again."); // 23505 = duplicate reference → retry
  }
  back(from, "Could not create the order. Please try again.");
}

/** Buyer submits UPI transaction reference (+ optional screenshot). Never marks the order paid. */
export async function submitPayment(form: FormData) {
  const token = str(form, "token", 64), txn = str(form, "txn", 40);
  const path = `/business-helper/order/${token}`;
  if (!/^[a-f0-9]{64}$/.test(token)) redirect("/business-helper");
  if (!/^[A-Za-z0-9-]{6,40}$/.test(txn)) back(path, "Enter the UPI transaction ID / UTR exactly as shown in your UPI app (letters and numbers).");
  const db = ownerDb();
  const { data: o } = await db.from("bh_orders").select("id,reference,status,amount,item_id,name").eq("access_token", token).maybeSingle();
  if (!o) redirect("/business-helper");
  if (o.status === "paid") redirect(path);

  let screenshot_path: string | null = null;
  const file = form.get("screenshot");
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith("image/") || file.size > 3 * 1024 * 1024) back(path, "Screenshot must be an image under 3 MB.");
    screenshot_path = `${o.id}/${Date.now()}.${file.type.split("/")[1]?.replace(/[^a-z0-9]/g, "") || "png"}`;
    const { error } = await db.storage.from("bh-evidence").upload(screenshot_path, file, { contentType: file.type });
    if (error) back(path, "Screenshot upload failed. You can submit without it.");
  }
  await db.from("bh_orders").update({ txn_ref: txn, status: "pending_verification", submitted_at: new Date().toISOString(), ...(screenshot_path ? { screenshot_path } : {}) }).eq("id", o.id);
  await sendMail(bhMail(CONTACT_EMAIL, `Verify Business Helper payment ${o.reference} (₹${o.amount})`,
    [`${o.name} submitted UPI transaction ${txn} for ${o.item_id}.`, "Check your bank / UPI app for this exact amount and reference before approving."],
    ["Open owner console", `${SITE_URL}/owner`]));
  redirect(path);
}

/** "My orders": look up by reference + email (both must match) */
export async function findOrder(form: FormData) {
  const ref = str(form, "reference", 20).toUpperCase(), email = str(form, "email", 120).toLowerCase();
  const { data } = await ownerDb().from("bh_orders").select("access_token").eq("reference", ref).eq("email", email).maybeSingle();
  if (!data) back("/business-helper/status", "No order found with that reference and email.");
  redirect(`/business-helper/order/${data!.access_token}`);
}

/** Service enquiry → stored + emailed to the QCIN inbox (existing Resend setup) */
export async function sendEnquiry(form: FormData) {
  const service = str(form, "service"), name = str(form, "name", 100), email = str(form, "email", 120), phone = str(form, "phone", 20), message = str(form, "message", 2000);
  if (str(form, "website")) redirect("/business-helper#services");
  if (!SERVICES.some((s) => s.id === service) || name.length < 2 || !EMAIL.test(email) || message.length < 10)
    back("/business-helper", "Please choose a service and enter your name, a valid email and a short message (10+ characters).");
  await ownerDb().from("bh_enquiries").insert({ service_id: service, name, email, phone: phone || null, message });
  await sendMail(bhMail(CONTACT_EMAIL, `New service enquiry: ${service} — ${name}`, [`From: ${name} <${email}> ${phone}`, message], ["Reply by email", `mailto:${email}`]));
  redirect("/business-helper?sent=1#services");
}
