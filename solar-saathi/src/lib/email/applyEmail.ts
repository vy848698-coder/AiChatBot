// Server only: the two emails sent when a customer submits "Apply now".
//   applyCustomerEmail → the customer (their verified email, their language):
//     "we have your application", what we received, what happens next.
//   applyTeamEmail     → Clans Machina (LEAD_EMAIL_TO): who applied, the
//     connection details and the document count; reply goes to the customer.
// The documents themselves are never attached: they stay on the website's
// server and are opened from the dashboard.

import { APPLY, DOC_IDS } from "../applyCopy";
import type { ApplyState } from "../applyStore";
import { PHONE } from "../contact";
import type { Lang } from "../i18n";
import type { Lead } from "../lead";

const SITE = "https://clansmachina.com";
const DASHBOARD = "https://dashboard.clansmachina.com/saathi.html";
const MAIL = "info@clansmachina.com";
const FONT = "'Segoe UI',Roboto,'Helvetica Neue','Noto Sans','Noto Sans Devanagari','Noto Sans Oriya',Arial,sans-serif";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m);

const COPY: Record<Lang, {
  subject: string;
  hello: string;
  intro: string;
  received: string;
  photos: string; // {n}
  next: string;
  safety: string;
  rights: string;
  questions: string;
  team: string;
  why: string;
}> = {
  en: {
    subject: "We have received your solar application",
    hello: "Dear {name},",
    intro: "Thank you for applying for rooftop solar under PM Surya Ghar with Clans Machina. We have received your documents. Our team will check them and call you within 1 working day.",
    received: "Documents we received",
    photos: "{n} photos",
    next: "What happens next",
    safety: "For your safety, your documents are not attached to this email. We will never ask for your OTP, PIN or password.",
    rights: "To see, correct or delete your data, or to withdraw your consent, write to {mail} or call {phone}.",
    questions: "Any questions? Call or WhatsApp us on {phone}.",
    team: "Team Clans Machina",
    why: "You are getting this email because you applied on Solar Saathi by Clans Machina.",
  },
  hi: {
    subject: "आपका सोलर आवेदन हमें मिल गया है",
    hello: "प्रिय {name},",
    intro: "Clans Machina के साथ PM सूर्य घर योजना में रूफटॉप सोलर के लिए आवेदन करने के लिए धन्यवाद। हमें आपके दस्तावेज़ मिल गए हैं। हमारी टीम इन्हें जाँचकर 1 कामकाजी दिन के अंदर आपको कॉल करेगी।",
    received: "हमें मिले दस्तावेज़",
    photos: "{n} फ़ोटो",
    next: "आगे क्या होगा",
    safety: "आपकी सुरक्षा के लिए दस्तावेज़ इस ईमेल में नहीं भेजे गए हैं। हम कभी भी आपका OTP, PIN या पासवर्ड नहीं माँगेंगे।",
    rights: "अपना डेटा देखने, सुधारने या मिटवाने, या अपनी सहमति वापस लेने के लिए {mail} पर लिखें या {phone} पर कॉल करें।",
    questions: "कोई सवाल? हमें {phone} पर कॉल या WhatsApp करें।",
    team: "टीम Clans Machina",
    why: "आपको यह ईमेल इसलिए मिला है क्योंकि आपने Clans Machina के Solar Saathi पर आवेदन किया है।",
  },
  or: {
    subject: "ଆପଣଙ୍କ ସୋଲାର ଆବେଦନ ଆମେ ପାଇଗଲୁ",
    hello: "ପ୍ରିୟ {name},",
    intro: "Clans Machina ସହିତ PM ସୂର୍ଯ୍ୟ ଘର ଯୋଜନାରେ ରୁଫଟପ ସୋଲାର ପାଇଁ ଆବେଦନ କରିଥିବାରୁ ଧନ୍ୟବାଦ। ଆମେ ଆପଣଙ୍କ ଡକ୍ୟୁମେଣ୍ଟ ପାଇଗଲୁ। ଆମ ଟିମ ଏହାକୁ ଯାଞ୍ଚ କରି 1 କାର୍ଯ୍ୟ ଦିବସ ମଧ୍ୟରେ ଆପଣଙ୍କୁ କଲ କରିବ।",
    received: "ଆମେ ପାଇଥିବା ଡକ୍ୟୁମେଣ୍ଟ",
    photos: "{n}ଟି ଫଟୋ",
    next: "ଏହା ପରେ କ'ଣ ହେବ",
    safety: "ଆପଣଙ୍କ ସୁରକ୍ଷା ପାଇଁ ଡକ୍ୟୁମେଣ୍ଟ ଏହି ଇମେଲରେ ପଠାଯାଇନାହିଁ। ଆମେ କେବେ ବି ଆପଣଙ୍କ OTP, PIN କିମ୍ବା ପାସୱାର୍ଡ ମାଗିବୁ ନାହିଁ।",
    rights: "ଆପଣଙ୍କ ତଥ୍ୟ ଦେଖିବା, ସଂଶୋଧନ କିମ୍ବା ଡିଲିଟ କରିବା, କିମ୍ବା ସମ୍ମତି ଫେରାଇନେବା ପାଇଁ {mail}କୁ ଲେଖନ୍ତୁ କିମ୍ବା {phone}ରେ କଲ କରନ୍ତୁ।",
    questions: "କିଛି ପ୍ରଶ୍ନ ଅଛି? {phone}ରେ କଲ କିମ୍ବା WhatsApp କରନ୍ତୁ।",
    team: "ଟିମ Clans Machina",
    why: "ଆପଣ Clans Machina ର Solar Saathi ରେ ଆବେଦନ କରିଥିବାରୁ ଏହି ଇମେଲ ପାଇଛନ୍ତି।",
  },
};

// Shared frame: dark header with a title, white body, grey footer.
function frame(lang: Lang, title: string, preheader: string, body: string, footer: string) {
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#e8efec;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#e8efec" style="background:#e8efec;">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;font-family:${FONT};">
<tr><td bgcolor="#0b0f12" style="background-color:#0b0f12;background-image:linear-gradient(135deg,#0b0f12 0%,#10261e 55%,#1d4a35 100%);border-radius:24px 24px 0 0;padding:26px 32px 30px;">
<div style="font-size:20px;font-weight:800;color:#ffffff;">Solar Saathi <span style="font-size:13px;font-weight:600;color:#3ecf8e;">by Clans Machina</span></div>
<div style="margin-top:20px;font-size:26px;line-height:1.25;font-weight:800;color:#ffffff;">${esc(title)}</div>
</td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:28px 32px 24px;border-radius:0 0 24px 24px;font-size:16px;line-height:1.6;color:#33443d;">
${body}
</td></tr>
<tr><td style="padding:18px 32px;font-size:12.5px;line-height:1.6;color:#6b7b74;text-align:center;">${footer}</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

const heading = (t: string) => `<div style="margin:24px 0 10px;font-size:13px;font-weight:700;color:#1fa971;text-transform:uppercase;letter-spacing:1px;">${esc(t)}</div>`;

// sentOnly: leave out optional documents the customer did not send.
function docLines(lang: Lang, s: ApplyState, sentOnly = false) {
  const items = APPLY[lang].docs.items;
  return DOC_IDS.flatMap((id) => {
    const n = s.docs.filter((d) => d.type === id).length;
    if (sentOnly && !n) return [];
    // "Rooftop photos (2 to 4)" → "Rooftop photos": the count is shown instead.
    return [{ title: n > 1 ? items[id].title.replace(/\s*\([^)]*\)\s*$/, "") : items[id].title, n }];
  });
}

export function applyCustomerEmail(L: Lead, lang: Lang, s: ApplyState) {
  const c = COPY[lang];
  const done = APPLY[lang].done;
  const first = L.name.trim().split(/\s+/)[0] || "";
  const vars = { name: first, mail: MAIL, phone: PHONE.show };
  const docs = docLines(lang, s, true);

  const docRows = docs
    .map(({ title, n }) => `<tr><td style="padding:7px 0;border-bottom:1px solid #edf2ef;font-size:15px;color:#10201a;">
<span style="display:inline-block;width:20px;height:20px;line-height:20px;border-radius:10px;background:#3ecf8e;color:#05140c;font-size:12px;font-weight:800;text-align:center;margin-right:10px;">✓</span>${esc(title)}${n > 1 ? ` <span style="color:#6b7b74;">(${esc(fill(c.photos, { n: String(n) }))})</span>` : ""}</td></tr>`)
    .join("");

  const steps = done.steps
    .map((st, i) => `<tr><td style="padding:0 0 10px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td valign="top" style="width:30px;"><div style="width:24px;height:24px;line-height:24px;border-radius:12px;${i === 0 ? "background:#3ecf8e;color:#05140c;" : "background:#edf2ef;color:#6b7b74;"}font-size:12px;font-weight:800;text-align:center;">${i === 0 ? "✓" : i + 1}</div></td>
<td valign="middle" style="padding-left:8px;font-size:15px;line-height:1.4;color:${i === 0 ? "#10201a;font-weight:700" : "#33443d"};">${esc(st)}</td>
</tr></table></td></tr>`)
    .join("");

  const body = `<div style="font-size:18px;font-weight:700;color:#10201a;">${esc(fill(c.hello, vars))}</div>
<div style="margin-top:10px;">${esc(c.intro)}</div>
${L.bookingId ? `<div style="margin-top:16px;display:inline-block;background:#effcf5;border:1px solid #bfeed6;border-radius:12px;padding:8px 14px;font-size:14px;color:#1b6b47;">${esc(done.ref)}: <b>${esc(L.bookingId)}</b></div>` : ""}
${heading(c.received)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${docRows}</table>
${heading(c.next)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${steps}</table>
<div style="margin-top:6px;">${esc(done.next)}</div>
<div style="margin-top:20px;background:#fff8e6;border:1px solid #f6dd9a;border-radius:12px;padding:12px 14px;font-size:14px;color:#6b4e07;">${esc(c.safety)}</div>
<div style="margin-top:18px;">${esc(fill(c.questions, vars))}</div>
<div style="margin-top:18px;font-weight:700;color:#10201a;">${esc(c.team)}</div>`;

  const footer = `${esc(fill(c.rights, vars))}<br>${esc(c.why)}<br><a href="${SITE}" style="color:#1fa971;">clansmachina.com</a>`;

  const text = [
    fill(c.hello, vars),
    "",
    c.intro,
    L.bookingId ? `${done.ref}: ${L.bookingId}` : "",
    "",
    `${c.received}:`,
    ...docs.map(({ title, n }) => `✓ ${title}${n > 1 ? ` (${fill(c.photos, { n: String(n) })})` : ""}`),
    "",
    `${c.next}:`,
    ...done.steps.map((st, i) => `${i + 1}. ${st}`),
    done.next,
    "",
    c.safety,
    fill(c.questions, vars),
    "",
    c.team,
    "",
    fill(c.rights, vars),
  ]
    .filter((l, i, all) => l !== "" || all[i - 1] !== "")
    .join("\n");

  return { subject: c.subject, html: frame(lang, done.title, c.intro, body, footer), text };
}

const LANG_NAME: Record<Lang, string> = { en: "English", hi: "Hindi", or: "Odia" };

// files: how many documents are attached, and the ones that were not (too
// large for one email, or not readable); those are in the dashboard only.
export function applyTeamEmail(L: Lead, lang: Lang, s: ApplyState, files: { attached: number; left: string[] } = { attached: 0, left: [] }) {
  const d = s.details;
  const place = [L.district, L.state].filter(Boolean).join(", ");
  const docs = docLines("en", s);
  const rows: [string, string][] = [
    ["Name", L.name],
    ["Mobile", `+91 ${L.mobile}`],
    ["Email", L.email || "Not given"],
    ["Location", place || "—"],
    ["Reference", L.bookingId || "No consultation booked yet"],
    ["DISCOM", d?.discom || "—"],
    ["Consumer number", d?.consumerNo || "—"],
    ["Name on bill", d?.nameOnBill || "—"],
    ["Language", LANG_NAME[lang]],
  ];
  const filesNote = files.attached
    ? `${files.attached} document file${files.attached > 1 ? "s are" : " is"} attached to this email.${files.left.length ? ` Not attached (too large for one email), open in the dashboard: ${files.left.join(", ")}.` : ""} They contain the customer's Aadhaar and bank details: please don't forward this email.`
    : "The documents are in the dashboard (they could not be attached to this email).";
  const subject = `Solar application submitted: ${L.name}${place ? ` · ${place}` : ""}`;
  const row = ([k, v]: [string, string]) => `<tr>
<td valign="top" style="width:38%;padding:9px 12px 9px 0;border-bottom:1px solid #edf2ef;font-size:14px;color:#6b7c75;">${esc(k)}</td>
<td valign="top" style="padding:9px 0;border-bottom:1px solid #edf2ef;font-size:15px;font-weight:600;color:#10201a;word-break:break-word;">${esc(v)}</td></tr>`;

  const body = `<div>A customer has submitted their PM Surya Ghar application with all documents. Please check and verify the documents in the dashboard, then call the customer.</div>
${heading("Customer")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map(row).join("")}</table>
${heading("Documents received")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${docs.map(({ title, n }) => row([title, n ? String(n) : "Not given"])).join("")}</table>
<div style="margin-top:24px;"><a href="${DASHBOARD}" style="display:inline-block;background:#3ecf8e;color:#05140c;font-weight:700;text-decoration:none;border-radius:999px;padding:12px 22px;">Open Solar Saathi Leads</a></div>
<div style="margin-top:16px;font-size:13px;color:#6b7b74;">${esc(filesNote)} Reply to this email to write to the customer.</div>`;

  const text = [
    "Solar application submitted",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "Documents received:",
    ...docs.map(({ title, n }) => `${title}: ${n || "Not given"}`),
    "",
    `Check and verify them in the dashboard: ${DASHBOARD}`,
    filesNote,
  ].join("\n");

  return { subject, html: frame("en", "Solar application submitted", `${L.name} · +91 ${L.mobile}`, body, "Solar Saathi · Clans Machina"), text };
}
