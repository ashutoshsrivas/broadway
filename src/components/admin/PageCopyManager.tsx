"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ChevronDown, RotateCcw, Upload } from "lucide-react";
import type { CopyGroup } from "@/lib/page-copy";

/**
 * The wording of the site, one page at a time.
 *
 * Rendered from the registry rather than written out field by field, so a new
 * editable line is one entry in lib/page-copy.ts and appears here by itself.
 *
 * Each group saves on its own. The shop edits the About page, presses the
 * button under the About page, and nothing else on the site moves -- which is
 * a smaller thing to be brave about than one Save at the bottom of everything.
 */
export function PageCopyManager({
  groups,
  values,
  defaults,
}: {
  groups: CopyGroup[];
  /** What is written now -- the shop's words where it has written any. */
  values: Record<string, string>;
  /** The wording the site ships with, for the reset button. */
  defaults: Record<string, string>;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, string>>(values);
  const [open, setOpen] = useState<string | null>(groups[0]?.id ?? null);
  const [saving, setSaving] = useState<string | null>(null);

  const set = (key: string, value: string) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const saveGroup = async (group: CopyGroup) => {
    setSaving(group.id);
    const payload: Record<string, string> = {};
    for (const field of group.fields) {
      // An untouched field is sent as it stands, so saving one group never
      // quietly rewrites another's wording.
      payload[field.key] = draft[field.key] ?? "";
    }

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(null);

    if (!res.ok) {
      toast.error("Could not save.");
      return;
    }
    toast.success(`${group.title} saved`);
    router.refresh();
  };

  const resetGroup = (group: CopyGroup) => {
    if (!confirm(`Put the original wording back for "${group.title}"? Nothing is saved until you press Save.`)) return;
    setDraft((d) => {
      const next = { ...d };
      for (const f of group.fields) next[f.key] = defaults[f.key] ?? "";
      return next;
    });
    toast("Original wording restored — press Save to keep it.");
  };

  return (
    <div className="space-y-3">
      {groups.map((group) => {
        const isOpen = open === group.id;
        const changed = group.fields.some(
          (f) => (draft[f.key] ?? "") !== (values[f.key] ?? "")
        );

        return (
          <section key={group.id} className="border border-line bg-paper-raised">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : group.id)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span>
                <span className="block text-sm font-medium">
                  {group.title}
                  {changed && <span className="ml-2 text-xs text-brass">· unsaved</span>}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-ink-soft">
                  {group.where}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isOpen && (
              <div className="border-t border-line px-5 py-5">
                <div className="space-y-5">
                  {group.fields.map((field) => (
                    <label key={field.key} className="block">
                      <span className="text-sm font-medium">{field.label}</span>
                      {field.type === "image" ? (
                        <ImageField
                          value={draft[field.key] ?? ""}
                          fallback={defaults[field.key] ?? ""}
                          onChange={(v) => set(field.key, v)}
                        />
                      ) : field.type === "text" ? (
                        <textarea
                          rows={field.default.length > 220 ? 7 : 3}
                          value={draft[field.key] ?? ""}
                          placeholder={field.default}
                          onChange={(e) => set(field.key, e.target.value)}
                          className="mt-1.5 w-full border border-line bg-paper px-3 py-2 text-sm leading-relaxed"
                        />
                      ) : (
                        <input
                          type="text"
                          value={draft[field.key] ?? ""}
                          placeholder={field.default}
                          onChange={(e) => set(field.key, e.target.value)}
                          className="mt-1.5 w-full border border-line bg-paper px-3 py-2 text-sm"
                        />
                      )}
                      {field.hint && (
                        <span className="mt-1.5 block text-xs leading-relaxed text-ink-soft">
                          {field.hint}
                        </span>
                      )}
                    </label>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => saveGroup(group)}
                    disabled={saving === group.id}
                    className="bg-ink px-5 py-2.5 text-sm text-paper disabled:opacity-50"
                  >
                    {saving === group.id ? "Saving…" : "Save"}
                  </button>
                  <button
                    onClick={() => resetGroup(group)}
                    className="flex items-center gap-2 border border-line px-4 py-2.5 text-sm"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Original wording
                  </button>
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}


/**
 * A picture, with the one shipped with the site shown until something is put
 * in its place. The address is editable underneath for anyone who would rather
 * paste one from the Uploads screen than upload again.
 */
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
      <div className="flex items-start gap-4">
        <div className="relative h-24 w-32 shrink-0 overflow-hidden border border-line bg-paper-sunk">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <label className="inline-flex cursor-pointer items-center gap-2 border border-line px-3 py-2 text-xs">
            <Upload className="h-3.5 w-3.5" />
            {busy ? "Uploading…" : "Upload a picture"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => upload(e.target.files)}
            />
          </label>

          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="ml-2 border border-line px-3 py-2 text-xs"
            >
              Use the original
            </button>
          )}

          <input
            type="text"
            value={value}
            placeholder={fallback}
            onChange={(e) => onChange(e.target.value)}
            className="mt-2 w-full border border-line bg-paper px-2.5 py-1.5 text-xs"
          />
        </div>
      </div>
    </div>
  );
}
