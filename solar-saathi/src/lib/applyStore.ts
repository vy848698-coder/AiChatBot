// Server only: the "Apply now" application lives on the website's server
// (saathi_apply.php next to save_saathi_lead.php), because Vercel can't keep
// files. Every call carries the shared key, like the lead save. The files are
// stored there outside the web root; the owner sees them in the dashboard and
// gets them attached to the "application submitted" email (never WhatsApp).

import { createHmac } from "node:crypto";

export type ApplyDoc = { id: number; type: string; name: string; mime: string; size: number; status: string; note: string };
export type ApplyState = {
  ok: true;
  status: string | null;
  details?: { discom: string; consumerNo: string; nameOnBill: string } | null;
  docs: ApplyDoc[];
  missing: Record<string, number>;
};
export type ApplyResult = ApplyState | { ok: false; error: string; status?: number; detail?: string };

// SAATHI_APPLY_API, or saathi_apply.php in the same folder as SAATHI_LEAD_API.
export function applyApi(): string | null {
  if (process.env.SAATHI_APPLY_API) return process.env.SAATHI_APPLY_API;
  const lead = process.env.SAATHI_LEAD_API;
  if (!lead) return null;
  try {
    return new URL("saathi_apply.php", lead).toString();
  } catch {
    return null;
  }
}

// A short-lived ticket that lets the customer's browser upload one document
// type straight to saathi_apply.php (Vercel can't pass on bodies above 4.5 MB).
// Checked there with the same shared key: "expiry.hmac(upload|journey|doc|expiry)".
export function uploadTicket(journey: string, doc: string): { url: string; token: string } | null {
  const url = applyApi();
  const key = process.env.SAATHI_LEAD_KEY;
  if (!url || !key) return null;
  const exp = Math.floor(Date.now() / 1000) + 15 * 60;
  const mac = createHmac("sha256", key).update(`upload|${journey}|${doc}|${exp}`).digest("hex");
  return { url: `${url}?action=upload`, token: `${exp}.${mac}` };
}

// One stored document's bytes (for attaching to the owner's email), or null.
export async function fetchApplyDoc(journey: string, id: number): Promise<Buffer | null> {
  const url = applyApi();
  const key = process.env.SAATHI_LEAD_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}?action=file`, {
      method: "POST",
      headers: { "X-Saathi-Key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ journey, id }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok || (res.headers.get("content-type") ?? "").includes("json")) {
      console.error(`[apply] file ${id}: HTTP ${res.status}`);
      return null;
    }
    return Buffer.from(await res.arrayBuffer());
  } catch (err) {
    console.error(`[apply] file ${id}:`, (err as Error).message);
    return null;
  }
}

export async function callApply(action: string, body: Record<string, unknown> | FormData): Promise<ApplyResult> {
  const url = applyApi();
  if (!url || !process.env.SAATHI_LEAD_KEY) return { ok: false, error: "not_configured" };
  const form = body instanceof FormData;
  // The shared host sometimes drops a connection or answers "busy" (5xx);
  // try again before giving up. Two upload tries fit in the 60 s function limit.
  const tries = action === "upload" ? [25_000, 25_000] : [10_000, 10_000, 10_000];
  let last: ApplyResult = { ok: false, error: "unreachable" };
  for (const [i, timeout] of tries.entries()) {
    if (i > 0) await new Promise((r) => setTimeout(r, 800));
    try {
      const res = await fetch(`${url}?action=${action}`, {
        method: "POST",
        headers: { "X-Saathi-Key": process.env.SAATHI_LEAD_KEY, ...(form ? {} : { "Content-Type": "application/json" }) },
        body: form ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(timeout),
      });
      const data = (await res.json().catch(() => null)) as (ApplyState & { error?: string; detail?: string }) | null;
      if (res.ok && data?.ok) return data;
      const error = data?.error ?? `http_${res.status}`;
      console.error(`[apply] ${action} try ${i + 1} failed: HTTP ${res.status} ${error}${data?.detail ? ` (${data.detail})` : ""}`);
      last = { ok: false, error, status: res.status };
      if (data?.error || res.status < 500) return last; // the server's own answer: no point retrying
    } catch (err) {
      // e.g. TimeoutError, ECONNRESET, UND_ERR_CONNECT_TIMEOUT
      const e = err as { name?: string; message?: string; cause?: { code?: string; message?: string } };
      const why = e.cause?.code || e.name || "error";
      console.error(`[apply] ${action} try ${i + 1} failed: ${why} ${e.cause?.message ?? e.message ?? ""}`);
      last = { ok: false, error: "unreachable", detail: why };
    }
  }
  return last;
}
