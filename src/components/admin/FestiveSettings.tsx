"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { SETTING_KEYS } from "@/lib/settings";

type Settings = Partial<Record<string, string>>;

/**
 * The Christmas trim, and the switch that takes it down again.
 *
 * The master switch is first and says in plain words what a visitor will see,
 * because the shop should never have to load the storefront to find out
 * whether the decorations are up. Snow is a separate switch under it: it is
 * the half people have opinions about, and turning it off should not mean
 * losing the green strip and the ribbon as well.
 *
 * The end date is the quiet safeguard — garlands that nobody remembers to
 * take down are the usual way a festive theme goes wrong, so the trim can be
 * told to come down by itself.
 */
export function FestiveSettings({
  settings,
  lapsed,
}: {
  settings: Settings;
  lapsed: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState<string | null>(null);
  const [on, setOn] = useState((settings[SETTING_KEYS.christmasEnabled] ?? "0") === "1");
  // Snow defaults to on, so switching the trim on gives the whole effect at
  // one click rather than looking half-finished.
  const [snow, setSnow] = useState((settings[SETTING_KEYS.christmasSnow] ?? "1") === "1");
  const [eggs, setEggs] = useState((settings[SETTING_KEYS.christmasEggs] ?? "1") === "1");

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

  // Optimistic, then put right by the refresh if the write failed — a switch
  // must feel immediate, but it must never lie about what visitors see.
  const toggleTrim = async () => {
    const next = !on;
    setOn(next);
    await save(SETTING_KEYS.christmasEnabled, next ? "1" : "0");
  };

  const toggleSnow = async () => {
    const next = !snow;
    setSnow(next);
    await save(SETTING_KEYS.christmasSnow, next ? "1" : "0");
  };

  const toggleEggs = async () => {
    const next = !eggs;
    setEggs(next);
    await save(SETTING_KEYS.christmasEggs, next ? "1" : "0");
  };

  const field = (key: string, label: string, placeholder: string, type = "text") => {
    const current = settings[key] ?? "";
    return (
      <label className="block">
        <span className="label text-ink-muted">{label}</span>
        <input
          type={type}
          defaultValue={current}
          placeholder={placeholder}
          onBlur={(e) => {
            const value = e.target.value.trim();
            if (value !== current) void save(key, value);
          }}
          className="field-box mt-1.5 !text-xs"
        />
      </label>
    );
  };

  return (
    <div className="space-y-5 border border-line bg-paper-raised p-5">
      <div
        className={`flex flex-wrap items-center justify-between gap-4 border p-4 transition-colors ${
          on && !lapsed ? "border-forest bg-forest/10" : "border-line"
        }`}
      >
        <div className="min-w-0">
          <p className="label">
            {on && !lapsed ? "The trim is up" : "The trim is down"}
          </p>
          <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-ink-soft">
            {on && !lapsed
              ? "The notice strip is green, there is a candy ribbon under the header, fairy lights across the top of the footer and the hairlines are stitched in green, red and brass. Everything else — prices, photographs, the type — is untouched."
              : "Turn this on for a festive version of the same site: a green notice strip, a candy ribbon under the header, fairy lights on the footer, garland hairlines and, if you want them, snow and a few small surprises. Nothing else about the shop changes."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void toggleTrim()}
          disabled={saving === SETTING_KEYS.christmasEnabled}
          aria-pressed={on}
          className={`label shrink-0 border px-5 py-3 transition-colors disabled:opacity-50 ${
            on
              ? "border-ink bg-ink text-paper hover:bg-ink/90"
              : "border-line text-ink-soft hover:border-ink hover:text-ink"
          }`}
        >
          {on ? "Take the trim down" : "Put the trim up"}
        </button>
      </div>

      {lapsed && (
        <p className="border border-clay/40 bg-clay/5 px-4 py-3 text-xs leading-relaxed text-clay">
          The switch is on, but the end date below has passed, so visitors see the ordinary site.
          Clear the date or set a later one to put the trim back up.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border border-line p-4">
        <div className="min-w-0">
          <p className="label">Falling snow</p>
          <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-ink-soft">
            Drifts over the page and cannot be clicked, so it never gets in the way of a photograph
            or a button. Anyone whose phone or computer is set to reduce motion sees no snow at all.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void toggleSnow()}
          disabled={saving === SETTING_KEYS.christmasSnow}
          aria-pressed={snow}
          className={`label shrink-0 border px-5 py-3 transition-colors disabled:opacity-50 ${
            snow
              ? "border-ink bg-ink text-paper hover:bg-ink/90"
              : "border-line text-ink-soft hover:border-ink hover:text-ink"
          }`}
        >
          {snow ? "Snow is on" : "Snow is off"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border border-line p-4">
        <div className="min-w-0">
          <p className="label">Little surprises</p>
          <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-ink-soft">
            A small hat on the logo, a sprig of holly by the copyright line, and gold stars and red
            baubles mixed in with the snow. Click the hat on a computer and the snow comes down in
            earnest for a few seconds — on a phone it is decoration only, so it never swallows a tap
            meant for the logo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void toggleEggs()}
          disabled={saving === SETTING_KEYS.christmasEggs}
          aria-pressed={eggs}
          className={`label shrink-0 border px-5 py-3 transition-colors disabled:opacity-50 ${
            eggs
              ? "border-ink bg-ink text-paper hover:bg-ink/90"
              : "border-line text-ink-soft hover:border-ink hover:text-ink"
          }`}
        >
          {eggs ? "Surprises are on" : "Surprises are off"}
        </button>
      </div>

      <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        {field(
          SETTING_KEYS.christmasGreeting,
          "Festive line for the notice strip",
          "Season's greetings from the Mall"
        )}
        {field(SETTING_KEYS.christmasUntil, "Take it down after (optional)", "", "date")}
      </div>

      <p className="border-t border-line pt-4 text-xs leading-relaxed text-ink-muted">
        The festive line leads the notice strip, ahead of your usual notices — leave it blank and
        the strip reads as it always does. Set a date and the trim comes down by itself the next
        morning, with no need to remember; the switch stays where it is, ready for next year.
      </p>
    </div>
  );
}
