"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Search } from "lucide-react";
import type { UiArea } from "@/lib/ui-text.generated";

/**
 * Every button, heading and line of interface wording on the shop, in one
 * list the shop can search.
 *
 * Three hundred-odd boxes is a lot of screen, so nothing is shown until an
 * area is opened or something is searched for. The search looks at the
 * wording itself rather than at field names, because "where does it say
 * complimentary" is the question somebody actually arrives with.
 *
 * A box left empty keeps the wording the site ships with, shown greyed out
 * inside it — the same promise the rest of the admin panel makes.
 */
export function UiTextManager({
  areas,
  values,
}: {
  areas: UiArea[];
  values: Record<string, string>;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [openArea, setOpenArea] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const needle = query.trim().toLowerCase();

  const shown = useMemo(() => {
    if (!needle) return areas;
    return areas
      .map((a) => ({
        ...a,
        labels: a.labels.filter(
          (l) =>
            l.default.toLowerCase().includes(needle) ||
            (values[l.key] ?? "").toLowerCase().includes(needle)
        ),
      }))
      .filter((a) => a.labels.length > 0);
  }, [areas, needle, values]);

  const current = (key: string) => draft[key] ?? values[key] ?? "";

  const dirty = Object.keys(draft).filter(
    (k) => (draft[k] ?? "") !== (values[k] ?? "")
  );

  const save = async () => {
    if (!dirty.length) return;
    setSaving(true);
    const body = Object.fromEntries(dirty.map((k) => [k, draft[k] ?? ""]));
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      toast.error("Could not save.");
      return;
    }
    toast.success(`Saved ${dirty.length} change${dirty.length === 1 ? "" : "s"}`);
    setDraft({});
    router.refresh();
  };

  const total = areas.reduce((n, a) => n + a.labels.length, 0);
  const edited = areas
    .flatMap((a) => a.labels)
    .filter((l) => (values[l.key] ?? "").trim()).length;

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-1 border-b border-line bg-paper px-1 pb-4 pt-1">
        <label className="relative block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the wording — try “complimentary” or “Add to”"
            className="field-box !pl-10"
          />
        </label>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            {needle
              ? `${shown.reduce((n, a) => n + a.labels.length, 0)} of ${total} match`
              : `${total} pieces of wording · ${edited} changed from the original`}
          </p>

          {dirty.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDraft({})}
                className="label border border-line px-4 py-2 text-ink-soft hover:border-ink hover:text-ink"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                className="label border border-ink bg-ink px-5 py-2 text-paper hover:bg-ink/90 disabled:opacity-50"
              >
                {saving ? "Saving…" : `Save ${dirty.length}`}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {shown.map((area) => {
          const open = Boolean(needle) || openArea === area.area;
          const changed = area.labels.filter((l) => (values[l.key] ?? "").trim()).length;

          return (
            <section key={area.area} className="border border-line bg-paper-raised">
              <button
                type="button"
                onClick={() => setOpenArea(open && !needle ? null : area.area)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="label">{area.area}</span>
                <span className="text-xs text-ink-muted">
                  {area.labels.length}
                  {changed > 0 && ` · ${changed} changed`}
                </span>
              </button>

              {open && (
                <div className="grid gap-4 border-t border-line px-5 py-5">
                  {area.labels.map((l) => {
                    const value = current(l.key);
                    const long = l.default.length > 70;
                    return (
                      <label key={l.key} className="block">
                        <span className="block text-xs leading-relaxed text-ink-muted">
                          {l.default}
                        </span>
                        {long ? (
                          <textarea
                            rows={3}
                            value={value}
                            placeholder={l.default}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, [l.key]: e.target.value }))
                            }
                            className="field-box mt-1.5 resize-y !text-xs"
                          />
                        ) : (
                          <input
                            type="text"
                            value={value}
                            placeholder={l.default}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, [l.key]: e.target.value }))
                            }
                            className="field-box mt-1.5 !text-xs"
                          />
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}

        {shown.length === 0 && (
          <p className="border border-line bg-paper-raised px-6 py-12 text-center text-sm text-ink-muted">
            Nothing on the site says that.
          </p>
        )}
      </div>
    </div>
  );
}
