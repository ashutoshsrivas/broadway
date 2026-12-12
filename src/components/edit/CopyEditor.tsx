"use client";

import { useEffect, useRef, useState } from "react";
import { X, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { COPY_GROUPS, type CopyField } from "@/lib/page-copy";
import { EXTRA_EDIT_FIELDS } from "@/lib/edit-fields";
import { UI_LABELS } from "@/lib/ui-text.generated";

type Field = CopyField & { group: string };

/**
 * Every editable field, looked up by key: the page-copy registry, the
 * settings-backed wording that has its own admin screen, and every interface
 * label on the storefront.
 *
 * This lives in the panel rather than in the provider because the panel is
 * loaded only when somebody opens it. Three hundred-odd labels is a sizeable
 * thing to hand a shopper who is only here to buy sunglasses.
 */
const FIELDS: Record<string, Field> = Object.fromEntries([
  ...COPY_GROUPS.flatMap((g) => g.fields.map((f) => [f.key, { ...f, group: g.title }] as const)),
  ...EXTRA_EDIT_FIELDS.map((f) => [f.key, { ...f, group: "The shop's details" }] as const),
  ...UI_LABELS.map(
    (l) =>
      [
        l.key,
        {
          key: l.key,
          label: "Wording",
          // A sentence gets a box with room in it; a button label does not.
          type: (l.default.length > 70 ? "text" : "line") as CopyField["type"],
          default: l.default,
          group: "Label",
        },
      ] as const
  ),
]);

/**
 * The panel that opens when a pencil is clicked.
 *
 * It holds the few fields that block of the page is made of, each under the
 * plain-English name the registry gives it. A field left empty keeps the
 * wording the site shipped with, shown greyed out in the box — so clearing a
 * heading by accident puts the original back rather than leaving a hole.
 *
 * On a phone it is a sheet that comes up from the bottom; on a computer a
 * panel against the right edge. Either way the page behind stays where it
 * was, so you can see the words you are changing while you change them.
 */
export function CopyEditor({
  keys,
  label,
  values,
  onSave,
  onClose,
}: {
  keys: string[];
  label?: string;
  /** Null until the current wording has been fetched. */
  values: Record<string, string> | null;
  onSave: (next: Record<string, string>) => Promise<void>;
  onClose: () => void;
}) {
  const fields = keys.map((k) => FIELDS[k]).filter(Boolean);

  // Seeded at mount rather than in an effect. The caller remounts this panel
  // when the block changes or the values land -- a `key` is both cheaper and
  // more honest than an effect that writes state on its own first render.
  const [draft, setDraft] = useState<Record<string, string> | null>(() =>
    values ? Object.fromEntries(fields.map((f) => [f.key, values[f.key] ?? ""])) : null
  );
  const [saving, setSaving] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (key: string, value: string) =>
    setDraft((d) => ({ ...(d ?? {}), [key]: value }));

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      await onSave(draft);
      toast.success("Saved");
      onClose();
    } catch {
      toast.error("Could not save. Nothing was changed.");
    } finally {
      setSaving(false);
    }
  };

  const dirty =
    !!draft && !!values && fields.some((f) => (draft[f.key] ?? "") !== (values[f.key] ?? ""));

  return (
    <>
      {/* Dimmed, but only lightly: the point of editing on the page itself is
          being able to see the page. */}
      <div className="edit-scrim" onClick={onClose} />

      <div className="edit-panel" ref={panel} role="dialog" aria-label="Edit wording">
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <p className="label text-brass">Edit wording</p>
            <p className="display mt-1 text-xl leading-tight">
              {label || fields[0]?.group || "This text"}
            </p>
          </div>
          <button type="button" onClick={onClose} className="-mr-1 p-1.5 text-ink-soft hover:text-ink" aria-label="Close">
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {!draft ? (
            <p className="text-sm text-ink-muted">Fetching the current wording…</p>
          ) : (
            <div className="space-y-5">
              {fields.map((f) => (
                <div key={f.key}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="label text-ink-muted">{f.label}</span>
                    {(draft[f.key] ?? "") !== "" && (
                      <button
                        type="button"
                        onClick={() => set(f.key, "")}
                        className="text-[0.65rem] text-ink-muted underline hover:text-ink"
                      >
                        Use the original
                      </button>
                    )}
                  </div>

                  {f.type === "image" ? (
                    <ImageField
                      value={draft[f.key] ?? ""}
                      fallback={f.default}
                      onChange={(v) => set(f.key, v)}
                    />
                  ) : f.type === "text" ? (
                    <textarea
                      rows={f.default.length > 220 ? 8 : 4}
                      value={draft[f.key] ?? ""}
                      placeholder={f.default}
                      onChange={(e) => set(f.key, e.target.value)}
                      className="mt-1.5 w-full resize-y border border-line bg-paper px-3 py-2 text-sm leading-relaxed"
                    />
                  ) : (
                    <input
                      type="text"
                      value={draft[f.key] ?? ""}
                      placeholder={f.default}
                      onChange={(e) => set(f.key, e.target.value)}
                      className="mt-1.5 w-full border border-line bg-paper px-3 py-2 text-sm"
                    />
                  )}

                  {f.hint && (
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{f.hint}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <footer className="flex items-center gap-3 border-t border-line px-5 py-4">
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || !dirty}
            className="label flex-1 border border-ink bg-ink px-5 py-3 text-paper transition-colors hover:bg-ink/90 disabled:opacity-40"
          >
            {saving ? "Saving…" : dirty ? "Save" : "No changes yet"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="label border border-line px-5 py-3 text-ink-soft hover:border-ink hover:text-ink"
          >
            Cancel
          </button>
        </footer>
      </div>
    </>
  );
}

function ImageField({
  value,
  fallback,
  onChange,
}: {
  value: string;
  fallback: string;
  onChange: (v: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const shown = value || fallback;

  const upload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setBusy(true);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !data.url) {
      toast.error(data.error ?? "Upload failed.");
      return;
    }
    onChange(data.url);
    toast.success("Uploaded — press Save to use it.");
  };

  return (
    <div className="mt-1.5">
      <div className="h-32 w-full overflow-hidden border border-line bg-paper-sunk">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shown ? <img src={shown} alt="" className="h-full w-full object-cover" /> : null}
      </div>

      <label className="mt-2 inline-flex cursor-pointer items-center gap-2 border border-line px-3 py-2 text-xs">
        <Upload className="h-3.5 w-3.5" />
        {busy ? "Uploading…" : "Upload a picture"}
        <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files)} />
      </label>

      <input
        type="text"
        value={value}
        placeholder={fallback}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full border border-line bg-paper px-2.5 py-1.5 text-xs"
      />
    </div>
  );
}
