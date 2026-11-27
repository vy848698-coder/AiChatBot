// POST { stage: "plan" | "booked", lead, lang, journey } → the lead to the
// owner, by WhatsApp (CallMeBot) and email (designed report, email/leadEmail.ts),
// and saved in the Clans Machina database at the same moment (leadStore.ts;
// `journey` keeps one chat on one row).
// Sent when the customer sees their plan, and again when they book.
// Only with a proof this server signed during the journey (verified email, or
// the checked mobile when the email was skipped), so nobody can use this to
// spam the owner's WhatsApp or inbox. Every field is checked
// against the allowed answers, and the plan is recalculated from the answers.

import { postToCrm } from "@/lib/crm";
import { sendLeadEmail } from "@/lib/email/leadEmail";
import { mailMode } from "@/lib/email/mailer";
import { saveLeadRow } from "@/lib/leadStore";
import type { Lang } from "@/lib/i18n";
import { whatsAppText } from "@/lib/leadMessage";
import { cleanLead } from "@/lib/leadCheck";
import { checkProof } from "@/lib/otp";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { alertsOn, sendOwnerAlert } from "@/lib/whatsappAlert";

export async function POST(request: Request) {
  let body: { stage?: unknown; lead?: unknown; lang?: unknown; journey?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  }
  const raw = (body.lead && typeof body.lead === "object" ? body.lead : {}) as Record<string, unknown>;
  const stage = body.stage === "booked" ? "booked" : body.stage === "plan" ? "plan" : null;
  const lang: Lang = body.lang === "hi" || body.lang === "or" ? body.lang : "en";
  const lead = cleanLead(raw);
  const journey = typeof body.journey === "string" && /^[a-z0-9]{12,32}$/.test(body.journey) ? body.journey : null;

  if (!stage || !lead.name || !lead.mobile) return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  // Proof the customer really went through Saathi (signed by this server): a
  // verified email, a verified mobile, or a mobile that passed our checks
  // (customers who skipped the email).
  const mobileChecked = typeof raw.mobileCheck === "string" && checkProof(`chk:tel:${lead.mobile}`, raw.mobileCheck);
  if (!lead.emailVerified && !lead.otpVerified && !mobileChecked) {
    console.warn(`[lead] refused (${stage}): no signed proof for ${lead.mobile}, so no email, WhatsApp or database row. Is OTP_SECRET set?`);
    return Response.json({ ok: false, error: "unverified" }, { status: 403 });
  }
  if (!lead.emailVerified) lead.email = ""; // an unverified address isn't passed on as theirs
  if (stage === "booked" && !lead.bookingId) return Response.json({ ok: false, error: "invalid" }, { status: 400 });

  // A journey sends 2 alerts (plan, booking), a few more if answers change.
  for (const [key, limit] of [[`lead|${clientIp(request)}`, 20], [`leadm|${lead.mobile}`, 8]] as const) {
    const r = rateLimit(key, limit, 3600_000);
    if (!r.ok) return Response.json({ ok: false, error: "limit" }, { status: 429 });
  }

  // Both channels, the database and the CRM at once; either channel may be
  // switched off. The CRM copy is best-effort and never changes the answer.
  const text = whatsAppText(lead, lang, "team");
  const [wa, mail, saved] = await Promise.all([
    alertsOn() ? sendOwnerAlert(text) : null,
    mailMode() !== "off" ? sendLeadEmail(lead, lang) : null,
    saveLeadRow(lead, lang, stage, journey),
    postToCrm(lead, { lang, stage, journey }).catch(() => {}),
  ]);
  if (!saved.ok) console.error("[lead] saving to the database failed:", saved.reason);
  if (!wa && process.env.NODE_ENV !== "production") console.log(`[whatsapp] alert not sent (CALLMEBOT_WHATSAPP not set):\n${text}\n`);
  if (mail && !mail.ok) console.error("[lead] email to owner failed:", mail.reason);

  const whatsapp = wa ? wa.sent > 0 : null; // null = channel off
  const email = mail ? mail.ok : null;
  const delivered = whatsapp === true || email === true;
  const anyOn = whatsapp !== null || email !== null;
  return Response.json({ ok: delivered || !anyOn, whatsapp, email, saved: saved.ok }, { status: delivered || !anyOn ? 200 : 502 });
}
