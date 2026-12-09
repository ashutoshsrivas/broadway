"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { SETTING_KEYS, SETTING_DEFAULTS, type SettingKey } from "@/lib/settings";

type Settings = Partial<Record<string, string>>;

/**
 * How the shop grid is built: whether it is mixed, and whether a frame that
 * comes in four colours is one tile or four.
 *
 * Both were decisions baked into the code before this screen existed. Which
 * one reads better depends on the catalogue rather than on taste — a house
 * that sells one model in six finishes wants the finishes listed, one that
 * sells six models in black does not — so they belong to the shop.
 */
export function ShopSettings({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [saving, setSaving] = useState<string | null>(null);

  // Absent means "use the default", and the default is not always off —
  // reading it from the same place the storefront does keeps this screen
  // from showing a switch as off while the shop behaves as though it is on.
  const initial = (key: SettingKey) =>
    (settings[key] ?? SETTING_DEFAULTS[key] ?? "0") === "1";

  const [shuffle, setShuffle] = useState(() => initial(SETTING_KEYS.shopShuffle));
  const [split, setSplit] = useState(() => initial(SETTING_KEYS.shopSplitVariants));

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

  const row = (
    key: SettingKey,
    on: boolean,
    set: (v: boolean) => void,
    title: string,
    note: string
  ) => (
    <div className="flex flex-wrap items-center justify-between gap-4 border border-line p-4">
      <div className="min-w-0">
        <p className="label">{title}</p>
        <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-ink-soft">{note}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          const next = !on;
          set(next);
          void save(key, next ? "1" : "0");
        }}
        disabled={saving === key}
        aria-pressed={on}
        className={`label shrink-0 border px-5 py-3 transition-colors disabled:opacity-50 ${
          on
            ? "border-ink bg-ink text-paper hover:bg-ink/90"
            : "border-line text-ink-soft hover:border-ink hover:text-ink"
        }`}
      >
        {on ? "On" : "Off"}
      </button>
    </div>
  );

  return (
    <div className="space-y-4 border border-line bg-paper-raised p-5">
      {row(
        SETTING_KEYS.shopSplitVariants,
        split,
        setSplit,
        "List every colourway separately",
        "A frame that comes in four colours appears four times, each tile showing its own colour, price and stock, and opening the product page on that colour. Off, the frame appears once with its colours shown as dots. The count under the heading follows whichever you choose."
      )}

      {row(
        SETTING_KEYS.shopShuffle,
        shuffle,
        setShuffle,
        "Mix the grid",
        "Applies to the Featured order only — the grid now opens on newest first, which is left in its true order. Stops one house leading every page of Featured. The order is held for the length of a visit, so paging forward and back does not reshuffle what the shopper has already scrolled past."
      )}
    </div>
  );
}
