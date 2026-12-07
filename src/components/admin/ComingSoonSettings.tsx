"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { SETTING_KEYS } from "@/lib/settings";

type Settings = Partial<Record<string, string>>;

/**
 * The switch that takes the shop off the air.
 *
 * Deliberately the loudest control in the admin panel: turning it on is the
 * only setting here that stops a customer from buying anything, so it is
 * coloured like a warning and says plainly what happens, rather than sitting
 * in a row of neutral toggles where it could be clicked by accident.
 *
 * The wording below it is saved whether or not the switch is on, so the shop
 * can write the holding page first and turn it on when they are ready.
 */
export function ComingSoonSettings({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [saving, setSaving] = useState<string | null>(null);
  const [on, setOn] = useState((settings[SETTING_KEYS.comingSoonEnabled] ?? "0") === "1");

  const save = async (key: string, value: string) => {
    setSaving(key);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: value }),
    });
    setSaving(null);
    if (!res.ok) {
      toast.error("Could not save.");
      router.refresh();
      return;
    }
    toast.success("Saved");
    router.refresh();
  };

  const toggle = async () => {
    const next = !on;
    // Optimistic, then rolled back by the refresh if the write failed —
    // the switch should feel immediate, but it must never lie about what
    // visitors are seeing.
    setOn(next);
    await save(SETTING_KEYS.comingSoonEnabled, next ? "1" : "0");
  };

  const field = (
    key: string,
    label: string,
    placeholder: string,
    rows = 0
  ) => {
    const current = settings[key] ?? "";
    const common = {
      defaultValue: current,
      placeholder,
      onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const value = e.target.value.trim();
        if (value !== current) void save(key, value);
      },
      className: "field-box mt-1.5 !text-xs",
    };
    return (
      <label className="block">
        <span className="label text-ink-muted">{label}</span>
        {rows > 0 ? (
          <textarea {...common} rows={rows} className={`${common.className} resize-y`} />
        ) : (
          <input {...common} />
        )}
      </label>
    );
  };

  return (
    <div className="space-y-5 border border-line bg-paper-raised p-5">
      <div
        className={`flex flex-wrap items-center justify-between gap-4 border p-4 transition-colors ${
          on ? "border-brass bg-brass/10" : "border-line"
        }`}
      >
        <div className="min-w-0">
          <p className="label">{on ? "The shop is hidden" : "The shop is live"}</p>
          <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-ink-soft">
            {on
              ? "Visitors see the holding page instead of the storefront. Nothing can be browsed or bought. You can still see the real site while signed in here."
              : "Turn this on to show every visitor a holding page instead of the shop. The admin panel and sign-in stay open, so you can always turn it back off."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void toggle()}
          disabled={saving === SETTING_KEYS.comingSoonEnabled}
          aria-pressed={on}
          className={`label shrink-0 border px-5 py-3 transition-colors disabled:opacity-50 ${
            on
              ? "border-ink bg-ink text-paper hover:bg-ink/90"
              : "border-line text-ink-soft hover:border-ink hover:text-ink"
          }`}
        >
          {on ? "Put the shop back online" : "Show coming soon"}
        </button>
      </div>

      <div className="grid gap-4 border-t border-line pt-5">
        {field(SETTING_KEYS.comingSoonHeading, "Heading", "Something worth the wait.")}
        {field(
          SETTING_KEYS.comingSoonMessage,
          "The paragraph under it",
          "Broadway Opticians is putting the finishing touches to its new shop…",
          3
        )}
        {field(SETTING_KEYS.comingSoonNote, "A line in brass underneath (optional)", "Opening March 2027")}
      </div>

      <p className="border-t border-line pt-4 text-xs leading-relaxed text-ink-muted">
        The holding page carries the shop&rsquo;s address, both numbers, the email, opening hours
        and the social links from Footer &amp; Contact, so someone who arrives can still reach you.
        Leave any field blank to use the default wording.
      </p>
    </div>
  );
}
