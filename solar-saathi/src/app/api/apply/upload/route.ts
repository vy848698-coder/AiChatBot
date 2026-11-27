// POST multipart { lead (JSON), lang, journey, doc, file } → one document to
// the website's server (lib/applyStore.ts). Same signed-proof check as
// api/apply. Files are checked here first (type from the file's first bytes,
// size), then again on the website's server before they are stored.

import { DOC_IDS, VIA_SERVER_MAX_MB, type DocId } from "@/lib/applyCopy";
import { callApply } from "@/lib/applyStore";
import { isJourney, verifiedLead } from "@/lib/leadCheck";
import { clientIp, rateLimit } from "@/lib/rateLimit";

export const maxDuration = 60;

// PDF, JPEG or PNG, by their first bytes.
function kind(head: Uint8Array): "pdf" | "jpg" | "png" | null {
  if (head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46) return "pdf";
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "jpg";
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return "png";
  return null;
}
const MIME = { pdf: "application/pdf", jpg: "image/jpeg", png: "image/png" } as const;

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch (err) {
    console.error("[apply] upload: unreadable form:", err instanceof Error ? err.message : String(err));
    return Response.json({ ok: false, error: "bad_form" }, { status: 400 });
  }
  let raw: Record<string, unknown> = {};
  try {
    raw = JSON.parse(String(form.get("lead") ?? "{}"));
  } catch {
    /* invalid: refused below */
  }
  const lead = verifiedLead(raw);
  const journey = form.get("journey");
  const doc = form.get("doc");
  const file = form.get("file");
  if (!lead || !isJourney(journey)) return Response.json({ ok: false, error: "unverified" }, { status: 403 });
  if (typeof doc !== "string" || !DOC_IDS.includes(doc as DocId) || !(file instanceof File)) {
    return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const r = rateLimit(`upload|${clientIp(request)}`, 60, 3600_000);
  if (!r.ok) return Response.json({ ok: false, error: "limit" }, { status: 429 });

  if (file.size > VIA_SERVER_MAX_MB * 1024 * 1024) return Response.json({ ok: false, error: "too_large" }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  // 0 bytes: e.g. a cloud-only file (OneDrive/Google Drive) the phone or PC didn't download.
  if (bytes.length === 0) return Response.json({ ok: false, error: "empty" }, { status: 400 });
  const k = kind(bytes.subarray(0, 8));
  if (!k) return Response.json({ ok: false, error: "file_type" }, { status: 415 });

  const out = new FormData();
  out.set("journey", journey);
  out.set("doc", doc);
  const base = (file.name || doc).replace(/\.[^.]*$/, "").replace(/[^\w .-]+/g, "_").slice(0, 80) || doc;
  out.set("file", new Blob([bytes], { type: MIME[k] }), `${base}.${k}`);
  const res = await callApply("upload", out);
  if (res.ok) return Response.json(res);
  const status = res.error === "not_configured" || res.error === "unreachable" ? 503 : res.status && res.status < 500 ? res.status : 502;
  return Response.json(res, { status });
}
