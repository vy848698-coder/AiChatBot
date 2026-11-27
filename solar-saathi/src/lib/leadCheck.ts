// Server only: turns the lead a browser sent into a trusted Lead. Shared by
// api/lead (plan, booking) and api/apply (documents).
//
// Every field is checked against the allowed answers; anything else is
// dropped. "Verified" flags count only with a proof this server signed during
// the chat (verified email, verified mobile, or a mobile that passed our
// checks when the email was skipped), so nobody can use these endpoints
// without going through Saathi.

import { FLOW } from "./flowCopy";
import type { Lead } from "./lead";
import { checkProof } from "./otp";
import { REGIONS } from "./regions";
import { isEmail } from "./validate";

const O = FLOW.en;
const str = (v: unknown, max: number) =>
  typeof v === "string"
    ? v.replace(/[\u0000-\u001f\u007f*_~`]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) // no line breaks or WhatsApp formatting
    : "";
const pick = <K extends string>(v: unknown, opts: Record<K, string>) => (typeof v === "string" && v in opts ? (v as K) : undefined);
const num = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? Math.round(v) : undefined);

// Only known fields, in allowed shapes; anything else is dropped.
export function cleanLead(raw: Record<string, unknown>): Lead {
  const mobile = typeof raw.mobile === "string" && /^[6-9]\d{9}$/.test(raw.mobile) ? raw.mobile : "";
  const state = typeof raw.state === "string" && raw.state in REGIONS ? raw.state : undefined;
  const district = state && typeof raw.district === "string" && REGIONS[state].includes(raw.district) ? raw.district : undefined;
  const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase().slice(0, 80) : "";
  return {
    name: str(raw.name, 60),
    mobile,
    email: isEmail(email) ? email : "", // may be empty: the customer skipped it
    // A "verified" flag counts only with the server's own signed proof.
    otpVerified: typeof raw.mobileProof === "string" && !!mobile && checkProof(`tel:${mobile}`, raw.mobileProof),
    emailVerified: typeof raw.emailProof === "string" && isEmail(email) && checkProof(`mail:${email}`, raw.emailProof),
    pin: typeof raw.pin === "string" && /^[1-8]\d{5}$/.test(raw.pin) ? raw.pin : undefined,
    state,
    district,
    area: str(raw.area, 80) || undefined,
    own: pick(raw.own, O.own.opts),
    ownerOk: pick(raw.ownerOk, O.ownerOk.opts),
    ptype: pick(raw.ptype, O.ptype.opts),
    roofType: pick(raw.roofType, O.roofType.opts),
    bill: num(raw.bill, 100, 1_000_000),
    roof: raw.roof === null ? null : num(raw.roof, 50, 100_000),
    goal: pick(raw.goal, O.goal.opts),
    cuts: pick(raw.cuts, O.cuts.opts),
    when: pick(raw.when, O.when.opts),
    pay: pick(raw.pay, O.pay.opts),
    mode: pick(raw.mode, O.mode.opts),
    date: typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : undefined,
    slot: pick(raw.slot, O.slot.opts),
    bookingId: typeof raw.bookingId === "string" && /^CM-[A-Z0-9]{6}$/.test(raw.bookingId) ? raw.bookingId : undefined,
  };
}

// The cleaned lead, or null when it has no name/mobile or no signed proof.
// An unverified email is removed (it isn't passed on as theirs).
export function verifiedLead(raw: Record<string, unknown>): Lead | null {
  const lead = cleanLead(raw);
  if (!lead.name || !lead.mobile) return null;
  const mobileChecked = typeof raw.mobileCheck === "string" && checkProof(`chk:tel:${lead.mobile}`, raw.mobileCheck);
  if (!lead.emailVerified && !lead.otpVerified && !mobileChecked) return null;
  if (!lead.emailVerified) lead.email = "";
  return lead;
}

export const isJourney = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]{12,32}$/.test(v);
