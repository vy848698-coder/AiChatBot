"use client";

// "Apply now": consent → connection details → documents → received.
// The cards only show and collect; FlowScreen talks to /api/apply.

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { APPLY, DOC_COUNT, DOC_IDS, DOC_MAX_MB, MASKED_AADHAAR_URL, ODISHA_DISCOMS, REQUIRED_DOCS, type DocId } from "@/lib/applyCopy";
import { fill, type Lang } from "@/lib/i18n";
import type { Lead } from "@/lib/lead";
import { HOME_STATE } from "@/lib/regions";
import { IconCheck, IconKey, IconLock, IconUser } from "../ui/icons";
import { Busy, ChoiceGrid, FieldInput, NextLabel, PrimaryButton } from "./Widgets";

export type AppDoc = { id: number; type: string; name: string; size: number; status: string; note: string };
export type AppState = { status: string | null; docs: AppDoc[]; missing: Record<string, number> };
export type AppDetails = { discom: string; consumerNo: string; nameOnBill: string };

// ── 1. Notice + declaration + the consent checkbox (unticked) ──
export function ConsentCard({ lang, busy, error, onAgree }: { lang: Lang; busy: boolean; error?: string; onAgree: () => void }) {
  const c = APPLY[lang].consent;
  const [checked, setChecked] = useState(false);
  return (
    <div lang={lang}>
      <p className="flex items-center gap-2 font-display text-[19px] leading-tight font-bold">
        <IconLock className="h-5 w-5 text-brand" />
        {c.title}
      </p>
      <dl className="mt-3 space-y-2">
        {c.points.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-white/8 bg-white/[.04] px-3 py-2">
            <dt className="text-[12px] font-bold tracking-wide text-gold uppercase">{k}</dt>
            <dd className="mt-0.5 text-[13.5px] leading-snug text-white/85">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[12px] font-bold tracking-wide text-gold uppercase">{c.declarationTitle}</p>
      <div className="mt-1.5 max-h-48 space-y-2 overflow-y-auto rounded-xl border border-white/10 bg-black/20 p-3 text-[13px] leading-snug text-white/80">
        {c.declaration.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-white/12 bg-white/[.05] p-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[#3ecf8e]"
        />
        <span className="text-[13.5px] leading-snug text-white/90">{c.checkbox}</span>
      </label>
      {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
      <div className="mt-3">
        <PrimaryButton disabled={!checked || busy} onClick={onAgree}>
          <NextLabel label={c.agree} />
        </PrimaryButton>
        <Busy show={busy}>{null}</Busy>
      </div>
    </div>
  );
}

// ── 2. Connection details, as the PM Surya Ghar portal asks for them ──
export function DetailsCard({
  lang,
  lead,
  busy,
  error,
  onNext,
}: {
  lang: Lang;
  lead: Lead;
  busy: boolean;
  error?: string;
  onNext: (d: AppDetails) => void;
}) {
  const d = APPLY[lang].details;
  const odisha = lead.state === HOME_STATE;
  const [discom, setDiscom] = useState<string | undefined>();
  const [other, setOther] = useState("");
  const [consumerNo, setConsumerNo] = useState("");
  const [nameOnBill, setNameOnBill] = useState(lead.name);
  const [tried, setTried] = useState(false);
  const cleanNo = consumerNo.replace(/\s+/g, "");
  const noOk = /^[A-Za-z0-9/-]{4,30}$/.test(cleanNo);
  const discomValue = odisha ? (discom === "unsure" ? "Not sure" : (discom ?? "")) : other.trim();
  const ready = noOk && nameOnBill.trim().length >= 2 && (!odisha || !!discom);

  return (
    <div lang={lang} className="space-y-3">
      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-white/80">{d.discom}</p>
        {odisha ? (
          <ChoiceGrid
            cols={1}
            picked={discom}
            onPick={setDiscom}
            options={[...ODISHA_DISCOMS, "unsure" as const].map((id) => ({ id, label: d.discomOpts[id], icon: id === "unsure" ? "🤔" : "⚡" }))}
          />
        ) : (
          <FieldInput icon={<IconKey className="h-5 w-5" />} value={other} onChange={(e) => setOther(e.target.value)} placeholder={d.discomOther} maxLength={80} />
        )}
      </div>
      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-white/80">{d.consumerNo}</p>
        <FieldInput
          icon={<IconKey className="h-5 w-5" />}
          value={consumerNo}
          onChange={(e) => setConsumerNo(e.target.value)}
          placeholder={d.consumerHelp}
          inputMode="text"
          autoCapitalize="characters"
          maxLength={34}
          error={tried && !noOk}
        />
        {tried && !noOk && <p className="mt-1 text-[13px] text-danger">{d.consumerErr}</p>}
      </div>
      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-white/80">{d.nameOnBill}</p>
        <FieldInput icon={<IconUser className="h-5 w-5" />} value={nameOnBill} onChange={(e) => setNameOnBill(e.target.value)} maxLength={120} autoComplete="name" />
      </div>
      {error && <p className="text-[13px] text-danger">{error}</p>}
      <PrimaryButton
        disabled={busy || (odisha && !discom)}
        onClick={() => {
          setTried(true);
          if (ready) onNext({ discom: discomValue, consumerNo: cleanNo, nameOnBill: nameOnBill.trim() });
        }}
      >
        <NextLabel label={d.next} />
      </PrimaryButton>
      <Busy show={busy}>{null}</Busy>
    </div>
  );
}

// Photos are shrunk on the phone (long side 2000 px, JPEG) so they upload fast
// on mobile data and stay well under the size limit. PDFs go as they are.
async function prepare(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || (file.size < 1_200_000 && file.type !== "image/heic")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]*$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file; // can't decode here: the server decides
  }
}

// ── 3. The six documents ──
export function DocsCard({
  lang,
  state,
  uploading,
  errors,
  submitting,
  submitError,
  onUpload,
  onRemove,
  onSubmit,
}: {
  lang: Lang;
  state: AppState | null;
  uploading: Partial<Record<DocId, boolean>>;
  errors: Partial<Record<DocId, string>>;
  submitting: boolean;
  submitError?: string;
  onUpload: (doc: DocId, file: File) => void;
  onRemove: (id: number) => void;
  onSubmit: () => void;
}) {
  const c = APPLY[lang].docs;
  const docs = state?.docs ?? [];
  const filesOf = (id: DocId) => docs.filter((d) => d.type === id && d.status !== "Re-upload");
  // Progress counts the required documents; optional ones (PAN, ROR) don't block.
  const done = REQUIRED_DOCS.filter((id) => filesOf(id).length >= DOC_COUNT[id][0]).length;
  const all = done === REQUIRED_DOCS.length;

  return (
    <div lang={lang}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[14px] font-semibold text-white/90">{fill(c.progress, { n: done, total: REQUIRED_DOCS.length })}</p>
        <p className="text-[11.5px] text-ink-3">{c.hint}</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full rounded-full bg-brand" animate={{ width: `${(done / REQUIRED_DOCS.length) * 100}%` }} />
      </div>
      <ul className="mt-3 space-y-2.5">
        {DOC_IDS.map((id, i) => (
          <DocRow
            key={id}
            n={i + 1}
            id={id}
            lang={lang}
            files={filesOf(id)}
            redo={docs.filter((d) => d.type === id && d.status === "Re-upload")}
            busy={!!uploading[id]}
            error={errors[id]}
            onUpload={(f) => onUpload(id, f)}
            onRemove={onRemove}
          />
        ))}
      </ul>
      <p className="mt-3 flex items-center gap-1.5 text-[12px] text-ink-3">
        <IconLock className="h-3.5 w-3.5" /> {c.noOtp}
      </p>
      {submitError && <p className="mt-2 text-[13px] text-danger">{submitError}</p>}
      <div className="mt-3">
        <PrimaryButton disabled={!all || submitting} onClick={onSubmit}>
          <NextLabel label={c.submit} />
        </PrimaryButton>
        <Busy show={submitting}>{null}</Busy>
        {!all && <p className="mt-1.5 text-center text-[12px] text-ink-3">{c.missing}</p>}
      </div>
    </div>
  );
}

function DocRow({
  n,
  id,
  lang,
  files,
  redo,
  busy,
  error,
  onUpload,
  onRemove,
}: {
  n: number;
  id: DocId;
  lang: Lang;
  files: AppDoc[];
  redo: AppDoc[];
  busy: boolean;
  error?: string;
  onUpload: (f: File) => void;
  onRemove: (id: number) => void;
}) {
  const c = APPLY[lang].docs;
  const item = c.items[id];
  const [min, max] = DOC_COUNT[id];
  const input = useRef<HTMLInputElement>(null);
  const ok = files.length >= Math.max(1, min);
  const canAdd = files.length < max;
  const label = files.length === 0 ? c.add : max > 1 ? c.addMore : c.replace;

  return (
    <li className={`rounded-2xl border p-3 ${ok ? "border-brand/40 bg-brand/[.06]" : "border-white/10 bg-white/[.04]"}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[14px] font-bold ${ok ? "bg-brand text-night" : "bg-white/10 text-white/70"}`}>
          {ok ? <IconCheck className="h-4.5 w-4.5" /> : n}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-tight font-bold text-white">
            {item.title}
            {min === 0 && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 align-middle text-[11px] font-semibold text-ink-2">{c.optional}</span>}
          </p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-ink-2">{item.help}</p>
          {id === "aadhaar" && (
            <a href={MASKED_AADHAAR_URL} target="_blank" rel="noopener" className="mt-1 inline-block text-[12.5px] text-brand underline underline-offset-2">
              {c.maskedLink}
            </a>
          )}
          {redo.map((d) => (
            <p key={d.id} className="mt-1 text-[12.5px] text-danger">
              ↻ {d.note || d.name}
            </p>
          ))}
          {files.length > 0 && (
            <ul className="mt-2 space-y-1">
              {files.map((f) => (
                <li key={f.id} className="flex items-center gap-2 text-[12.5px] text-white/80">
                  <IconCheck className="h-3.5 w-3.5 shrink-0 text-brand" />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  {f.status !== "Verified" && max > 1 && (
                    <button onClick={() => onRemove(f.id)} className="shrink-0 text-ink-3 underline underline-offset-2 hover:text-white">
                      {c.remove}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {error && <p className="mt-1.5 text-[12.5px] text-danger">{error}</p>}
        </div>
      </div>
      {(canAdd || max === 1) && (
        <>
          <input
            ref={input}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = ""; // the same file can be picked again
              if (f) void prepare(f).then(onUpload);
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className={`mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[14.5px] font-semibold transition disabled:opacity-60 ${
              files.length === 0 ? "bg-brand/90 text-night hover:bg-brand" : "border border-white/15 bg-white/[.05] text-white/90 hover:border-brand/50"
            }`}
          >
            {busy ? c.uploading : `⬆ ${label}`}
          </button>
        </>
      )}
      <p className="sr-only">{`${DOC_MAX_MB} MB`}</p>
    </li>
  );
}

// ── 4. Received: the reference and the PM Surya Ghar journey ahead ──
export function AppliedCard({ lang, lead }: { lang: Lang; lead: Lead }) {
  const c = APPLY[lang].done;
  return (
    <div lang={lang}>
      <div className="flex items-center gap-3">
        <motion.span
          initial={{ scale: 0, rotate: -120 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 14 }}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-night shadow-[0_0_30px_rgba(62,207,142,.6)]"
        >
          <IconCheck className="h-7 w-7" />
        </motion.span>
        <div>
          <p className="font-display text-[22px] leading-tight font-bold">{c.title}</p>
          {lead.bookingId && (
            <p className="text-[12.5px] text-ink-3" lang="en">
              {c.ref}: <b className="text-white">{lead.bookingId}</b>
            </p>
          )}
        </div>
      </div>
      <ol className="mt-4 space-y-0">
        {c.steps.map((s, i) => (
          <motion.li
            key={s}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + i * 0.07 }}
            className="relative flex gap-3 pb-3 last:pb-0"
          >
            {i < c.steps.length - 1 && <span className="absolute top-7 left-[13px] h-[calc(100%-20px)] w-px bg-white/15" />}
            <span
              className={`relative grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] font-bold ${
                i === 0 ? "bg-brand text-night" : "border border-white/20 bg-white/[.04] text-white/60"
              }`}
            >
              {i === 0 ? <IconCheck className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`pt-1 text-[14px] leading-snug ${i === 0 ? "font-semibold text-white" : "text-white/70"}`}>{s}</span>
          </motion.li>
        ))}
      </ol>
      <p className="mt-3 text-center text-[13px] text-ink-2">☀ {c.next}</p>
    </div>
  );
}
