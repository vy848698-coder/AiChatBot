// POST { action, lead, lang, journey, … } → the "Apply now" application on
// the website's server (lib/applyStore.ts):
//   start  { consent: CONSENT_VERSION, details: { discom, consumerNo, nameOnBill } }
//   status | remove { id } | submit
// Only for a customer with a proof this server signed during the chat (same
// check as api/lead), and only for their own journey. The consent text is
// built here from the language, never taken from the browser, so what is
// stored is exactly what the customer was shown.

import { APPLY, CONSENT_VERSION, DOC_IDS, consentText } from "@/lib/applyCopy";
import { after } from "next/server";
import { callApply, fetchApplyDoc, uploadTicket, type ApplyState } from "@/lib/applyStore";
import { leadEmailTo } from "@/lib/email/leadEmail";
import { applyCustomerEmail, applyTeamEmail } from "@/lib/email/applyEmail";
import { mailMode, sendMail, type MailAttachment, type SendResult } from "@/lib/email/mailer";
import type { Lang } from "@/lib/i18n";
import type { Lead } from "@/lib/lead";
import { isJourney, verifiedLead } from "@/lib/leadCheck";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { alertsOn, sendOwnerAlert } from "@/lib/whatsappAlert";

// Submit sends the emails after replying; attaching the documents can take a while.
export const maxDuration = 60;

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  }
  const lang: Lang = body.lang === "hi" || body.lang === "or" ? body.lang : "en";
  const lead = verifiedLead((body.lead && typeof body.lead === "object" ? body.lead : {}) as Record<string, unknown>);
  const journey = body.journey;
  if (!lead || !isJourney(journey)) return Response.json({ ok: false, error: "unverified" }, { status: 403 });

  const r = rateLimit(`apply|${clientIp(request)}`, 120, 3600_000);
  if (!r.ok) return Response.json({ ok: false, error: "limit" }, { status: 429 });

  switch (body.action) {
    case "start": {
      if (body.consent !== CONSENT_VERSION) return Response.json({ ok: false, error: "no_consent" }, { status: 400 });
      const d = (body.details && typeof body.details === "object" ? body.details : {}) as Record<string, unknown>;
      const consumerNo = clip(d.consumerNo, 30).replace(/\s+/g, "");
      if (!/^[A-Za-z0-9/-]{4,30}$/.test(consumerNo)) return Response.json({ ok: false, error: "consumer_no" }, { status: 400 });
      const res = await callApply("start", {
        journey,
        language: lang,
        consent: { version: CONSENT_VERSION, text: consentText(lang), ip: clientIp(request), ua: request.headers.get("user-agent") ?? "" },
        details: { discom: clip(d.discom, 80), consumer_no: consumerNo, name_on_bill: clip(d.nameOnBill, 120) || lead.name },
      });
      return reply(res);
    }
    case "ticket": {
      // Lets the browser upload this document straight to the website's server.
      const doc = typeof body.doc === "string" && (DOC_IDS as readonly string[]).includes(body.doc) ? body.doc : null;
      const t = doc && uploadTicket(journey, doc);
      if (!t) return Response.json({ ok: false, error: doc ? "not_configured" : "invalid" }, { status: doc ? 503 : 400 });
      return Response.json({ ok: true, ...t });
    }
    case "status":
      return reply(await callApply("status", { journey }));
    case "remove":
      return reply(await callApply("remove", { journey, id: Number(body.id) || 0 }));
    case "submit": {
      const res = await callApply("submit", { journey });
      if (res.ok) after(() => tellOwner(lead, lang, journey, res));
      return reply(res);
    }
  }
  return Response.json({ ok: false, error: "invalid" }, { status: 400 });
}

function reply(res: Awaited<ReturnType<typeof callApply>>) {
  if (res.ok) return Response.json(res);
  const status = res.error === "not_configured" || res.error === "unreachable" ? 503 : res.status && res.status < 500 ? res.status : 502;
  return Response.json(res, { status });
}

// On submit: WhatsApp + email to the team, and a confirmation email to the
// customer (in their language, only to an email they verified). The
// documents are attached to the team email (up to 18 MB) and are in the dashboard.
async function tellOwner(L: Lead, lang: Lang, journey: string, s: ApplyState) {
  const labels = APPLY.en.docs.items;
  const count = (id: string) => s.docs.filter((d) => d.type === id).length;
  const list = DOC_IDS.map((id) => `${labels[id].title}: ${count(id)}`).join("\n");
  const place = [L.district, L.state].filter(Boolean).join(", ");
  const head = `Solar application submitted\n${L.name} · +91 ${L.mobile}${L.bookingId ? ` · ${L.bookingId}` : ""}\n${place}`;
  const conn = s.details ? `\nDISCOM: ${s.details.discom || "—"} · Consumer no.: ${s.details.consumerNo}` : "";
  const text = `${head}${conn}\n\nDocuments received:\n${list}\n\nCheck and verify them in the dashboard (Solar Saathi Leads).`;
  const mail = mailMode() !== "off";
  const log = (who: string) => (r: SendResult) => {
    if (!r.ok) console.error(`[apply] ${who} email not sent: ${r.reason}`);
  };
  await Promise.all([
    alertsOn() ? sendOwnerAlert(`📄 ${text}`).catch(() => null) : null,
    mail ? teamEmailWithFiles(L, lang, journey, s).then(log("team")) : null,
    mail && L.email
      ? sendMail({ to: L.email, replyTo: leadEmailTo()[0], ...applyCustomerEmail(L, lang, s) }).then(log("customer"))
      : null,
  ]);
}

// Gmail takes 25 MB per email, and attachments grow by a third when sent:
// up to 18 MB of files go in, in document order; the rest stay in the dashboard.
const ATTACH_MAX_BYTES = 18 * 1024 * 1024;
const EXT: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

async function teamEmailWithFiles(L: Lead, lang: Lang, journey: string, s: ApplyState): Promise<SendResult> {
  const labels = APPLY.en.docs.items;
  const short = (id: string) => labels[id as keyof typeof labels]?.title.replace(/\s*\([^)]*\)\s*$/, "") ?? id;
  const docs = DOC_IDS.flatMap((id) => s.docs.filter((d) => d.type === id));
  const attachments: MailAttachment[] = [];
  const left: string[] = [];
  let total = 0;
  for (const d of docs) {
    const same = docs.filter((x) => x.type === d.type);
    const name = same.length > 1 ? `${short(d.type)} ${same.indexOf(d) + 1}` : short(d.type);
    const bytes = total + d.size <= ATTACH_MAX_BYTES ? await fetchApplyDoc(journey, d.id) : null;
    if (!bytes) {
      left.push(name);
      continue;
    }
    total += bytes.length;
    attachments.push({ filename: `${name} - ${L.name}.${EXT[d.mime] ?? "bin"}`.replace(/[\\/:*?"<>|]+/g, "_"), content: bytes, contentType: d.mime });
  }
  const mail = applyTeamEmail(L, lang, s, { attached: attachments.length, left });
  const sent = await sendMail({ to: leadEmailTo(), replyTo: L.email || undefined, ...mail, attachments });
  // Refused as too big, or the connection dropped mid-way: send it without the files.
  if (!sent.ok && attachments.length) {
    console.error("[apply] team email with files not sent; sending without them");
    return sendMail({ to: leadEmailTo(), replyTo: L.email || undefined, ...applyTeamEmail(L, lang, s) });
  }
  return sent;
}
